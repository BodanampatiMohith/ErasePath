import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/errors';
import * as sourceService from '../services/source.service';
import { prisma } from '../config/prisma';
import * as scans from '../services/scan.service';
import { heavyLimiter } from '../middleware/rateLimit';

const createSourceSchema = z.object({
  name: z.string().min(1).max(100),
  host: z.string().min(1).max(255),
  port: z.coerce.number().int().min(1).max(65535),
  databaseName: z.string().min(1).max(64),
  user: z.string().min(1).max(64),
  password: z.string().min(1).max(256),
});
const idParam = z.coerce.number().int().positive();
const operators = requireRole('ADMIN', 'OPERATOR');

export const sourceRouter = Router();
sourceRouter.use(authenticate);

sourceRouter.get('/', operators, asyncHandler(async (req, res) => {
  const sources = await prisma.dataSource.findMany({ where: { organizationId: req.auth!.orgId }, orderBy: { id: 'desc' } });
  res.json({ sources: sources.map(sourceService.toDto) });
}));

sourceRouter.post('/', operators, asyncHandler(async (req, res) => {
  const body = createSourceSchema.parse(req.body);
  res.status(201).json({ source: await sourceService.create(req.auth!.orgId, body) });
}));

sourceRouter.get('/:id', operators, asyncHandler(async (req, res) => {
  const source = await sourceService.getOwned(req.auth!.orgId, idParam.parse(req.params.id));
  res.json({ source: sourceService.toDto(source) });
}));

sourceRouter.post('/:id/test', operators, asyncHandler(async (req, res) => {
  res.json(await sourceService.test(req.auth!.orgId, idParam.parse(req.params.id)));
}));

sourceRouter.delete('/:id', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  await sourceService.remove(req.auth!.orgId, idParam.parse(req.params.id));
  res.status(204).end();
}));

sourceRouter.post('/:id/scan', operators, heavyLimiter, asyncHandler(async (req, res) => {
  const scan = await scans.createScan(req.auth!.orgId, idParam.parse(req.params.id));
  setImmediate(() => { void scans.executeScan(scan.id); });
  res.status(202).json({ scanId: scan.id, status: scan.status });
}));

sourceRouter.get('/:id/scan/:scanId', operators, asyncHandler(async (req, res) => {
  const scan = await prisma.scan.findFirst({
    where: {
      id: idParam.parse(req.params.scanId),
      dataSourceId: idParam.parse(req.params.id),
      organizationId: req.auth!.orgId,
    },
  });
  if (!scan) return res.status(404).json({ error: 'SCAN_NOT_FOUND' });
  return res.json({ scan });
}));

sourceRouter.get('/:id/tables', operators, asyncHandler(async (req, res) => {
  const tables = await prisma.tableMeta.findMany({
    where: { organizationId: req.auth!.orgId, dataSourceId: idParam.parse(req.params.id) },
    include: { columns: { include: { classification: true } } },
    orderBy: { tableName: 'asc' },
  });
  res.json({ tables: tables.map((table) => ({
    id: table.id,
    tableName: table.tableName,
    rowCount: table.rowCount,
    columnCount: table.columns.length,
    piiCount: table.columns.filter((column) => column.classification && column.classification.piiType !== 'NON_PII').length,
  })) });
}));

sourceRouter.get('/:id/tables/:tableId', operators, asyncHandler(async (req, res) => {
  const table = await prisma.tableMeta.findFirst({
    where: {
      id: idParam.parse(req.params.tableId),
      dataSourceId: idParam.parse(req.params.id),
      organizationId: req.auth!.orgId,
    },
    include: { columns: { include: { classification: true }, orderBy: { id: 'asc' } } },
  });
  if (!table) return res.status(404).json({ error: 'TABLE_NOT_FOUND' });
  return res.json({ table });
}));

sourceRouter.get('/:id/relations', operators, asyncHandler(async (req, res) => {
  const relations = await prisma.relation.findMany({
    where: { organizationId: req.auth!.orgId, dataSourceId: idParam.parse(req.params.id) },
    include: { childTable: true, childColumn: true, parentTable: true, parentColumn: true },
  });
  res.json({ relations: relations.map((relation) => ({
    id: relation.id,
    type: relation.relationType,
    confidence: Number(relation.confidence),
    approved: relation.approved,
    childTable: relation.childTable.tableName,
    childColumn: relation.childColumn.columnName,
    parentTable: relation.parentTable.tableName,
    parentColumn: relation.parentColumn.columnName,
    childTableId: relation.childTableId,
    parentTableId: relation.parentTableId,
  })) });
}));

const piiTypes = ['EMAIL', 'PHONE', 'NAME', 'ADDRESS', 'IDENTIFIER', 'FINANCIAL', 'HEALTH', 'OTHER', 'NON_PII'] as const;
sourceRouter.patch('/:id/columns/:columnId/classification', operators, asyncHandler(async (req, res) => {
  const { piiType } = z.object({ piiType: z.enum(piiTypes) }).parse(req.body);
  const column = await prisma.columnMeta.findFirst({
    where: {
      id: idParam.parse(req.params.columnId),
      organizationId: req.auth!.orgId,
      table: { dataSourceId: idParam.parse(req.params.id) },
    },
  });
  if (!column) return res.status(404).json({ error: 'COLUMN_NOT_FOUND' });
  const classification = await prisma.piiClassification.upsert({
    where: { columnId: column.id },
    create: { organizationId: column.organizationId, columnId: column.id, piiType, confidence: 1, method: 'HUMAN', reviewed: true },
    update: { piiType, confidence: 1, method: 'HUMAN', reviewed: true },
  });
  return res.json({ classification });
}));

sourceRouter.post('/:id/relations/:relationId/approve', operators, asyncHandler(async (req, res) => {
  const result = await prisma.relation.updateMany({
    where: {
      id: idParam.parse(req.params.relationId),
      dataSourceId: idParam.parse(req.params.id),
      organizationId: req.auth!.orgId,
      relationType: 'INFERRED',
    },
    data: { approved: true },
  });
  if (result.count === 0) return res.status(404).json({ error: 'RELATION_NOT_FOUND' });
  return res.json({ approved: true });
}));
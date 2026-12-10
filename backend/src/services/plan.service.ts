import crypto from 'node:crypto';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import type { StepAction } from '@prisma/client';

export async function generatePlan(organizationId: number, requestId: number) {
  const request = await prisma.erasureRequest.findFirst({
    where: { id: requestId, organizationId },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');
  if (request.status !== 'ANALYZING') throw new AppError(409, 'INVALID_STATE');

  const sourceId = request.dataSourceId;
  const tables = await prisma.tableMeta.findMany({
    where: { organizationId, dataSourceId: sourceId },
    include: { columns: { include: { classification: true } } },
  });
  const relations = await prisma.relation.findMany({
    where: { organizationId, dataSourceId: sourceId, approved: true },
  });

  // Build dependency graph: parentTableId depends on childTableId being processed first
  // (delete/anonymize child rows before touching parent to satisfy FK constraints)
  const tableIds = new Set(tables.map((t) => t.id));
  // deps.get(X) = set of table IDs that X must wait for before it can be processed
  const deps = new Map<number, Set<number>>();
  tables.forEach((t) => deps.set(t.id, new Set()));
  for (const rel of relations) {
    if (tableIds.has(rel.childTableId) && tableIds.has(rel.parentTableId)) {
      deps.get(rel.parentTableId)!.add(rel.childTableId);
    }
  }

  // Kahn's topological sort
  const inDegree = new Map<number, number>();
  for (const [id, waitFor] of deps) inDegree.set(id, waitFor.size);
  const queue: number[] = [];
  for (const [id, deg] of inDegree) if (deg === 0) queue.push(id);
  const sorted: number[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    sorted.push(id);
    for (const [nodeId, waitFor] of deps) {
      if (waitFor.has(id)) {
        const remaining = inDegree.get(nodeId)! - 1;
        inDegree.set(nodeId, remaining);
        if (remaining === 0) queue.push(nodeId);
      }
    }
  }
  // Add any tables not reachable from the sort (disconnected)
  const sortedSet = new Set(sorted);
  for (const t of tables) if (!sortedSet.has(t.id)) sorted.push(t.id);

  const tableMap = new Map(tables.map((t) => [t.id, t]));
  const steps: {
    action: StepAction;
    tableName: string;
    columnName: string | null;
    spec: object;
    reason: string;
    risk: string;
  }[] = [];

  for (const tableId of sorted) {
    const table = tableMap.get(tableId)!;
    const piiCols = table.columns.filter(
      (c) => c.classification && c.classification.piiType !== 'NON_PII',
    );
    if (!piiCols.length) continue;

    const hasFinancial = piiCols.some((c) => c.classification?.piiType === 'FINANCIAL');

    if (hasFinancial) {
      // Retain financial record but anonymize non-financial PII columns
      steps.push({
        action: 'RETAIN',
        tableName: table.tableName,
        columnName: null,
        spec: { reason: 'financial_retention_policy' },
        reason: 'Financial record retention policy; anonymize conflicting PII columns separately.',
        risk: 'REVIEW',
      });
      const toAnonymize = piiCols.filter((c) => c.classification?.piiType !== 'FINANCIAL');
      if (toAnonymize.length) {
        steps.push({
          action: 'ANONYMIZE',
          tableName: table.tableName,
          columnName: toAnonymize.map((c) => c.columnName).join(', '),
          spec: { columns: toAnonymize.map((c) => c.columnName), method: 'null' },
          reason: `Nullify ${toAnonymize.map((c) => c.columnName).join(', ')} in retained financial record.`,
          risk: 'MEDIUM',
        });
      }
    } else {
      // Root subject table: has high PII density (NAME + EMAIL or 3+ PII fields) → ANONYMIZE
      const isRoot =
        piiCols.length >= 3 ||
        (piiCols.some((c) => c.classification?.piiType === 'NAME') &&
          piiCols.some((c) => c.classification?.piiType === 'EMAIL'));
      const action: StepAction = isRoot ? 'ANONYMIZE' : 'DELETE';
      const risk = isRoot ? 'HIGH' : piiCols.length > 1 ? 'MEDIUM' : 'LOW';
      steps.push({
        action,
        tableName: table.tableName,
        columnName: isRoot ? piiCols.map((c) => c.columnName).join(', ') : null,
        spec: isRoot
          ? { columns: piiCols.map((c) => c.columnName), method: 'null' }
          : { subjectColumn: piiCols[0].columnName },
        reason: isRoot
          ? `Direct subject record; nullify PII columns (${piiCols.map((c) => c.columnName).join(', ')}).`
          : `Remove subject's ${table.tableName} records (linked via ${piiCols[0].columnName}).`,
        risk,
      });
    }
  }

  await prisma.$transaction([
    prisma.planStep.deleteMany({ where: { erasureRequestId: requestId } }),
    prisma.planStep.createMany({
      data: steps.map((step, i) => ({
        organizationId,
        erasureRequestId: requestId,
        ...step,
        stepOrder: i + 1,
        idempotencyKey: crypto.randomUUID(),
      })),
    }),
    prisma.erasureRequest.update({
      where: { id: requestId },
      data: { status: 'PLAN_READY' },
    }),
  ]);

  return prisma.erasureRequest.findUniqueOrThrow({
    where: { id: requestId },
    include: { steps: { orderBy: { stepOrder: 'asc' } } },
  });
}

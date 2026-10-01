import type { RowDataPacket } from 'mysql2';
import type { ClassMethod, PiiType } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { quoteId, withTarget } from '../../connectors/mysql.connector';
import { getOwned } from '../source.service';
import { EMPTY_SHAPE, shapeOf, toText, type Shape } from './shape';
import { ruleClassify, type RuleResult } from './rules';
import { mlClassify } from './mlClient';

const RULE_ACCEPT = 0.85;
const BINARY_TYPES = /blob|binary/i;
type Decision = { piiType: PiiType; confidence: number; method: ClassMethod };

export async function classifySource(organizationId: number, sourceId: number): Promise<number> {
  const source = await getOwned(organizationId, sourceId);
  const columns = await prisma.columnMeta.findMany({
    where: { organizationId, table: { dataSourceId: sourceId } },
    include: { table: true, classification: true },
  });

  const shapes = await withTarget(source, async (connection) => {
    const shapeMap = new Map<number, Shape>();
    for (const column of columns) {
      if (BINARY_TYPES.test(column.dataType)) {
        shapeMap.set(column.id, EMPTY_SHAPE);
        continue;
      }
      const [rows] = await connection.query<RowDataPacket[]>(
        `SELECT ${quoteId(column.columnName)} AS value FROM ${quoteId(column.table.tableName)} WHERE ${quoteId(column.columnName)} IS NOT NULL LIMIT 200`,
      );
      shapeMap.set(column.id, shapeOf(rows.map((row) => toText(row.value))));
    }
    return shapeMap;
  });

  const decided = new Map<number, Decision>();
  const needsModel: { column: (typeof columns)[number]; rule: RuleResult | null }[] = [];
  for (const column of columns) {
    if (column.classification?.reviewed) continue;
    const rule = ruleClassify(column.columnName, column.dataType, shapes.get(column.id)!);
    if (rule && rule.confidence >= RULE_ACCEPT) {
      decided.set(column.id, { piiType: rule.type, confidence: rule.confidence, method: 'RULE' });
    } else {
      needsModel.push({ column, rule });
    }
  }

  const predictions = needsModel.length
    ? await mlClassify(needsModel.map(({ column }) => ({
      columnName: column.columnName,
      dataType: column.dataType,
      shape: shapes.get(column.id)!,
    })))
    : [];

  needsModel.forEach(({ column, rule }, index) => {
    const prediction = predictions?.[index];
    if (prediction) decided.set(column.id, { piiType: prediction.label, confidence: prediction.confidence, method: 'ML' });
    else if (rule) decided.set(column.id, { piiType: rule.type, confidence: rule.confidence, method: 'RULE' });
    else decided.set(column.id, { piiType: 'NON_PII', confidence: 0.5, method: 'RULE' });
  });

  await prisma.$transaction([...decided.entries()].map(([columnId, decision]) => prisma.piiClassification.upsert({
    where: { columnId },
    create: { organizationId, columnId, ...decision },
    update: decision,
  })));

  const classifications = await prisma.piiClassification.findMany({
    where: { organizationId, column: { table: { dataSourceId: sourceId } } },
  });
  return classifications.filter((classification) => classification.piiType !== 'NON_PII').length;
}

const LINKABLE_TYPES: PiiType[] = ['EMAIL', 'PHONE', 'IDENTIFIER'];
const MIN_DISTINCT = 20;
const MIN_CONTAINMENT = 0.8;

export async function inferRelations(organizationId: number, sourceId: number): Promise<number> {
  const source = await getOwned(organizationId, sourceId);
  const columns = await prisma.columnMeta.findMany({
    where: {
      organizationId,
      table: { dataSourceId: sourceId },
      classification: { piiType: { in: LINKABLE_TYPES } },
    },
    include: { table: true },
  });
  const existing = await prisma.relation.findMany({ where: { organizationId, dataSourceId: sourceId } });
  const samples = await withTarget(source, async (connection) => {
    const valueMap = new Map<number, { values: Set<string>; rowCount: number }>();
    for (const column of columns) {
      const [rows] = await connection.query<RowDataPacket[]>(
        `SELECT ${quoteId(column.columnName)} AS value FROM ${quoteId(column.table.tableName)} WHERE ${quoteId(column.columnName)} IS NOT NULL LIMIT 5000`,
      );
      valueMap.set(column.id, { values: new Set(rows.map((row) => toText(row.value))), rowCount: rows.length });
    }
    return valueMap;
  });

  let created = 0;
  for (let leftIndex = 0; leftIndex < columns.length; leftIndex++) {
    for (let rightIndex = leftIndex + 1; rightIndex < columns.length; rightIndex++) {
      const left = columns[leftIndex];
      const right = columns[rightIndex];
      if (left.tableId === right.tableId) continue;

      const leftValues = samples.get(left.id)!;
      const rightValues = samples.get(right.id)!;
      if (leftValues.values.size < MIN_DISTINCT || rightValues.values.size < MIN_DISTINCT) continue;

      const smaller = leftValues.values.size <= rightValues.values.size ? leftValues.values : rightValues.values;
      const larger = smaller === leftValues.values ? rightValues.values : leftValues.values;
      let matches = 0;
      for (const value of smaller) if (larger.has(value)) matches++;
      const containment = matches / smaller.size;
      if (containment < MIN_CONTAINMENT) continue;

      const leftUniqueness = leftValues.values.size / leftValues.rowCount;
      const rightUniqueness = rightValues.values.size / rightValues.rowCount;
      const [parent, child] = leftUniqueness >= rightUniqueness ? [left, right] : [right, left];
      if (existing.some((relation) => relation.childColumnId === child.id && relation.parentColumnId === parent.id)) continue;

      await prisma.relation.create({
        data: {
          organizationId,
          dataSourceId: sourceId,
          childTableId: child.tableId,
          childColumnId: child.id,
          parentTableId: parent.tableId,
          parentColumnId: parent.id,
          relationType: 'INFERRED',
          confidence: Number(containment.toFixed(4)),
          approved: false,
        },
      });
      created++;
    }
  }
  return created;
}
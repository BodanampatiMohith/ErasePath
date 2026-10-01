import type { RowDataPacket } from 'mysql2';
import { prisma } from '../config/prisma';
import { logger } from '../config/logger';
import { withTarget, quoteId } from '../connectors/mysql.connector';
import { getOwned } from './source.service';
import { classifySource, inferRelations } from './pii/pii.service';

interface SchemaSnapshot {
  tables: { tableName: string; rowCount: number }[];
  columns: { tableName: string; columnName: string; dataType: string; isNullable: string; columnKey: string }[];
  foreignKeys: { childTable: string; childColumn: string; parentTable: string; parentColumn: string }[];
}

export async function createScan(organizationId: number, sourceId: number) {
  await getOwned(organizationId, sourceId);
  return prisma.scan.create({ data: { organizationId, dataSourceId: sourceId } });
}

async function readSnapshot(source: Awaited<ReturnType<typeof getOwned>>): Promise<SchemaSnapshot> {
  const databaseName = source.databaseName!;
  return withTarget(source, async (connection) => {
    const [tableRows] = await connection.query<RowDataPacket[]>(
      `SELECT TABLE_NAME AS tableName FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME`,
      [databaseName],
    );
    const tables: SchemaSnapshot['tables'] = [];
    for (const table of tableRows) {
      const [countRows] = await connection.query<RowDataPacket[]>(`SELECT COUNT(*) AS n FROM ${quoteId(String(table.tableName))}`);
      tables.push({ tableName: String(table.tableName), rowCount: Number(countRows[0].n) });
    }

    const [columnRows] = await connection.query<RowDataPacket[]>(
      `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName, DATA_TYPE AS dataType, IS_NULLABLE AS isNullable, COLUMN_KEY AS columnKey FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME, ORDINAL_POSITION`,
      [databaseName],
    );
    const [foreignKeyRows] = await connection.query<RowDataPacket[]>(
      `SELECT TABLE_NAME AS childTable, COLUMN_NAME AS childColumn, REFERENCED_TABLE_NAME AS parentTable, REFERENCED_COLUMN_NAME AS parentColumn FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
      [databaseName],
    );

    return {
      tables,
      columns: columnRows.map((row) => ({
        tableName: String(row.tableName), columnName: String(row.columnName), dataType: String(row.dataType),
        isNullable: String(row.isNullable), columnKey: String(row.columnKey),
      })),
      foreignKeys: foreignKeyRows.map((row) => ({
        childTable: String(row.childTable), childColumn: String(row.childColumn),
        parentTable: String(row.parentTable), parentColumn: String(row.parentColumn),
      })),
    };
  });
}

async function persistSnapshot(organizationId: number, sourceId: number, schemaName: string, snapshot: SchemaSnapshot) {
  return prisma.$transaction(async (transaction) => {
    await transaction.tableMeta.deleteMany({ where: { organizationId, dataSourceId: sourceId } });
    await transaction.tableMeta.createMany({
      data: snapshot.tables.map((table) => ({ organizationId, dataSourceId: sourceId, schemaName, ...table })),
    });

    const tables = await transaction.tableMeta.findMany({ where: { organizationId, dataSourceId: sourceId } });
    const tableIds = new Map(tables.map((table) => [table.tableName, table.id]));
    await transaction.columnMeta.createMany({
      data: snapshot.columns
        .filter((column) => tableIds.has(column.tableName))
        .map((column) => ({
          organizationId,
          tableId: tableIds.get(column.tableName)!,
          columnName: column.columnName,
          dataType: column.dataType,
          isNullable: column.isNullable === 'YES',
          isPrimaryKey: column.columnKey === 'PRI',
        })),
    });

    const columns = await transaction.columnMeta.findMany({
      where: { organizationId, table: { dataSourceId: sourceId } },
    });
    const columnIds = new Map(columns.map((column) => [`${column.tableId}.${column.columnName}`, column.id]));
    const relations = snapshot.foreignKeys.flatMap((foreignKey) => {
      const childTableId = tableIds.get(foreignKey.childTable);
      const parentTableId = tableIds.get(foreignKey.parentTable);
      const childColumnId = childTableId && columnIds.get(`${childTableId}.${foreignKey.childColumn}`);
      const parentColumnId = parentTableId && columnIds.get(`${parentTableId}.${foreignKey.parentColumn}`);
      if (!childTableId || !parentTableId || !childColumnId || !parentColumnId) return [];
      return [{
        organizationId, dataSourceId: sourceId, childTableId, childColumnId, parentTableId, parentColumnId,
        relationType: 'FOREIGN_KEY' as const,
      }];
    });
    await transaction.relation.createMany({ data: relations });
    return { tables: tables.length, columns: columns.length, relations: relations.length };
  }, { timeout: 30_000 });
}

export async function executeScan(scanId: number) {
  const scan = await prisma.scan.findUniqueOrThrow({ where: { id: scanId } });
  await prisma.scan.update({ where: { id: scanId }, data: { status: 'RUNNING', startedAt: new Date() } });

  try {
    const source = await getOwned(scan.organizationId, scan.dataSourceId);
    const snapshot = await readSnapshot(source);
    const result = await persistSnapshot(scan.organizationId, scan.dataSourceId, source.databaseName!, snapshot);
    const piiCandidates = await classifySource(scan.organizationId, scan.dataSourceId);
    const inferredRelations = await inferRelations(scan.organizationId, scan.dataSourceId);
    await prisma.scan.update({
      where: { id: scanId },
      data: {
        status: 'COMPLETED', completedAt: new Date(), tablesFound: result.tables,
        columnsFound: result.columns, piiCandidates, relationsFound: result.relations + inferredRelations,
      },
    });
  } catch (error) {
    logger.error({ err: error, scanId }, 'schema scan failed');
    await prisma.scan.update({
      where: { id: scanId },
      data: { status: 'FAILED', completedAt: new Date(), error: String(error).slice(0, 500) },
    });
  }
}
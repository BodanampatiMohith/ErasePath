import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';

export async function assertKnownIdentifier(organizationId: number, sourceId: number, tableName: string, columnName?: string) {
  const table = await prisma.tableMeta.findFirst({
    where: { organizationId, dataSourceId: sourceId, tableName },
    include: { columns: columnName ? { where: { columnName } } : false },
  });

  if (!table || (columnName && table.columns.length === 0)) {
    throw new AppError(400, 'UNKNOWN_IDENTIFIER', `${tableName}${columnName ? `.${columnName}` : ''} is not in scanned metadata`);
  }
}
import crypto from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import { prisma } from '../config/prisma';
import { withTarget, quoteId } from '../connectors/mysql.connector';
import { getOwned } from './source.service';
import { AppError } from '../utils/errors';

export async function capturePreimages(organizationId: number, requestId: number) {
  const request = await prisma.erasureRequest.findFirst({
    where: { id: requestId, organizationId },
    include: { steps: true },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');

  const source = await getOwned(organizationId, request.dataSourceId);
  const salt = request.hashSalt;

  // Collect tables and columns that will be touched by non-RETAIN steps
  const targets = new Map<string, Set<string>>();
  for (const step of request.steps) {
    if (step.action === 'RETAIN') continue;
    if (!targets.has(step.tableName)) targets.set(step.tableName, new Set());
    if (step.columnName) {
      for (const col of step.columnName.split(', ').map((c) => c.trim())) {
        targets.get(step.tableName)!.add(col);
      }
    }
  }

  const preimages: {
    organizationId: number;
    erasureRequestId: number;
    tableName: string;
    columnName: string;
    valueHash: string;
  }[] = [];

  await withTarget(source, async (connection) => {
    for (const [tableName, columns] of targets) {
      for (const columnName of columns) {
        const [rows] = await connection.query<RowDataPacket[]>(
          `SELECT ${quoteId(columnName)} AS value FROM ${quoteId(tableName)} WHERE ${quoteId(columnName)} IS NOT NULL LIMIT 5000`,
        );
        for (const row of rows) {
          const raw = String(row.value ?? '');
          if (!raw) continue;
          const valueHash = crypto
            .createHash('sha256')
            .update(salt + raw)
            .digest('hex');
          preimages.push({ organizationId, erasureRequestId: requestId, tableName, columnName, valueHash });
        }
      }
    }
  });

  if (preimages.length) {
    await prisma.$transaction([
      prisma.subjectPreimage.deleteMany({ where: { erasureRequestId: requestId } }),
      prisma.subjectPreimage.createMany({ data: preimages }),
    ]);
  }
  return preimages.length;
}

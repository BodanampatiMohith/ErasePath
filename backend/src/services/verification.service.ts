import crypto from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import { prisma } from '../config/prisma';
import { withTarget, quoteId } from '../connectors/mysql.connector';
import { getOwned } from './source.service';
import { AppError } from '../utils/errors';
import { appendAuditEvent } from './audit.service';

export async function runVerification(organizationId: number, requestId: number, actorId: number) {
  const request = await prisma.erasureRequest.findFirst({
    where: { id: requestId, organizationId },
    include: { preimages: true, steps: true },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');
  if (request.status !== 'COMPLETED') throw new AppError(409, 'NOT_COMPLETED');

  const source = await getOwned(organizationId, request.dataSourceId);
  const salt = request.hashSalt;
  const preimageSet = new Set(request.preimages.map((p) => p.valueHash));

  const targets = new Map<string, Set<string>>();
  for (const step of request.steps) {
    if (!targets.has(step.tableName)) targets.set(step.tableName, new Set());
    if (step.columnName) {
      for (const col of step.columnName.split(', ').map((c) => c.trim())) {
        targets.get(step.tableName)!.add(col);
      }
    }
  }

  let tablesScanned = 0;
  let locationsChecked = 0;
  let residualCount = 0;
  const residuals: { table: string; column: string; count: number }[] = [];

  await withTarget(source, async (connection) => {
    for (const [tableName, columns] of targets) {
      tablesScanned++;
      for (const columnName of columns) {
        locationsChecked++;
        const [rows] = await connection.query<RowDataPacket[]>(
          `SELECT ${quoteId(columnName)} AS value FROM ${quoteId(tableName)} WHERE ${quoteId(columnName)} IS NOT NULL LIMIT 5000`,
        );
        let found = 0;
        for (const row of rows) {
          const raw = String(row.value ?? '');
          if (!raw) continue;
          const hash = crypto.createHash('sha256').update(salt + raw).digest('hex');
          if (preimageSet.has(hash)) found++;
        }
        if (found) {
          residuals.push({ table: tableName, column: columnName, count: found });
          residualCount += found;
        }
      }
    }
  });

  const verifyStatus = residualCount === 0 ? 'PASSED' : 'FAILED';
  const report = await prisma.verificationReport.create({
    data: {
      organizationId,
      erasureRequestId: requestId,
      tablesScanned,
      locationsChecked,
      residualCount,
      status: verifyStatus,
      report: { residuals, scannedAt: new Date().toISOString() },
    },
  });

  await appendAuditEvent({
    organizationId,
    actorId,
    eventType: 'VERIFICATION_COMPLETED',
    resourceType: 'erasure_request',
    resourceId: String(requestId),
    payload: { status: verifyStatus, residualCount },
  });

  return report;
}

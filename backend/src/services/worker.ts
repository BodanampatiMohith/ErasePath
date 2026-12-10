import { Queue, Worker } from 'bullmq';
import { redis } from '../config/redis';
import { prisma } from '../config/prisma';
import { logger } from '../config/logger';
import { withTarget, quoteId } from '../connectors/mysql.connector';
import { getOwned } from './source.service';
import { appendAuditEvent } from './audit.service';
import type { RowDataPacket } from 'mysql2';
import type { Connection } from 'mysql2/promise';
import type { PlanStep } from '@prisma/client';

export const EXECUTION_QUEUE = 'erasure-execution';
export const executionQueue = new Queue(EXECUTION_QUEUE, { connection: redis });

export interface ExecutionJobData {
  organizationId: number;
  requestId: number;
  executionId: number;
  actorId: number;
}

async function executeStep(step: PlanStep, connection: Connection): Promise<number> {
  if (step.action === 'RETAIN') return 0;

  const spec = step.spec as Record<string, unknown>;

  if (step.action === 'DELETE') {
    const subjectColumn = String(spec.subjectColumn ?? step.columnName ?? '');
    if (!subjectColumn) return 0;
    const [result] = await connection.query<RowDataPacket[]>(
      `DELETE FROM ${quoteId(step.tableName)} WHERE ${quoteId(subjectColumn)} IS NOT NULL LIMIT 10000`,
    );
    return (result as unknown as { affectedRows: number }).affectedRows ?? 0;
  }

  if (step.action === 'ANONYMIZE') {
    const columns: string[] = Array.isArray(spec.columns)
      ? (spec.columns as string[])
      : step.columnName
        ? step.columnName.split(', ').map((c) => c.trim())
        : [];
    if (!columns.length) return 0;
    const setClause = columns.map((col) => `${quoteId(col)} = NULL`).join(', ');
    const whereClause = columns.map((col) => `${quoteId(col)} IS NOT NULL`).join(' OR ');
    const [result] = await connection.query<RowDataPacket[]>(
      `UPDATE ${quoteId(step.tableName)} SET ${setClause} WHERE ${whereClause}`,
    );
    return (result as unknown as { affectedRows: number }).affectedRows ?? 0;
  }

  return 0;
}

export function startExecutionWorker() {
  const worker = new Worker<ExecutionJobData>(
    EXECUTION_QUEUE,
    async (job) => {
      const { organizationId, requestId, executionId, actorId } = job.data;
      logger.info({ requestId, executionId }, 'execution worker starting');

      await prisma.execution.update({
        where: { id: executionId },
        data: { status: 'RUNNING', startedAt: new Date() },
      });
      await prisma.erasureRequest.update({ where: { id: requestId }, data: { status: 'RUNNING' } });

      const request = await prisma.erasureRequest.findUniqueOrThrow({
        where: { id: requestId },
        include: { steps: { orderBy: { stepOrder: 'asc' } } },
      });
      const source = await getOwned(organizationId, request.dataSourceId);

      let failed = false;
      await withTarget(source, async (connection) => {
        for (const step of request.steps) {
          if (step.status === 'COMPLETED' || step.status === 'SKIPPED') continue;
          try {
            await prisma.planStep.update({
              where: { id: step.id },
              data: { status: 'RUNNING', attempts: { increment: 1 } },
            });
            const rowsAffected = await executeStep(step, connection);
            await prisma.planStep.update({
              where: { id: step.id },
              data: { status: 'COMPLETED', rowsAffected },
            });
            await appendAuditEvent({
              organizationId,
              actorId,
              eventType: 'STEP_COMPLETED',
              resourceType: 'plan_step',
              resourceId: String(step.id),
              payload: { action: step.action, tableName: step.tableName, rowsAffected },
            });
          } catch (err) {
            failed = true;
            await prisma.planStep.update({
              where: { id: step.id },
              data: { status: 'FAILED', error: String(err).slice(0, 500) },
            });
            logger.error({ err, stepId: step.id }, 'step execution failed');
            break;
          }
        }
      });

      const finalStatus: 'COMPLETED' | 'FAILED' = failed ? 'FAILED' : 'COMPLETED';
      await prisma.execution.update({
        where: { id: executionId },
        data: { status: finalStatus, completedAt: new Date() },
      });
      await prisma.erasureRequest.update({
        where: { id: requestId },
        data: { status: finalStatus },
      });
      await appendAuditEvent({
        organizationId,
        actorId,
        eventType: failed ? 'EXECUTION_FAILED' : 'EXECUTION_COMPLETED',
        resourceType: 'erasure_request',
        resourceId: String(requestId),
      });
      return { status: finalStatus };
    },
    { connection: redis, concurrency: 2 },
  );

  worker.on('failed', (job, err) =>
    logger.error({ err, jobId: job?.id }, 'execution job failed'),
  );
  logger.info('execution worker started');
  return worker;
}

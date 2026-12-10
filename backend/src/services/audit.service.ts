import crypto from 'node:crypto';
import { prisma } from '../config/prisma';

function hashEvent(previousHash: string | null, eventType: string, resourceId: string | null, payload: unknown, ts: string) {
  return crypto.createHash('sha256')
    .update([previousHash ?? '', eventType, resourceId ?? '', JSON.stringify(payload ?? null), ts].join('|'))
    .digest('hex');
}

export async function appendAuditEvent(params: {
  organizationId: number;
  actorId?: number;
  eventType: string;
  resourceType?: string;
  resourceId?: string;
  payload?: unknown;
}) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ eventHash: string }[]>`
      SELECT eventHash FROM audit_events
      WHERE organizationId = ${params.organizationId}
      ORDER BY id DESC LIMIT 1
      FOR UPDATE
    `;
    const previousHash = rows[0]?.eventHash ?? null;
    const now = new Date();
    const eventHash = hashEvent(previousHash, params.eventType, params.resourceId ?? null, params.payload, now.toISOString());
    return tx.auditEvent.create({
      data: {
        organizationId: params.organizationId,
        actorId: params.actorId,
        eventType: params.eventType,
        resourceType: params.resourceType,
        resourceId: params.resourceId,
        payload: params.payload !== undefined ? (params.payload as object) : undefined,
        previousHash,
        eventHash,
        createdAt: now,
      },
    });
  });
}

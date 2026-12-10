import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';
import { asyncHandler, AppError } from '../utils/errors';
import { prisma } from '../config/prisma';
import { generatePlan } from '../services/plan.service';
import { capturePreimages } from '../services/preimage.service';
import { executionQueue } from '../services/worker';
import { appendAuditEvent } from '../services/audit.service';
import { heavyLimiter } from '../middleware/rateLimit';

const createRequestSchema = z.object({
  dataSourceId: z.number().int().positive(),
  subjectType: z.string().min(1).max(50),
  subjectIdentifier: z.string().min(1).max(255),
});
const idParam = z.coerce.number().int().positive();
const operators = requireRole('ADMIN', 'OPERATOR');

export const requestRouter = Router();
requestRouter.use(authenticate);

requestRouter.get('/', operators, asyncHandler(async (req, res) => {
  const requests = await prisma.erasureRequest.findMany({
    where: { organizationId: req.auth!.orgId },
    include: { _count: { select: { steps: true } } },
    orderBy: { id: 'desc' },
  });
  res.json({ requests });
}));

requestRouter.post('/', operators, asyncHandler(async (req, res) => {
  const body = createRequestSchema.parse(req.body);
  const source = await prisma.dataSource.findFirst({
    where: { id: body.dataSourceId, organizationId: req.auth!.orgId },
  });
  if (!source) throw new AppError(404, 'SOURCE_NOT_FOUND');

  const request = await prisma.erasureRequest.create({
    data: {
      organizationId: req.auth!.orgId,
      dataSourceId: body.dataSourceId,
      subjectType: body.subjectType,
      subjectIdentifier: body.subjectIdentifier,
      hashSalt: crypto.randomBytes(16).toString('hex'),
      requestedById: req.auth!.userId,
      status: 'PENDING',
    },
  });

  await appendAuditEvent({
    organizationId: req.auth!.orgId,
    actorId: req.auth!.userId,
    eventType: 'REQUEST_CREATED',
    resourceType: 'erasure_request',
    resourceId: String(request.id),
    payload: { subjectType: body.subjectType },
  });

  res.status(201).json({ request });
}));

requestRouter.get('/:id', operators, asyncHandler(async (req, res) => {
  const request = await prisma.erasureRequest.findFirst({
    where: { id: idParam.parse(req.params.id), organizationId: req.auth!.orgId },
    include: {
      steps: { orderBy: { stepOrder: 'asc' } },
      executions: { orderBy: { id: 'desc' } },
      reports: { orderBy: { id: 'desc' } },
    },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');
  res.json({ request });
}));

requestRouter.post('/:id/analyze', operators, heavyLimiter, asyncHandler(async (req, res) => {
  const id = idParam.parse(req.params.id);
  const request = await prisma.erasureRequest.findFirst({
    where: { id, organizationId: req.auth!.orgId },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');
  if (request.status !== 'PENDING') throw new AppError(409, 'INVALID_STATE');

  await prisma.erasureRequest.update({ where: { id }, data: { status: 'ANALYZING' } });
  setImmediate(() => {
    void generatePlan(req.auth!.orgId, id).catch((err: unknown) => {
      void prisma.erasureRequest.update({
        where: { id },
        data: { status: 'FAILED' },
      }).catch(() => undefined);
      console.error('plan generation failed', err);
    });
  });

  res.status(202).json({ status: 'ANALYZING' });
}));

requestRouter.post('/:id/approve', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const id = idParam.parse(req.params.id);
  const request = await prisma.erasureRequest.findFirst({
    where: { id, organizationId: req.auth!.orgId },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');
  if (request.status !== 'PLAN_READY') throw new AppError(409, 'PLAN_NOT_READY');

  await prisma.erasureRequest.update({
    where: { id },
    data: { status: 'APPROVED', approvedById: req.auth!.userId },
  });

  await appendAuditEvent({
    organizationId: req.auth!.orgId,
    actorId: req.auth!.userId,
    eventType: 'REQUEST_APPROVED',
    resourceType: 'erasure_request',
    resourceId: String(id),
  });

  res.json({ approved: true });
}));

requestRouter.post('/:id/execute', operators, asyncHandler(async (req, res) => {
  const id = idParam.parse(req.params.id);
  const request = await prisma.erasureRequest.findFirst({
    where: { id, organizationId: req.auth!.orgId },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');
  if (request.status !== 'APPROVED') throw new AppError(409, 'NOT_APPROVED');

  await capturePreimages(req.auth!.orgId, id);

  const execution = await prisma.execution.create({
    data: {
      organizationId: req.auth!.orgId,
      erasureRequestId: id,
      idempotencyKey: crypto.randomUUID(),
      status: 'QUEUED',
    },
  });

  await executionQueue.add('execute', {
    organizationId: req.auth!.orgId,
    requestId: id,
    executionId: execution.id,
    actorId: req.auth!.userId,
  });

  await appendAuditEvent({
    organizationId: req.auth!.orgId,
    actorId: req.auth!.userId,
    eventType: 'EXECUTION_QUEUED',
    resourceType: 'erasure_request',
    resourceId: String(id),
  });

  res.status(202).json({ executionId: execution.id });
}));

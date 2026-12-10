import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/errors';
import { prisma } from '../config/prisma';

const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  before: z.coerce.number().int().positive().optional(),
});

export const auditRouter = Router();
auditRouter.use(authenticate, requireRole('ADMIN', 'AUDITOR'));

auditRouter.get('/', asyncHandler(async (req, res) => {
  const { limit, before } = pageSchema.parse(req.query);
  const events = await prisma.auditEvent.findMany({
    where: {
      organizationId: req.auth!.orgId,
      ...(before ? { id: { lt: before } } : {}),
    },
    orderBy: { id: 'desc' },
    take: limit,
  });
  res.json({
    events,
    nextBefore: events.length === limit ? events[events.length - 1].id : null,
  });
}));

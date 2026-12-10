import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';
import { asyncHandler, AppError } from '../utils/errors';
import { prisma } from '../config/prisma';
import { runVerification } from '../services/verification.service';

const idParam = z.coerce.number().int().positive();
const operators = requireRole('ADMIN', 'OPERATOR');

export const verificationRouter = Router();
verificationRouter.use(authenticate);

verificationRouter.get('/:requestId', operators, asyncHandler(async (req, res) => {
  const requestId = idParam.parse(req.params.requestId);
  // Verify org ownership
  const request = await prisma.erasureRequest.findFirst({
    where: { id: requestId, organizationId: req.auth!.orgId },
  });
  if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND');

  const reports = await prisma.verificationReport.findMany({
    where: { erasureRequestId: requestId, organizationId: req.auth!.orgId },
    orderBy: { id: 'desc' },
  });
  res.json({ reports });
}));

verificationRouter.post('/:requestId', operators, asyncHandler(async (req, res) => {
  const requestId = idParam.parse(req.params.requestId);
  const report = await runVerification(req.auth!.orgId, requestId, req.auth!.userId);
  res.status(201).json({ report });
}));

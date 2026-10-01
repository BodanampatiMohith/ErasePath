import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return next(new AppError(401, 'UNAUTHENTICATED'));

  try {
    const payload = jwt.verify(authorization.slice(7), env.JWT_SECRET) as jwt.JwtPayload;
    const userId = Number(payload.sub);
    const orgId = Number(payload.org);
    const role = payload.role;
    if (!Number.isInteger(userId) || !Number.isInteger(orgId) || !['ADMIN', 'OPERATOR', 'AUDITOR'].includes(String(role))) {
      throw new Error('Invalid token claims');
    }
    req.auth = { userId, orgId, role: role as Role };
    return next();
  } catch {
    return next(new AppError(401, 'INVALID_TOKEN'));
  }
}

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.auth || !roles.includes(req.auth.role)) return next(new AppError(403, 'FORBIDDEN'));
  return next();
};
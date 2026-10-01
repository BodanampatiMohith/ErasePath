import { Router, type Response } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { loginLimiter } from '../middleware/rateLimit';
import * as auth from '../services/auth.service';
import { asyncHandler } from '../utils/errors';
import { createUserSchema, loginSchema, registerSchema } from '../validators/auth';

const cookieName = 'ep_refresh';
const setRefreshCookie = (res: Response, token: string) => res.cookie(cookieName, token, {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/api/v1/auth',
  maxAge: 7 * 86_400_000,
});

export const authRouter = Router();

authRouter.post('/register', loginLimiter, asyncHandler(async (req, res) => {
  const body = registerSchema.parse(req.body);
  const result = await auth.register(body.orgName, body.email, body.password);
  setRefreshCookie(res, result.refreshToken);
  res.status(201).json({ accessToken: result.accessToken, user: result.user });
}));

authRouter.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const body = loginSchema.parse(req.body);
  const result = await auth.login(body.email, body.password);
  setRefreshCookie(res, result.refreshToken);
  res.json({ accessToken: result.accessToken, user: result.user });
}));

authRouter.post('/refresh', asyncHandler(async (req, res) => {
  const result = await auth.refresh(req.cookies?.[cookieName]);
  setRefreshCookie(res, result.refreshToken);
  res.json({ accessToken: result.accessToken, user: result.user });
}));

authRouter.post('/logout', asyncHandler(async (req, res) => {
  await auth.logout(req.cookies?.[cookieName]);
  res.clearCookie(cookieName, { path: '/api/v1/auth' });
  res.status(204).end();
}));

authRouter.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = await prisma.user.findFirstOrThrow({
    where: { id: req.auth!.userId, organizationId: req.auth!.orgId },
    select: { id: true, email: true, role: true, organizationId: true },
  });
  res.json({ user });
}));

export const userRouter = Router();
userRouter.use(authenticate, requireRole('ADMIN'));
userRouter.post('/', asyncHandler(async (req, res) => {
  const body = createUserSchema.parse(req.body);
  res.status(201).json({ user: await auth.createUser(req.auth!.orgId, body.email, body.password, body.role) });
}));
userRouter.get('/', asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    where: { organizationId: req.auth!.orgId },
    select: { id: true, email: true, role: true, isActive: true, createdAt: true },
  });
  res.json({ users });
}));
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import type { Role } from '@prisma/client';
import { AppError } from '../utils/errors';

const ACCESS_TTL = '15m';
const REFRESH_DAYS = 7;
const DUMMY_HASH = bcrypt.hashSync('constant-dummy-credential', 12);

export const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

function signAccess(user: { id: number; organizationId: number; role: Role }) {
  return jwt.sign({ sub: user.id, org: user.organizationId, role: user.role }, env.JWT_SECRET, { expiresIn: ACCESS_TTL });
}

async function issueRefresh(userId: number) {
  const rawToken = crypto.randomBytes(48).toString('hex');
  await prisma.refreshToken.create({
    data: { userId, tokenHash: sha256(rawToken), expiresAt: new Date(Date.now() + REFRESH_DAYS * 86_400_000) },
  });
  return rawToken;
}

const publicUser = (user: { id: number; email: string; role: Role; organizationId: number }) => ({
  id: user.id,
  email: user.email,
  role: user.role,
  organizationId: user.organizationId,
});

export async function assertEmailFree(email: string) {
  if (await prisma.user.findFirst({ where: { email } })) throw new AppError(409, 'EMAIL_TAKEN');
}

export async function register(organizationName: string, email: string, password: string) {
  await assertEmailFree(email);
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.$transaction(async (transaction) => {
    const organization = await transaction.organization.create({ data: { name: organizationName } });
    return transaction.user.create({
      data: { organizationId: organization.id, email, passwordHash, role: 'ADMIN' },
    });
  });

  return { accessToken: signAccess(user), refreshToken: await issueRefresh(user.id), user: publicUser(user) };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findFirst({ where: { email, isActive: true } });
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordMatches) throw new AppError(401, 'INVALID_CREDENTIALS');
  return { accessToken: signAccess(user), refreshToken: await issueRefresh(user.id), user: publicUser(user) };
}

export async function refresh(rawToken: string | undefined) {
  if (!rawToken) throw new AppError(401, 'NO_REFRESH_TOKEN');
  const record = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(rawToken) }, include: { user: true } });
  if (!record) throw new AppError(401, 'INVALID_REFRESH_TOKEN');

  if (record.revokedAt) {
    await prisma.refreshToken.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    throw new AppError(401, 'REFRESH_TOKEN_REUSED');
  }
  if (record.expiresAt < new Date() || !record.user.isActive) throw new AppError(401, 'REFRESH_EXPIRED');

  const nextRawToken = crypto.randomBytes(48).toString('hex');
  const rotation = await prisma.$transaction(async (transaction) => {
    const revoked = await transaction.refreshToken.updateMany({
      where: { id: record.id, userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count === 0) {
      await transaction.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return false;
    }
    await transaction.refreshToken.create({
      data: {
        userId: record.userId,
        tokenHash: sha256(nextRawToken),
        expiresAt: new Date(Date.now() + REFRESH_DAYS * 86_400_000),
      },
    });
    return true;
  });
  if (!rotation) throw new AppError(401, 'REFRESH_TOKEN_REUSED');
  return {
    accessToken: signAccess(record.user),
    refreshToken: nextRawToken,
    user: publicUser(record.user),
  };
}

export async function logout(rawToken: string | undefined) {
  if (!rawToken) return;
  await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(rawToken), revokedAt: null }, data: { revokedAt: new Date() } });
}

export async function createUser(organizationId: number, email: string, password: string, role: Role) {
  await assertEmailFree(email);
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { organizationId, email, passwordHash, role } });
  return publicUser(user);
}
import type { DataSource } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { withTarget } from '../connectors/mysql.connector';
import { encrypt } from '../utils/crypto';
import { AppError } from '../utils/errors';

export const toDto = (source: DataSource) => ({
  id: source.id,
  name: source.name,
  type: source.type,
  host: source.host,
  port: source.port,
  databaseName: source.databaseName,
  status: source.status,
  createdAt: source.createdAt,
});

export async function getOwned(organizationId: number, id: number) {
  const source = await prisma.dataSource.findFirst({ where: { id, organizationId } });
  if (!source) throw new AppError(404, 'SOURCE_NOT_FOUND');
  return source;
}

export async function create(organizationId: number, body: {
  name: string; host: string; port: number; databaseName: string; user: string; password: string;
}) {
  const allowedHosts = env.TARGET_HOST_ALLOWLIST.split(',').map((host) => host.trim()).filter(Boolean);
  if (!allowedHosts.includes(body.host)) throw new AppError(400, 'HOST_NOT_ALLOWED');

  const source = await prisma.dataSource.create({
    data: {
      organizationId,
      name: body.name,
      type: 'MYSQL',
      host: body.host,
      port: body.port,
      databaseName: body.databaseName,
      encryptedCredentials: encrypt(JSON.stringify({ user: body.user, password: body.password })),
    },
  });
  return toDto(source);
}

export async function test(organizationId: number, id: number) {
  const source = await getOwned(organizationId, id);
  try {
    await withTarget(source, async (connection) => { await connection.query('SELECT 1'); });
    await prisma.dataSource.update({ where: { id }, data: { status: 'CONNECTED' } });
    return { ok: true };
  } catch {
    await prisma.dataSource.update({ where: { id }, data: { status: 'ERROR' } });
    return { ok: false, error: 'CONNECTION_FAILED' };
  }
}

export async function remove(organizationId: number, id: number) {
  await getOwned(organizationId, id);
  await prisma.dataSource.delete({ where: { id } });
}
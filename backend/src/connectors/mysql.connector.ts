import mysql from 'mysql2/promise';
import { decrypt } from '../utils/crypto';
import { AppError } from '../utils/errors';

export interface TargetSource {
  host: string | null;
  port: number | null;
  databaseName: string | null;
  encryptedCredentials: string | null;
}

export async function withTarget<T>(source: TargetSource, callback: (connection: mysql.Connection) => Promise<T>): Promise<T> {
  if (!source.host || !source.databaseName || !source.encryptedCredentials) {
    throw new AppError(400, 'SOURCE_INCOMPLETE');
  }

  let credentials: { user: string; password: string };
  try {
    credentials = JSON.parse(decrypt(source.encryptedCredentials)) as { user: string; password: string };
  } catch {
    throw new AppError(400, 'SOURCE_CREDENTIALS_INVALID');
  }

  const connection = await mysql.createConnection({
    host: source.host,
    port: source.port ?? 3306,
    user: credentials.user,
    password: credentials.password,
    database: source.databaseName,
    connectTimeout: 5000,
  });

  try {
    return await callback(connection);
  } finally {
    await connection.end().catch(() => undefined);
  }
}

export const quoteId = (identifier: string) => mysql.escapeId(identifier);
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { randomUUID } from 'node:crypto';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/prisma';
import { redis } from './config/redis';
import cookieParser from 'cookie-parser';
import { authRouter, userRouter } from './routes/auth.routes';
import { sourceRouter } from './routes/source.routes';
import { requestRouter } from './routes/request.routes';
import { verificationRouter } from './routes/verification.routes';
import { auditRouter } from './routes/audit.routes';
import { errorHandler } from './utils/errors';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(pinoHttp({
    logger,
    genReqId: (req, res) => {
      const requestId = req.headers['x-request-id'] || randomUUID();
      res.setHeader('x-request-id', requestId);
      return requestId;
    },
  }));

  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.get('/api/v1/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      await redis.ping();
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'not_ready' });
    }
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/users', userRouter);
  app.use('/api/v1/sources', sourceRouter);
  app.use('/api/v1/requests', requestRouter);
  app.use('/api/v1/verify', verificationRouter);
  app.use('/api/v1/audit', auditRouter);

  app.use((_req, res) => res.status(404).json({ error: 'NOT_FOUND' }));
  app.use(errorHandler);
  return app;
}

import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const defaults = { standardHeaders: true, legacyHeaders: false, skip: () => env.NODE_ENV === 'test' };

export const loginLimiter = rateLimit({ ...defaults, windowMs: 60_000, limit: 5, message: { error: 'TOO_MANY_ATTEMPTS' } });
export const heavyLimiter = rateLimit({ ...defaults, windowMs: 60_000, limit: 10, message: { error: 'RATE_LIMITED' } });
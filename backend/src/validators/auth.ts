import { z } from 'zod';

const password = z.string().min(10).max(128);

export const registerSchema = z.object({
  orgName: z.string().min(2).max(100),
  email: z.string().email().max(255),
  password,
});

export const loginSchema = z.object({ email: z.string().email().max(255), password: z.string().min(1).max(128) });
export const createUserSchema = z.object({
  email: z.string().email().max(255),
  password,
  role: z.enum(['ADMIN', 'OPERATOR', 'AUDITOR']),
});
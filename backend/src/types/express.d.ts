import type { Role } from '@prisma/client';

export interface AuthContext {
  userId: number;
  orgId: number;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
      id?: string;
    }
  }
}
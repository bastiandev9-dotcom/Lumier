import type { NextFunction, Request, Response } from 'express';
import { getSession } from '@auth/express';
import { authConfig } from '../auth/config.js';

type SessionUser = {
  id: number;
  email?: string;
  name?: string;
  role?: string;
  status?: string;
};

async function readSession(req: Request): Promise<SessionUser | null> {
  const session = (await getSession(req as any, authConfig)) as any;
  const user = session?.user;
  if (!user?.id) return null;
  return {
    id: Number(user.id),
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
  };
}

export async function attachSession(req: Request, res: Response, next: NextFunction) {
  try {
    (req as any).authUser = await readSession(req);
  } catch {
    (req as any).authUser = null;
  }
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = ((req as any).authUser as SessionUser | undefined | null) ?? (await readSession(req));
  if (!user) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu' });
    return;
  }
  (req as any).authUser = user;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = ((req as any).authUser as SessionUser | undefined | null) ?? (await readSession(req));
  if (!user) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Akses khusus admin' });
    return;
  }
  (req as any).authUser = user;
  next();
}

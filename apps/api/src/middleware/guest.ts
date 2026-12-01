import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

export const GUEST_COOKIE = 'lumier_guest';

const TOKEN_PATTERN = /^[a-f0-9]{32}$/;

export function attachGuest(req: Request, res: Response, next: NextFunction) {
  const raw = req.cookies?.[GUEST_COOKIE];
  let token = typeof raw === 'string' ? raw : '';

  if (!TOKEN_PATTERN.test(token)) {
    token = crypto.randomBytes(16).toString('hex');
    res.cookie(GUEST_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
      domain: env.COOKIE_DOMAIN || undefined,
    });
  }

  (req as any).guestToken = token;
  next();
}

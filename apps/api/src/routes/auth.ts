import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { hashPassword, verifyPassword } from '@lumier/shared/server';
import { AppError, NotFoundError } from '../lib/errors.js';
import { validateBody } from '../middleware/validate.js';
import { attachSession, requireAuth } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  nama: z.string().trim().min(3).max(100),
  email: z.string().trim().email().max(100),
  password: z.string().min(6).max(72),
  telepon: z.string().trim().max(20).optional(),
});

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const nama = req.body.nama as string;
    const email = String(req.body.email).toLowerCase();
    const password = req.body.password as string;
    const telepon = (req.body.telepon as string | undefined) ?? null;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppError(409, 'Email sudah terdaftar');

    const user = await prisma.user.create({
      data: {
        nama,
        email,
        passwordHash: await hashPassword(password),
        telepon,
        role: 'customer',
        status: 'aktif',
      },
    });

    res.status(201).json({
      user: { id: user.userId, nama: user.nama, email: user.email, role: user.role },
    });
  } catch (error) {
    next(error);
  }
});

const forgotSchema = z.object({ email: z.string().trim().email() });

router.post('/forgot-password', validateBody(forgotSchema), async (req, res, next) => {
  try {
    const email = String(req.body.email).toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      res.json({ ok: true, message: 'Jika email terdaftar, link reset telah dikirim.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await prisma.passwordReset.create({ data: { email, token: tokenHash } });

    const link = `${env.APP_URL}/reset-password?token=${token}`;
    console.log(`[reset-password] ${email}: ${link}`);

    res.json({
      ok: true,
      message: 'Jika email terdaftar, link reset telah dikirim.',
      ...(env.NODE_ENV !== 'production' ? { devLink: link } : {}),
    });
  } catch (error) {
    next(error);
  }
});

const resetSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(6).max(72),
});

router.post('/reset-password', validateBody(resetSchema), async (req, res, next) => {
  try {
    const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const reset = await prisma.passwordReset.findFirst({
      where: { token: tokenHash, used: false },
    });

    if (!reset || reset.expiresAt < new Date()) {
      throw new AppError(400, 'Token tidak valid atau sudah kadaluarsa');
    }

    const user = await prisma.user.findUnique({ where: { email: reset.email } });
    if (!user) throw new AppError(400, 'Email tidak ditemukan');

    const passwordHash = await hashPassword(req.body.password);
    await prisma.$transaction([
      prisma.user.update({ where: { userId: user.userId }, data: { passwordHash } }),
      prisma.passwordReset.update({ where: { id: reset.id }, data: { used: true } }),
    ]);

    res.json({ ok: true, message: 'Password berhasil diubah' });
  } catch (error) {
    next(error);
  }
});

router.get('/me', attachSession, (req, res) => {
  res.json({ user: (req as any).authUser });
});

const updateProfileSchema = z.object({
  nama: z.string().trim().min(3).max(100).optional(),
  telepon: z.string().trim().max(20).nullish(),
  avatar: z.string().trim().max(255).nullish(),
});

router.patch('/me', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const admin = (req as any).authUser as { id: number };
    const body = req.body as z.infer<typeof updateProfileSchema>;

    const user = await prisma.user.update({
      where: { userId: admin.id },
      data: {
        ...(body.nama !== undefined ? { nama: body.nama } : {}),
        ...(body.telepon !== undefined ? { telepon: body.telepon ?? null } : {}),
        ...(body.avatar !== undefined ? { avatar: body.avatar ?? null } : {}),
      },
    });

    res.json({
      user: {
        id: user.userId,
        nama: user.nama,
        email: user.email,
        telepon: user.telepon,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(72),
});

router.post('/change-password', requireAuth, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const admin = (req as any).authUser as { id: number };
    const body = req.body as z.infer<typeof changePasswordSchema>;

    const user = await prisma.user.findUnique({ where: { userId: admin.id } });
    if (!user) throw new NotFoundError('User tidak ditemukan');

    const valid = await verifyPassword(body.currentPassword, user.passwordHash);
    if (!valid) throw new AppError(400, 'Password lama salah');

    await prisma.user.update({
      where: { userId: user.userId },
      data: { passwordHash: await hashPassword(body.newPassword) },
    });

    res.json({ ok: true, message: 'Password berhasil diubah' });
  } catch (error) {
    next(error);
  }
});

export default router;

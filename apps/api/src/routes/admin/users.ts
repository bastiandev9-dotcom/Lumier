import { Router } from 'express';
import { z } from 'zod';
import { Prisma, Role, UserStatus } from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import { AppError, ForbiddenError, NotFoundError, ValidationError } from '../../lib/errors.js';
import { validateBody, validateQuery, validatedQuery } from '../../middleware/validate.js';

const router = Router();

const listQuerySchema = z.object({
  q: z.string().trim().max(150).optional(),
  role: z.enum(['customer', 'admin']).optional(),
  status: z.enum(['aktif', 'nonaktif', 'diblokir']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const patchSchema = z.object({
  role: z.enum(['customer', 'admin']).optional(),
  status: z.enum(['aktif', 'nonaktif', 'diblokir']).optional(),
});

type AdminUser = Prisma.UserGetPayload<{
  include: { _count: { select: { orders: true } } };
}>;

function serializeUser(user: AdminUser) {
  return {
    userId: user.userId,
    nama: user.nama,
    email: user.email,
    telepon: user.telepon,
    avatar: user.avatar,
    role: user.role,
    status: user.status,
    orderCount: user._count.orders,
    createdAt: user.createdAt,
  };
}

async function findUserById(userId: number) {
  const user = await prisma.user.findUnique({
    where: { userId },
    include: { _count: { select: { orders: true } } },
  });
  if (!user) throw new NotFoundError('User tidak ditemukan');
  return user;
}

router.get('/', validateQuery(listQuerySchema), async (req, res, next) => {
  try {
    const query = validatedQuery<z.infer<typeof listQuerySchema>>(res);
    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role as Role } : {}),
      ...(query.status ? { status: query.status as UserStatus } : {}),
      ...(query.q
        ? {
            OR: [
              { nama: { contains: query.q, mode: 'insensitive' } },
              { email: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        include: { _count: { select: { orders: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    res.json({
      users: users.map(serializeUser),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validateBody(patchSchema), async (req, res, next) => {
  try {
    const admin = (req as any).authUser as { id: number };
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const user = await findUserById(userId);
    const body = req.body as z.infer<typeof patchSchema>;

    if (body.role !== undefined && user.role === 'admin' && body.role !== 'admin') {
      if (userId === admin.id) {
        throw new ForbiddenError('Admin tidak bisa menurunkan role sendiri');
      }
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        throw new AppError(409, 'Admin terakhir tidak boleh diturunkan');
      }
    }

    const updated = await prisma.user.update({
      where: { userId },
      data: {
        ...(body.role !== undefined ? { role: body.role } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
      include: { _count: { select: { orders: true } } },
    });

    res.json({ user: serializeUser(updated) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const admin = (req as any).authUser as { id: number };
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const user = await findUserById(userId);
    if (userId === admin.id) {
      throw new ForbiddenError('Tidak bisa menghapus akun sendiri');
    }
    if (user.role === 'admin') {
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        throw new AppError(409, 'Admin terakhir tidak boleh dihapus');
      }
    }
    if (user._count.orders > 0) {
      throw new AppError(409, 'User masih memiliki order dan tidak bisa dihapus');
    }

    await prisma.user.delete({ where: { userId } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;

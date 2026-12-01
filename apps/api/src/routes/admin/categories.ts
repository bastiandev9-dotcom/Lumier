import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import { AppError, NotFoundError, isUniqueViolation } from '../../lib/errors.js';
import { slugify } from '../../lib/format.js';
import { validateBody } from '../../middleware/validate.js';

const router = Router();

const categorySchema = z.object({
  namaKategori: z.string().trim().min(1).max(50),
  slug: z.string().trim().max(50).optional(),
  deskripsi: z.string().trim().max(255).nullish(),
  icon: z.string().trim().max(50).nullish(),
  urutan: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const categoryPatchSchema = z.object({
  namaKategori: z.string().trim().min(1).max(50).optional(),
  slug: z.string().trim().max(50).optional(),
  deskripsi: z.string().trim().max(255).nullish(),
  icon: z.string().trim().max(50).nullish(),
  urutan: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

type CategoryWithCount = Prisma.CategoryGetPayload<{
  include: { _count: { select: { products: true } } };
}>;

function serializeCategory(category: CategoryWithCount) {
  return {
    categoryId: category.categoryId,
    namaKategori: category.namaKategori,
    slug: category.slug,
    deskripsi: category.deskripsi,
    icon: category.icon,
    urutan: category.urutan,
    isActive: category.isActive,
    productCount: category._count.products,
    createdAt: category.createdAt,
  };
}

async function findCategoryById(categoryId: number) {
  const category = await prisma.category.findUnique({
    where: { categoryId },
    include: { _count: { select: { products: true } } },
  });
  if (!category) throw new NotFoundError('Kategori tidak ditemukan');
  return category;
}

router.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: [{ urutan: 'asc' }, { namaKategori: 'asc' }],
    });
    res.json({ categories: categories.map(serializeCategory) });
  } catch (error) {
    next(error);
  }
});

router.post('/', validateBody(categorySchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof categorySchema>;
    const slug = body.slug?.trim() || slugify(body.namaKategori);
    try {
      const category = await prisma.category.create({
        data: {
          namaKategori: body.namaKategori,
          slug,
          deskripsi: body.deskripsi ?? null,
          icon: body.icon ?? null,
          urutan: body.urutan,
          isActive: body.isActive,
        },
        include: { _count: { select: { products: true } } },
      });
      res.status(201).json({ category: serializeCategory(category) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Slug kategori sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validateBody(categoryPatchSchema), async (req, res, next) => {
  try {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new AppError(400, 'Parameter ID tidak valid');
    }

    const current = await findCategoryById(categoryId);
    const body = req.body as z.infer<typeof categoryPatchSchema>;
    const slug = body.slug?.trim() || (body.namaKategori ? slugify(body.namaKategori) : current.slug);

    try {
      const category = await prisma.category.update({
        where: { categoryId },
        data: {
          ...(body.namaKategori !== undefined ? { namaKategori: body.namaKategori } : {}),
          slug,
          ...(body.deskripsi !== undefined ? { deskripsi: body.deskripsi ?? null } : {}),
          ...(body.icon !== undefined ? { icon: body.icon ?? null } : {}),
          ...(body.urutan !== undefined ? { urutan: body.urutan } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
        include: { _count: { select: { products: true } } },
      });
      res.json({ category: serializeCategory(category) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Slug kategori sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new AppError(400, 'Parameter ID tidak valid');
    }

    const category = await findCategoryById(categoryId);
    if (category._count.products > 0) {
      throw new AppError(409, 'Kategori masih digunakan produk');
    }
    await prisma.category.delete({ where: { categoryId } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;

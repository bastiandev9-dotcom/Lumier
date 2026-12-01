import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import { AppError, NotFoundError, isUniqueViolation } from '../../lib/errors.js';
import { slugify } from '../../lib/format.js';
import { validateBody } from '../../middleware/validate.js';

const router = Router();

const brandSchema = z.object({
  namaBrand: z.string().trim().min(1).max(100),
  slug: z.string().trim().max(100).optional(),
  logo: z.string().trim().max(255).nullish(),
  deskripsi: z.string().trim().nullish(),
  negaraAsal: z.string().trim().max(50).nullish(),
  website: z.string().trim().max(255).nullish(),
  isActive: z.boolean().default(true),
});

const brandPatchSchema = z.object({
  namaBrand: z.string().trim().min(1).max(100).optional(),
  slug: z.string().trim().max(100).optional(),
  logo: z.string().trim().max(255).nullish(),
  deskripsi: z.string().trim().nullish(),
  negaraAsal: z.string().trim().max(50).nullish(),
  website: z.string().trim().max(255).nullish(),
  isActive: z.boolean().optional(),
});

type BrandWithCount = Prisma.BrandGetPayload<{
  include: { _count: { select: { products: true } } };
}>;

function serializeBrand(brand: BrandWithCount) {
  return {
    brandId: brand.brandId,
    namaBrand: brand.namaBrand,
    slug: brand.slug,
    logo: brand.logo,
    deskripsi: brand.deskripsi,
    negaraAsal: brand.negaraAsal,
    website: brand.website,
    isActive: brand.isActive,
    productCount: brand._count.products,
    createdAt: brand.createdAt,
  };
}

async function findBrandById(brandId: number) {
  const brand = await prisma.brand.findUnique({
    where: { brandId },
    include: { _count: { select: { products: true } } },
  });
  if (!brand) throw new NotFoundError('Brand tidak ditemukan');
  return brand;
}

router.get('/', async (_req, res, next) => {
  try {
    const brands = await prisma.brand.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { namaBrand: 'asc' },
    });
    res.json({ brands: brands.map(serializeBrand) });
  } catch (error) {
    next(error);
  }
});

router.post('/', validateBody(brandSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof brandSchema>;
    const slug = body.slug?.trim() || slugify(body.namaBrand);
    try {
      const brand = await prisma.brand.create({
        data: {
          namaBrand: body.namaBrand,
          slug,
          logo: body.logo ?? null,
          deskripsi: body.deskripsi ?? null,
          negaraAsal: body.negaraAsal ?? null,
          website: body.website ?? null,
          isActive: body.isActive,
        },
        include: { _count: { select: { products: true } } },
      });
      res.status(201).json({ brand: serializeBrand(brand) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Slug brand sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validateBody(brandPatchSchema), async (req, res, next) => {
  try {
    const brandId = Number(req.params.id);
    if (!Number.isInteger(brandId) || brandId <= 0) {
      throw new AppError(400, 'Parameter ID tidak valid');
    }

    const current = await findBrandById(brandId);
    const body = req.body as z.infer<typeof brandPatchSchema>;
    const slug =
      body.slug?.trim() || (body.namaBrand ? slugify(body.namaBrand) : current.slug);

    try {
      const brand = await prisma.brand.update({
        where: { brandId },
        data: {
          ...(body.namaBrand !== undefined ? { namaBrand: body.namaBrand } : {}),
          slug,
          ...(body.logo !== undefined ? { logo: body.logo ?? null } : {}),
          ...(body.deskripsi !== undefined ? { deskripsi: body.deskripsi ?? null } : {}),
          ...(body.negaraAsal !== undefined ? { negaraAsal: body.negaraAsal ?? null } : {}),
          ...(body.website !== undefined ? { website: body.website ?? null } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
        include: { _count: { select: { products: true } } },
      });
      res.json({ brand: serializeBrand(brand) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Slug brand sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const brandId = Number(req.params.id);
    if (!Number.isInteger(brandId) || brandId <= 0) {
      throw new AppError(400, 'Parameter ID tidak valid');
    }

    const brand = await findBrandById(brandId);
    if (brand._count.products > 0) {
      throw new AppError(409, 'Brand masih digunakan produk');
    }
    await prisma.brand.delete({ where: { brandId } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;

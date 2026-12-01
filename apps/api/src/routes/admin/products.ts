import { Router } from 'express';
import { z } from 'zod';
import {
  Prisma,
  Product,
  ProductGallery,
  ProductNote,
  ProductVariant,
} from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import {
  AppError,
  NotFoundError,
  ValidationError,
  isUniqueViolation,
} from '../../lib/errors.js';
import { slugify } from '../../lib/format.js';
import { validateBody, validateQuery, validatedQuery } from '../../middleware/validate.js';

const router = Router();

const listQuerySchema = z.object({
  q: z.string().trim().max(150).optional(),
  status: z.enum(['aktif', 'habis', 'nonaktif', 'draft']).optional(),
  brandId: z.coerce.number().int().positive().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const productSchema = z
  .object({
    namaProduk: z.string().trim().min(1).max(150),
    slug: z.string().trim().max(150).optional(),
    brandId: z.number().int().positive(),
    categoryId: z.number().int().positive(),
    harga: z.number().int().min(0),
    hargaDiskon: z.number().int().min(0).nullable().optional(),
    deskripsi: z.string().default(''),
    aroma: z.enum(['woody', 'floral', 'fresh', 'oriental', 'citrus', 'spicy', 'aquatic', 'gourmand']),
    gender: z.enum(['pria', 'wanita', 'unisex']),
    stok: z.number().int().min(0).default(0),
    stokMinimum: z.number().int().min(0).default(5),
    gambarUtama: z.string().trim().min(1).max(255),
    status: z.enum(['aktif', 'habis', 'nonaktif', 'draft']).default('aktif'),
    isBestSeller: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
  })
  .refine((data) => data.hargaDiskon == null || data.hargaDiskon <= data.harga, {
    message: 'Harga diskon tidak boleh lebih besar dari harga',
  });

const productPatchSchema = z.object({
  namaProduk: z.string().trim().min(1).max(150).optional(),
  slug: z.string().trim().max(150).optional(),
  brandId: z.number().int().positive().optional(),
  categoryId: z.number().int().positive().optional(),
  harga: z.number().int().min(0).optional(),
  hargaDiskon: z.number().int().min(0).nullable().optional(),
  deskripsi: z.string().optional(),
  aroma: z.enum(['woody', 'floral', 'fresh', 'oriental', 'citrus', 'spicy', 'aquatic', 'gourmand']).optional(),
  gender: z.enum(['pria', 'wanita', 'unisex']).optional(),
  stok: z.number().int().min(0).optional(),
  stokMinimum: z.number().int().min(0).optional(),
  gambarUtama: z.string().trim().min(1).max(255).optional(),
  status: z.enum(['aktif', 'habis', 'nonaktif', 'draft']).optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
});

const variantSchema = z.object({
  ukuran: z.string().trim().min(1).max(20),
  stok: z.number().int().min(0).default(0),
  sku: z.string().trim().max(50).nullish(),
  isActive: z.boolean().default(true),
});

const variantPatchSchema = z.object({
  variantId: z.number().int().positive(),
  ukuran: z.string().trim().min(1).max(20).optional(),
  stok: z.number().int().min(0).optional(),
  sku: z.string().trim().max(50).nullish(),
  isActive: z.boolean().optional(),
});

const variantDeleteSchema = z.object({
  variantId: z.number().int().positive(),
});

const gallerySchema = z.object({
  gambar: z.string().trim().min(1).max(255),
  urutan: z.number().int().min(0).optional(),
});

const galleryInputSchema = z.union([gallerySchema, z.array(gallerySchema).min(1)]);

const galleryDeleteSchema = z.object({
  galleryId: z.number().int().positive(),
});

const noteSchema = z.object({
  note: z.string().trim().min(1).max(100),
  tipeNote: z.enum(['top', 'middle', 'base']).optional(),
  urutan: z.number().int().min(0).optional(),
});

const notesSchema = z.object({
  notes: z.array(noteSchema).min(1).max(50),
});

type ProductFull = Prisma.ProductGetPayload<{
  include: {
    brand: true;
    category: true;
    variants: true;
    gallery: true;
    notes: true;
  };
}>;

type ProductListRow = Prisma.ProductGetPayload<{
  include: {
    brand: true;
    category: true;
    _count: { select: { variants: true; gallery: true; notes: true; orderItems: true } };
  };
}>;

function serializeVariant(variant: ProductVariant) {
  return {
    variantId: variant.variantId,
    ukuran: variant.ukuran,
    stok: variant.stok,
    sku: variant.sku,
    isActive: variant.isActive,
  };
}

function serializeGallery(item: ProductGallery) {
  return {
    galleryId: item.galleryId,
    gambar: item.gambar,
    urutan: item.urutan,
  };
}

function serializeNote(note: ProductNote) {
  return {
    noteId: note.noteId,
    note: note.note,
    tipeNote: note.tipeNote,
    urutan: note.urutan,
  };
}

function serializeProductFull(product: ProductFull) {
  return {
    productId: product.productId,
    namaProduk: product.namaProduk,
    slug: product.slug,
    brandId: product.brandId,
    brand: {
      brandId: product.brand.brandId,
      namaBrand: product.brand.namaBrand,
      slug: product.brand.slug,
    },
    categoryId: product.categoryId,
    category: {
      categoryId: product.category.categoryId,
      namaKategori: product.category.namaKategori,
      slug: product.category.slug,
    },
    harga: product.harga,
    hargaDiskon: product.hargaDiskon,
    deskripsi: product.deskripsi,
    aroma: product.aroma,
    gender: product.gender,
    stok: product.stok,
    stokMinimum: product.stokMinimum,
    gambarUtama: product.gambarUtama,
    ratingAvg: Number(product.ratingAvg),
    totalReview: product.totalReview,
    totalTerjual: product.totalTerjual,
    status: product.status,
    isBestSeller: product.isBestSeller,
    isNewArrival: product.isNewArrival,
    variants: [...product.variants]
      .sort((a, b) => a.ukuran.localeCompare(b.ukuran))
      .map(serializeVariant),
    gallery: [...product.gallery]
      .sort((a, b) => a.urutan - b.urutan)
      .map(serializeGallery),
    notes: [...product.notes]
      .sort((a, b) => a.urutan - b.urutan)
      .map(serializeNote),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

function serializeProductList(product: ProductListRow) {
  return {
    productId: product.productId,
    namaProduk: product.namaProduk,
    slug: product.slug,
    brand: {
      brandId: product.brand.brandId,
      namaBrand: product.brand.namaBrand,
      slug: product.brand.slug,
    },
    category: {
      categoryId: product.category.categoryId,
      namaKategori: product.category.namaKategori,
      slug: product.category.slug,
    },
    harga: product.harga,
    hargaDiskon: product.hargaDiskon,
    stok: product.stok,
    gambarUtama: product.gambarUtama,
    ratingAvg: Number(product.ratingAvg),
    totalReview: product.totalReview,
    totalTerjual: product.totalTerjual,
    status: product.status,
    isBestSeller: product.isBestSeller,
    isNewArrival: product.isNewArrival,
    variantCount: product._count.variants,
    galleryCount: product._count.gallery,
    noteCount: product._count.notes,
    createdAt: product.createdAt,
  };
}

async function findProductById(productId: number) {
  const product = await prisma.product.findUnique({
    where: { productId },
    include: { brand: true, category: true, variants: true, gallery: true, notes: true },
  });
  if (!product) throw new NotFoundError('Produk tidak ditemukan');
  return product;
}

async function assertBrandAndCategoryExist(brandId: number, categoryId: number) {
  const [brand, category] = await Promise.all([
    prisma.brand.findUnique({ where: { brandId } }),
    prisma.category.findUnique({ where: { categoryId } }),
  ]);
  if (!brand) throw new NotFoundError('Brand tidak ditemukan');
  if (!category) throw new NotFoundError('Kategori tidak ditemukan');
}

router.get('/', validateQuery(listQuerySchema), async (req, res, next) => {
  try {
    const query = validatedQuery<z.infer<typeof listQuerySchema>>(res);
    const where: Prisma.ProductWhereInput = {
      ...(query.status ? { status: query.status as Product['status'] } : {}),
      ...(query.brandId ? { brandId: query.brandId } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.q
        ? {
            OR: [
              { namaProduk: { contains: query.q, mode: 'insensitive' } },
              { slug: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          brand: true,
          category: true,
          _count: { select: { variants: true, gallery: true, notes: true, orderItems: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    res.json({
      products: products.map(serializeProductList),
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

router.get('/:id', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    const product = await findProductById(productId);
    res.json({ product: serializeProductFull(product) });
  } catch (error) {
    next(error);
  }
});

router.post('/', validateBody(productSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof productSchema>;
    await assertBrandAndCategoryExist(body.brandId, body.categoryId);
    const slug = body.slug?.trim() || slugify(body.namaProduk);

    try {
      const product = await prisma.product.create({
        data: {
          namaProduk: body.namaProduk,
          slug,
          brandId: body.brandId,
          categoryId: body.categoryId,
          harga: body.harga,
          hargaDiskon: body.hargaDiskon ?? null,
          deskripsi: body.deskripsi,
          aroma: body.aroma,
          gender: body.gender,
          stok: body.stok,
          stokMinimum: body.stokMinimum,
          gambarUtama: body.gambarUtama,
          status: body.status,
          isBestSeller: body.isBestSeller,
          isNewArrival: body.isNewArrival,
        },
        include: { brand: true, category: true, variants: true, gallery: true, notes: true },
      });
      res.status(201).json({ product: serializeProductFull(product) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Slug produk sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validateBody(productPatchSchema), async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const current = await findProductById(productId);
    const body = req.body as z.infer<typeof productPatchSchema>;
    const brandId = body.brandId ?? current.brandId;
    const categoryId = body.categoryId ?? current.categoryId;
    const harga = body.harga ?? current.harga;
    const hargaDiskon = body.hargaDiskon !== undefined ? body.hargaDiskon : current.hargaDiskon;

    if (hargaDiskon != null && hargaDiskon > harga) {
      throw new ValidationError('Harga diskon tidak boleh lebih besar dari harga');
    }
    await assertBrandAndCategoryExist(brandId, categoryId);

    const slug =
      body.slug?.trim() || (body.namaProduk ? slugify(body.namaProduk) : current.slug);

    try {
      const product = await prisma.product.update({
        where: { productId },
        data: {
          ...(body.namaProduk !== undefined ? { namaProduk: body.namaProduk } : {}),
          slug,
          brandId,
          categoryId,
          ...(body.harga !== undefined ? { harga: body.harga } : {}),
          ...(body.hargaDiskon !== undefined ? { hargaDiskon: body.hargaDiskon } : {}),
          ...(body.deskripsi !== undefined ? { deskripsi: body.deskripsi } : {}),
          ...(body.aroma !== undefined ? { aroma: body.aroma } : {}),
          ...(body.gender !== undefined ? { gender: body.gender } : {}),
          ...(body.stok !== undefined ? { stok: body.stok } : {}),
          ...(body.stokMinimum !== undefined ? { stokMinimum: body.stokMinimum } : {}),
          ...(body.gambarUtama !== undefined ? { gambarUtama: body.gambarUtama } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
          ...(body.isBestSeller !== undefined ? { isBestSeller: body.isBestSeller } : {}),
          ...(body.isNewArrival !== undefined ? { isNewArrival: body.isNewArrival } : {}),
        },
        include: { brand: true, category: true, variants: true, gallery: true, notes: true },
      });
      res.json({ product: serializeProductFull(product) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Slug produk sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const product = await prisma.product.findUnique({
      where: { productId },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!product) throw new NotFoundError('Produk tidak ditemukan');
    if (product._count.orderItems > 0) {
      throw new AppError(409, 'Produk sudah dipakai dalam order dan tidak bisa dihapus');
    }

    await prisma.product.delete({ where: { productId } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/variants', validateBody(variantSchema), async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    await findProductById(productId);
    const body = req.body as z.infer<typeof variantSchema>;

    try {
      const variant = await prisma.productVariant.create({
        data: {
          productId,
          ukuran: body.ukuran,
          stok: body.stok,
          sku: body.sku ?? null,
          isActive: body.isActive,
        },
      });
      res.status(201).json({ variant: serializeVariant(variant) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Ukuran atau SKU varian sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/variants', validateBody(variantPatchSchema), async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    await findProductById(productId);
    const body = req.body as z.infer<typeof variantPatchSchema>;

    const variant = await prisma.productVariant.findFirst({
      where: { variantId: body.variantId, productId },
    });
    if (!variant) throw new NotFoundError('Varian tidak ditemukan');

    try {
      const updated = await prisma.productVariant.update({
        where: { variantId: body.variantId },
        data: {
          ...(body.ukuran !== undefined ? { ukuran: body.ukuran } : {}),
          ...(body.stok !== undefined ? { stok: body.stok } : {}),
          ...(body.sku !== undefined ? { sku: body.sku ?? null } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
      });
      res.json({ variant: serializeVariant(updated) });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, 'Ukuran atau SKU varian sudah dipakai');
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.delete('/:id/variants', validateBody(variantDeleteSchema), async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    await findProductById(productId);
    const body = req.body as z.infer<typeof variantDeleteSchema>;

    const variant = await prisma.productVariant.findFirst({
      where: { variantId: body.variantId, productId },
    });
    if (!variant) throw new NotFoundError('Varian tidak ditemukan');

    await prisma.productVariant.delete({ where: { variantId: body.variantId } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/gallery', validateBody(galleryInputSchema), async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    await findProductById(productId);
    const body = req.body as z.infer<typeof galleryInputSchema>;
    const items = Array.isArray(body) ? body : [body];

    const gallery = await prisma.productGallery.createMany({
      data: items.map((item) => ({
        productId,
        gambar: item.gambar,
        urutan: item.urutan ?? 0,
      })),
    });

    const created = await prisma.productGallery.findMany({
      where: { productId },
      orderBy: [{ urutan: 'asc' }, { galleryId: 'asc' }],
    });
    res.status(201).json({ gallery: created.map(serializeGallery), count: gallery.count });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id/gallery', validateBody(galleryDeleteSchema), async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    await findProductById(productId);
    const body = req.body as z.infer<typeof galleryDeleteSchema>;

    const gallery = await prisma.productGallery.findFirst({
      where: { galleryId: body.galleryId, productId },
    });
    if (!gallery) throw new NotFoundError('Galeri tidak ditemukan');

    await prisma.productGallery.delete({ where: { galleryId: body.galleryId } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/notes', validateBody(notesSchema), async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    await findProductById(productId);
    const body = req.body as z.infer<typeof notesSchema>;

    await prisma.$transaction(async (tx) => {
      await tx.productNote.deleteMany({ where: { productId } });
      await tx.productNote.createMany({
        data: body.notes.map((note, index) => ({
          productId,
          note: note.note,
          tipeNote: note.tipeNote ?? 'middle',
          urutan: note.urutan ?? index,
        })),
      });
    });

    const notes = await prisma.productNote.findMany({
      where: { productId },
      orderBy: [{ urutan: 'asc' }, { noteId: 'asc' }],
    });
    res.json({ notes: notes.map(serializeNote) });
  } catch (error) {
    next(error);
  }
});

export default router;

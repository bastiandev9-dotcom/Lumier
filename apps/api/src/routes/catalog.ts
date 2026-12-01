import { Router } from 'express';
import { z } from 'zod';
import { Prisma, Product, ProductGallery, ProductNote, ProductVariant, Review } from '@lumier/database';
import { prisma } from '../lib/prisma.js';
import { effectivePrice } from '../lib/format.js';
import { ValidationError, NotFoundError } from '../lib/errors.js';
import { validateQuery, validatedQuery } from '../middleware/validate.js';

const router = Router();

const csvField = z.preprocess(
  (value) => (Array.isArray(value) ? value.join(',') : value),
  z.string().trim().max(300).optional()
);

const optionalBoolean = z.preprocess(
  (value) => value === true || value === 'true' || value === '1',
  z.boolean()
).optional();

const catalogQuerySchema = z.object({
  brand: csvField,
  kategori: csvField,
  aroma: csvField,
  gender: csvField,
  q: z.string().trim().max(150).optional(),
  sort: z.enum(['terbaru', 'termurah', 'termahal', 'nama', 'terlaris']).default('terbaru'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  hargaMin: z.coerce.number().int().min(0).optional(),
  hargaMax: z.coerce.number().int().min(0).optional(),
  bestSeller: optionalBoolean,
  newArrival: optionalBoolean,
});

const reviewQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

type CatalogQuery = z.infer<typeof catalogQuerySchema>;
type ReviewQuery = z.infer<typeof reviewQuerySchema>;

const AROMA_VALUES = [
  'woody',
  'floral',
  'fresh',
  'oriental',
  'citrus',
  'spicy',
  'aquatic',
  'gourmand',
] as const;

const GENDER_VALUES = ['pria', 'wanita', 'unisex'] as const;

function splitCsv(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseAllowedValues<T extends string>(
  field: string,
  values: string[],
  allowed: readonly T[]
): T[] {
  const invalid = values.filter((value) => !allowed.includes(value as T));
  if (invalid.length > 0) {
    throw new ValidationError(`Parameter ${field} tidak valid`);
  }
  return values as T[];
}

function parsePositiveInt(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new ValidationError('Parameter ID tidak valid');
  }
  return parsed;
}

type CatalogFilter = {
  conditions: Prisma.Sql[];
};

function buildCatalogFilter(query: CatalogQuery): CatalogFilter {
  const brandTokens = splitCsv(query.brand);
  const categoryTokens = splitCsv(query.kategori);
  const aromas = parseAllowedValues('aroma', splitCsv(query.aroma), AROMA_VALUES);
  const genders = parseAllowedValues('gender', splitCsv(query.gender), GENDER_VALUES);

  if (
    query.hargaMin != null &&
    query.hargaMax != null &&
    query.hargaMin > query.hargaMax
  ) {
    throw new ValidationError('hargaMin tidak boleh lebih besar dari hargaMax');
  }

  const conditions: Prisma.Sql[] = [Prisma.sql`p.status = ${'aktif'}::"ProductStatus"`];

  const brandIds = brandTokens
    .filter((token) => /^\d+$/.test(token))
    .map((token) => Number(token));
  const brandSlugs = brandTokens.filter((token) => !/^\d+$/.test(token));
  const brandClauses: Prisma.Sql[] = [];
  if (brandIds.length > 0) {
    brandClauses.push(Prisma.sql`p.brand_id IN (${Prisma.join(brandIds)})`);
  }
  if (brandSlugs.length > 0) {
    brandClauses.push(Prisma.sql`b.slug IN (${Prisma.join(brandSlugs)})`);
  }
  if (brandClauses.length > 0) {
    conditions.push(Prisma.sql`(${Prisma.join(brandClauses, ' OR ')})`);
  }

  const categoryIds = categoryTokens
    .filter((token) => /^\d+$/.test(token))
    .map((token) => Number(token));
  const categorySlugs = categoryTokens.filter((token) => !/^\d+$/.test(token));
  const categoryClauses: Prisma.Sql[] = [];
  if (categoryIds.length > 0) {
    categoryClauses.push(Prisma.sql`p.category_id IN (${Prisma.join(categoryIds)})`);
  }
  if (categorySlugs.length > 0) {
    categoryClauses.push(Prisma.sql`c.slug IN (${Prisma.join(categorySlugs)})`);
  }
  if (categoryClauses.length > 0) {
    conditions.push(Prisma.sql`(${Prisma.join(categoryClauses, ' OR ')})`);
  }

  if (aromas.length > 0) {
    conditions.push(Prisma.sql`p.aroma::text IN (${Prisma.join(aromas)})`);
  }
  if (genders.length > 0) {
    conditions.push(Prisma.sql`p.gender::text IN (${Prisma.join(genders)})`);
  }

  if (query.bestSeller != null) {
    conditions.push(Prisma.sql`p.is_best_seller = ${query.bestSeller}`);
  }
  if (query.newArrival != null) {
    conditions.push(Prisma.sql`p.is_new_arrival = ${query.newArrival}`);
  }

  if (query.q) {
    const like = `%${query.q}%`;
    conditions.push(
      Prisma.sql`(p.nama_produk ILIKE ${like} OR p.deskripsi ILIKE ${like})`
    );
  }

  if (query.hargaMin != null && query.hargaMax != null) {
    conditions.push(
      Prisma.sql`COALESCE(p.harga_diskon, p.harga) BETWEEN ${query.hargaMin} AND ${query.hargaMax}`
    );
  } else if (query.hargaMin != null) {
    conditions.push(
      Prisma.sql`COALESCE(p.harga_diskon, p.harga) >= ${query.hargaMin}`
    );
  } else if (query.hargaMax != null) {
    conditions.push(
      Prisma.sql`COALESCE(p.harga_diskon, p.harga) <= ${query.hargaMax}`
    );
  }

  return { conditions };
}

function buildOrderSql(sort: CatalogQuery['sort']): Prisma.Sql {
  switch (sort) {
    case 'termurah':
      return Prisma.sql`COALESCE(p.harga_diskon, p.harga) ASC, p.product_id ASC`;
    case 'termahal':
      return Prisma.sql`COALESCE(p.harga_diskon, p.harga) DESC, p.product_id ASC`;
    case 'nama':
      return Prisma.sql`p.nama_produk ASC, p.product_id ASC`;
    case 'terlaris':
      return Prisma.sql`p.total_terjual DESC, p.product_id DESC`;
    default:
      return Prisma.sql`p.created_at DESC, p.product_id DESC`;
  }
}

function serializeBrand(product: Product & { brand: { brandId: number; namaBrand: string; slug: string } }) {
  return {
    brandId: product.brand.brandId,
    namaBrand: product.brand.namaBrand,
    slug: product.brand.slug,
  };
}

function serializeCategory(product: Product & { category: { categoryId: number; namaKategori: string; slug: string } }) {
  return {
    categoryId: product.category.categoryId,
    namaKategori: product.category.namaKategori,
    slug: product.category.slug,
  };
}

function serializeProductSummary(product: Product & { brand: any; category: any }) {
  return {
    productId: product.productId,
    namaProduk: product.namaProduk,
    slug: product.slug,
    brandId: product.brandId,
    brand: serializeBrand(product),
    categoryId: product.categoryId,
    category: serializeCategory(product),
    harga: product.harga,
    hargaDiskon: product.hargaDiskon,
    hargaEfektif: effectivePrice(product),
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
    createdAt: product.createdAt,
  };
}

function serializeReview(review: Review & { user: { nama: string; avatar: string | null } | null }) {
  return {
    reviewId: review.reviewId,
    rating: review.rating,
    komentar: review.komentar,
    createdAt: review.createdAt,
    user: review.user
      ? { nama: review.user.nama, avatar: review.user.avatar }
      : null,
  };
}

function serializeProductDetail(
  product: Product & {
    brand: any;
    category: any;
    variants: ProductVariant[];
    gallery: ProductGallery[];
    notes: ProductNote[];
    reviews: Array<Review & { user: { nama: string; avatar: string | null } | null }>;
  }
) {
  return {
    ...serializeProductSummary(product),
    variants: product.variants
      .filter((variant) => variant.isActive)
      .sort((a, b) => a.ukuran.localeCompare(b.ukuran))
      .map((variant) => ({
        variantId: variant.variantId,
        ukuran: variant.ukuran,
        stok: variant.stok,
        sku: variant.sku,
        isActive: variant.isActive,
      })),
    gallery: [...product.gallery]
      .sort((a, b) => a.urutan - b.urutan)
      .map((item) => ({ galleryId: item.galleryId, gambar: item.gambar, urutan: item.urutan })),
    notes: [...product.notes]
      .sort((a, b) => a.urutan - b.urutan)
      .map((note) => ({
        noteId: note.noteId,
        note: note.note,
        tipeNote: note.tipeNote,
        urutan: note.urutan,
      })),
    reviews: product.reviews.map(serializeReview),
  };
}

router.get('/products', validateQuery(catalogQuerySchema), async (req, res, next) => {
  try {
    const query = validatedQuery<CatalogQuery>(res);
    const filter = buildCatalogFilter(query);
    const whereSql = Prisma.join(filter.conditions, ' AND ');
    const skip = (query.page - 1) * query.limit;

    const [countRows, idRows] = await Promise.all([
      prisma.$queryRaw<{ count: number }[]>(Prisma.sql`
        SELECT COUNT(*)::int AS count
        FROM products p
        JOIN brands b ON b.brand_id = p.brand_id
        JOIN categories c ON c.category_id = p.category_id
        WHERE ${whereSql}
      `),
      prisma.$queryRaw<{ product_id: number }[]>(Prisma.sql`
        SELECT p.product_id
        FROM products p
        JOIN brands b ON b.brand_id = p.brand_id
        JOIN categories c ON c.category_id = p.category_id
        WHERE ${whereSql}
        ORDER BY ${buildOrderSql(query.sort)}
        LIMIT ${query.limit} OFFSET ${skip}
      `),
    ]);

    const total = countRows[0]?.count ?? 0;
    const ids = idRows.map((row) => row.product_id);
    const products = ids.length
      ? await prisma.product.findMany({
          where: { productId: { in: ids } },
          include: { brand: true, category: true },
        })
      : [];

    const productMap = new Map(products.map((product) => [product.productId, product]));
    const orderedProducts = ids
      .map((id) => productMap.get(id))
      .filter((product): product is NonNullable<typeof product> => Boolean(product));

    res.json({
      products: orderedProducts.map(serializeProductSummary),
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

router.get('/products/:id/reviews', validateQuery(reviewQuerySchema), async (req, res, next) => {
  try {
    const productId = parsePositiveInt(String(req.params.id));
    const query = validatedQuery<ReviewQuery>(res);

    const product = await prisma.product.findUnique({ where: { productId } });
    if (!product) throw new NotFoundError('Produk tidak ditemukan');

    const where = { productId, isApproved: true };
    const skip = (query.page - 1) * query.limit;
    const [total, reviews] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        include: { user: { select: { nama: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    res.json({
      reviews: reviews.map(serializeReview),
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

router.get('/products/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug).trim();
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        brand: true,
        category: true,
        variants: true,
        gallery: true,
        notes: true,
        reviews: {
          where: { isApproved: true },
          include: { user: { select: { nama: true, avatar: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!product || product.status !== 'aktif') {
      throw new NotFoundError('Produk tidak ditemukan');
    }

    res.json({ product: serializeProductDetail(product) });
  } catch (error) {
    next(error);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ urutan: 'asc' }, { namaKategori: 'asc' }],
    });
    res.json({ categories });
  } catch (error) {
    next(error);
  }
});

router.get('/brands', async (_req, res, next) => {
  try {
    const brands = await prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { namaBrand: 'asc' },
    });
    res.json({ brands });
  } catch (error) {
    next(error);
  }
});

export default router;

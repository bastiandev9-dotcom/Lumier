import { Router } from 'express';
import { z } from 'zod';
import { Wishlist } from '@lumier/database';
import { prisma } from '../lib/prisma.js';
import { NotFoundError, ValidationError } from '../lib/errors.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const toggleSchema = z.object({
  productId: z.number().int().positive(),
});

function serializeWishlist(
  item: Wishlist & {
    product: {
      productId: number;
      slug: string;
      namaProduk: string;
      gambarUtama: string;
      harga: number;
      hargaDiskon: number | null;
      stok: number;
      status: string;
      brand: { brandId: number; namaBrand: string } | null;
    };
  }
) {
  return {
    wishlistId: item.wishlistId,
    createdAt: item.createdAt,
    product: {
      productId: item.product.productId,
      slug: item.product.slug,
      namaProduk: item.product.namaProduk,
      gambarUtama: item.product.gambarUtama,
      harga: item.product.harga,
      hargaDiskon: item.product.hargaDiskon,
      stok: item.product.stok,
      status: item.product.status,
      brand: item.product.brand,
    },
  };
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const wishlist = await prisma.wishlist.findMany({
      where: { userId: user.id },
      include: { product: { include: { brand: true } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ wishlist: wishlist.map(serializeWishlist) });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, validateBody(toggleSchema), async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const { productId } = req.body as { productId: number };

    const product = await prisma.product.findUnique({ where: { productId } });
    if (!product || product.status !== 'aktif') {
      throw new NotFoundError('Produk tidak ditemukan atau tidak aktif');
    }

    const existing = await prisma.wishlist.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });

    if (existing) {
      await prisma.wishlist.delete({ where: { wishlistId: existing.wishlistId } });
      res.json({ wishlisted: false });
      return;
    }

    await prisma.wishlist.create({
      data: { userId: user.id, productId },
    });
    res.json({ wishlisted: true });
  } catch (error) {
    next(error);
  }
});

router.delete('/:productId', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const productId = Number(req.params.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    await prisma.wishlist.deleteMany({
      where: { userId: user.id, productId },
    });

    res.json({ wishlisted: false });
  } catch (error) {
    next(error);
  }
});

export default router;

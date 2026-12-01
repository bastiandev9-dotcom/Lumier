import { Router } from 'express';
import { z } from 'zod';
import { ProductVariant } from '@lumier/database';
import { prisma, runSerializable } from '../lib/prisma.js';
import {
  CartItem,
  CartOwner,
  CartSummary,
  assertCartStock,
  cartOwnerWhere,
  consolidateCartGroup,
  fetchActiveProduct,
  loadCart,
  mergeGuestCart,
  priceForProduct,
  resolveCartOwner,
} from '../lib/cart.js';
import { validatePromo } from '../lib/promo.js';
import { NotFoundError, ValidationError } from '../lib/errors.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const addItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().nullable().optional(),
  qty: z.number().int().min(1).max(999).default(1),
  catatan: z.string().trim().max(255).nullish(),
});

const updateQtySchema = z.object({
  qty: z.number().int().min(1).max(999),
});

const promoSchema = z.object({
  kode: z.string().trim().min(1).max(20),
});

function ownerFromRequest(req: any): CartOwner {
  const user = req.authUser as { id: number } | null | undefined;
  const guestToken = req.guestToken as string | undefined;
  return resolveCartOwner(user?.id, guestToken);
}

function serializeProduct(item: CartItem) {
  return {
    productId: item.product.productId,
    slug: item.product.slug,
    namaProduk: item.product.namaProduk,
    gambarUtama: item.product.gambarUtama,
    harga: item.product.harga,
    hargaDiskon: item.product.hargaDiskon,
    stok: item.product.stok,
    status: item.product.status,
    brand: item.product.brand
      ? { brandId: item.product.brand.brandId, namaBrand: item.product.brand.namaBrand }
      : null,
  };
}

function serializeVariant(variant: ProductVariant | null) {
  if (!variant) return null;
  return {
    variantId: variant.variantId,
    ukuran: variant.ukuran,
    stok: variant.stok,
    sku: variant.sku,
    isActive: variant.isActive,
  };
}

function serializeCart(cart: CartSummary) {
  return {
    items: cart.items.map((item) => ({
      id: item.cartId,
      cartIds: item.cartIds,
      productId: item.productId,
      variantId: item.variantId,
      qty: item.qty,
      hargaSatuan: item.hargaSatuan,
      catatan: item.catatan,
      subtotal: item.qty * item.hargaSatuan,
      product: serializeProduct(item),
      variant: serializeVariant(item.variant),
    })),
    totalItems: cart.totalItems,
    subtotal: cart.subtotal,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const owner = ownerFromRequest(req);
    const cart = await loadCart(owner);
    res.json(serializeCart(cart));
  } catch (error) {
    next(error);
  }
});

router.post('/items', validateBody(addItemSchema), async (req, res, next) => {
  try {
    const owner = ownerFromRequest(req);
    const { productId, variantId } = req.body as {
      productId: number;
      variantId?: number | null;
      qty: number;
      catatan?: string | null;
    };
    const qty = req.body.qty;
    const catatanProvided = 'catatan' in req.body;
    const catatan = req.body.catatan ?? null;

    let created = false;

    await runSerializable(async (tx) => {
      const product = await fetchActiveProduct(tx, productId);

      let variant: ProductVariant | null = null;
      if (variantId != null) {
        variant =
          product.variants.find(
            (item) => item.variantId === variantId && item.isActive
          ) ?? null;
        if (!variant) {
          throw new ValidationError('Varian tidak valid atau tidak aktif');
        }
      }

      const existingRows = await tx.cart.findMany({
        where: {
          ...cartOwnerWhere(owner),
          productId,
          variantId: variantId ?? null,
        },
        orderBy: { createdAt: 'asc' },
      });

      const currentQty = existingRows.reduce((total, row) => total + row.qty, 0);
      const nextQty = currentQty + qty;
      assertCartStock(product, variant, nextQty);

      if (existingRows.length === 0) {
        created = true;
        await tx.cart.create({
          data: {
            ...('userId' in owner
              ? { userId: owner.userId }
              : { guestToken: owner.guestToken }),
            productId,
            variantId: variantId ?? null,
            qty,
            hargaSatuan: priceForProduct(product),
            catatan,
          },
        });
      } else {
        const keep = existingRows[0];
        await tx.cart.update({
          where: { cartId: keep.cartId },
          data: {
            qty: nextQty,
            ...(catatanProvided ? { catatan } : {}),
          },
        });
        if (existingRows.length > 1) {
          await tx.cart.deleteMany({
            where: {
              cartId: { in: existingRows.slice(1).map((row) => row.cartId) },
            },
          });
        }
      }
    });

    const cart = await loadCart(owner);
    res.status(created ? 201 : 200).json(serializeCart(cart));
  } catch (error) {
    next(error);
  }
});

router.patch('/items/:id', validateBody(updateQtySchema), async (req, res, next) => {
  try {
    const owner = ownerFromRequest(req);
    const cartId = Number(req.params.id);
    if (!Number.isInteger(cartId) || cartId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    const qty = req.body.qty as number;

    const current = await prisma.cart.findFirst({
      where: { cartId, ...cartOwnerWhere(owner) },
    });
    if (!current) throw new NotFoundError('Item keranjang tidak ditemukan');

    await runSerializable(async (tx) => {
      const product = await fetchActiveProduct(tx, current.productId);
      let variant: ProductVariant | null = null;
      if (current.variantId != null) {
        variant =
          product.variants.find(
            (item) => item.variantId === current.variantId && item.isActive
          ) ?? null;
        if (!variant) {
          throw new ValidationError('Varian tidak valid atau tidak aktif');
        }
      }

      assertCartStock(product, variant, qty);

      const item = await consolidateCartGroup(
        tx,
        owner,
        current.productId,
        current.variantId
      );
      await tx.cart.update({
        where: { cartId: item.cartId },
        data: { qty },
      });
    });

    const cart = await loadCart(owner);
    res.json(serializeCart(cart));
  } catch (error) {
    next(error);
  }
});

router.delete('/items/:id', async (req, res, next) => {
  try {
    const owner = ownerFromRequest(req);
    const cartId = Number(req.params.id);
    if (!Number.isInteger(cartId) || cartId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const current = await prisma.cart.findFirst({
      where: { cartId, ...cartOwnerWhere(owner) },
    });
    if (!current) throw new NotFoundError('Item keranjang tidak ditemukan');

    await prisma.cart.deleteMany({
      where: {
        ...cartOwnerWhere(owner),
        productId: current.productId,
        variantId: current.variantId,
      },
    });

    const cart = await loadCart(owner);
    res.json(serializeCart(cart));
  } catch (error) {
    next(error);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const owner = ownerFromRequest(req);
    await prisma.cart.deleteMany({ where: cartOwnerWhere(owner) });
    const cart = await loadCart(owner);
    res.json(serializeCart(cart));
  } catch (error) {
    next(error);
  }
});

router.post('/merge', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const guestToken = (req as any).guestToken as string | undefined;

    if (guestToken) {
      await mergeGuestCart(user.id, guestToken);
    }

    const cart = await loadCart({ userId: user.id });
    res.json(serializeCart(cart));
  } catch (error) {
    next(error);
  }
});

router.post('/promo', validateBody(promoSchema), async (req, res, next) => {
  try {
    const owner = ownerFromRequest(req);
    const cart = await loadCart(owner);
    if (cart.items.length === 0) {
      throw new ValidationError('Keranjang belanja kosong');
    }

    const { promo, diskon } = await validatePromo(req.body.kode, cart.subtotal);
    res.json({
      promo: {
        promoId: promo.promoId,
        kode: promo.kode,
        tipe: promo.tipe,
        nilai: promo.nilai,
        minPembelian: promo.minPembelian,
        maxDiskon: promo.maxDiskon,
        maxPenggunaan: promo.maxPenggunaan,
        terpakai: promo.terpakai,
        berlakuDari: promo.berlakuDari,
        berlakuSampai: promo.berlakuSampai,
        isActive: promo.isActive,
      },
      subtotal: cart.subtotal,
      diskon,
      total: cart.subtotal - diskon,
    });
  } catch (error) {
    next(error);
  }
});

export default router;

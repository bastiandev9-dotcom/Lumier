import { Prisma, Product, ProductVariant } from '@lumier/database';
import { prisma, runSerializable } from './prisma.js';
import { effectivePrice } from './format.js';
import { AppError, NotFoundError, ValidationError } from './errors.js';

type CartDb = Pick<Prisma.TransactionClient, 'cart'>;

export type CartOwner = { userId: number } | { guestToken: string };

export type CartRow = Prisma.CartGetPayload<{
  include: { product: { include: { brand: true } }; variant: true };
}>;

export type CartItem = {
  cartId: number;
  cartIds: number[];
  productId: number;
  variantId: number | null;
  qty: number;
  hargaSatuan: number;
  catatan: string | null;
  product: CartRow['product'];
  variant: CartRow['variant'];
};

export type CartSummary = {
  rows: CartRow[];
  items: CartItem[];
  totalItems: number;
  subtotal: number;
};

export function resolveCartOwner(
  userId: number | undefined,
  guestToken: string | undefined
): CartOwner {
  if (userId) return { userId };
  if (!guestToken) {
    throw new ValidationError('Guest token tidak tersedia');
  }
  return { guestToken };
}

export function cartOwnerWhere(owner: CartOwner): Prisma.CartWhereInput {
  return 'userId' in owner ? { userId: owner.userId } : { guestToken: owner.guestToken };
}

function cartOwnerData(owner: CartOwner): {
  userId?: number;
  guestToken?: string;
} {
  return 'userId' in owner ? { userId: owner.userId } : { guestToken: owner.guestToken };
}

function groupKey(productId: number, variantId: number | null): string {
  return `${productId}:${variantId ?? 0}`;
}

export function buildCartItem(rows: CartRow[]): CartItem {
  const sorted = [...rows].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );
  const first = sorted[0];
  if (!first) throw new ValidationError('Keranjang kosong');

  return {
    cartId: first.cartId,
    cartIds: sorted.map((row) => row.cartId),
    productId: first.productId,
    variantId: first.variantId,
    qty: sorted.reduce((total, row) => total + row.qty, 0),
    hargaSatuan: first.hargaSatuan,
    catatan: first.catatan,
    product: first.product,
    variant: first.variant,
  };
}

export async function loadCart(owner: CartOwner, db: CartDb = prisma): Promise<CartSummary> {
  const rows = await db.cart.findMany({
    where: cartOwnerWhere(owner),
    orderBy: { createdAt: 'asc' },
    include: { product: { include: { brand: true } }, variant: true },
  });

  const groups = new Map<string, CartRow[]>();
  for (const row of rows) {
    const key = groupKey(row.productId, row.variantId);
    const existing = groups.get(key);
    if (existing) existing.push(row);
    else groups.set(key, [row]);
  }

  const items = [...groups.values()].map(buildCartItem);
  const totalItems = items.reduce((total, item) => total + item.qty, 0);
  const subtotal = items.reduce((total, item) => total + item.qty * item.hargaSatuan, 0);

  return { rows, items, totalItems, subtotal };
}

export async function lockCartKey(
  tx: Prisma.TransactionClient,
  key: string
): Promise<void> {
  await tx.$executeRaw(
    Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`
  );
}

export function cartLockKey(
  owner: CartOwner,
  productId: number,
  variantId: number | null
): string {
  const ownerPart = 'userId' in owner ? `u:${owner.userId}` : `g:${owner.guestToken}`;
  return `${ownerPart}:p:${productId}:v:${variantId ?? 0}`;
}

export async function consolidateCartGroup(
  tx: Prisma.TransactionClient,
  owner: CartOwner,
  productId: number,
  variantId: number | null
): Promise<CartItem> {
  await lockCartKey(tx, cartLockKey(owner, productId, variantId));

  const rows = await tx.cart.findMany({
    where: {
      ...cartOwnerWhere(owner),
      productId,
      variantId: variantId ?? null,
    },
    orderBy: { createdAt: 'asc' },
    include: { product: { include: { brand: true } }, variant: true },
  });
  if (rows.length === 0) {
    throw new NotFoundError('Item keranjang tidak ditemukan');
  }

  const keep = rows[0];
  const totalQty = rows.reduce((total, row) => total + row.qty, 0);

  if (rows.length > 1) {
    await tx.cart.deleteMany({
      where: { cartId: { in: rows.slice(1).map((row) => row.cartId) } },
    });
  }

  const updated = await tx.cart.update({
    where: { cartId: keep.cartId },
    data: { qty: totalQty },
    include: { product: { include: { brand: true } }, variant: true },
  });

  return buildCartItem([updated]);
}

export async function fetchActiveProduct(
  tx: Prisma.TransactionClient,
  productId: number
): Promise<Product & { variants: ProductVariant[] }> {
  const product = await tx.product.findUnique({
    where: { productId },
    include: { variants: true },
  });
  if (!product || product.status !== 'aktif') {
    throw new AppError(404, 'Produk tidak ditemukan atau tidak aktif');
  }
  return product;
}

export function assertCartStock(
  product: Product,
  variant: ProductVariant | null,
  qty: number
): void {
  if (variant && !variant.isActive) {
    throw new ValidationError('Varian produk tidak aktif');
  }
  if (variant && qty > variant.stok) {
    throw new AppError(409, `Stok varian ${variant.ukuran} tidak mencukupi`);
  }
  if (qty > product.stok) {
    throw new AppError(409, `Stok ${product.namaProduk} tidak mencukupi`);
  }
}

export function priceForProduct(product: Product): number {
  return effectivePrice(product);
}

export async function mergeGuestCart(
  userId: number,
  guestToken: string
): Promise<void> {
  await runSerializable(async (tx) => {
    await lockCartKey(tx, `merge:u:${userId}`);

    const guestRows = await tx.cart.findMany({
      where: { guestToken },
      orderBy: { createdAt: 'asc' },
      include: { product: { include: { brand: true } }, variant: true },
    });

    for (const guestRow of guestRows) {
      await lockCartKey(
        tx,
        cartLockKey({ userId }, guestRow.productId, guestRow.variantId)
      );

      const userRows = await tx.cart.findMany({
        where: {
          userId,
          productId: guestRow.productId,
          variantId: guestRow.variantId,
        },
        orderBy: { createdAt: 'asc' },
        include: { product: { include: { brand: true } }, variant: true },
      });

      if (userRows.length > 0) {
        const keep = userRows[0];
        const totalQty =
          userRows.reduce((total, row) => total + row.qty, 0) + guestRow.qty;
        await tx.cart.update({
          where: { cartId: keep.cartId },
          data: { qty: totalQty },
        });
        const idsToDelete = [
          ...userRows.slice(1).map((row) => row.cartId),
          guestRow.cartId,
        ];
        await tx.cart.deleteMany({ where: { cartId: { in: idsToDelete } } });
      } else {
        await tx.cart.update({
          where: { cartId: guestRow.cartId },
          data: { userId, guestToken: null },
        });
      }
    }
  });
}

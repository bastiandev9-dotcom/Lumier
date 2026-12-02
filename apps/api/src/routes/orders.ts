import { Router } from 'express';
import { z } from 'zod';
import { Order, OrderItem, OrderStatusLog, Payment, Prisma, Review, User } from '@lumier/database';
import { prisma } from '../lib/prisma.js';
import { AppError, NotFoundError, ValidationError } from '../lib/errors.js';
import { validateBody, validateQuery, validatedQuery } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { updateOrderStatus } from '../lib/order-status.js';

const router = Router();

const orderListQuerySchema = z.object({
  status: z.enum(['pending', 'diproses', 'dikirim', 'selesai', 'batal', 'refund']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const reviewSchema = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  komentar: z.string().trim().max(1000).nullish(),
});

type OrderListQuery = z.infer<typeof orderListQuerySchema>;

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: { items: true; payments: true; statusLogs: true };
}>;

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

function parsePositiveInt(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new ValidationError('Parameter ID tidak valid');
  }
  return parsed;
}

function serializeItem(item: OrderItem) {
  return {
    itemId: item.itemId,
    productId: item.productId,
    variantId: item.variantId,
    namaProduk: item.namaProduk,
    brand: item.brand,
    gambar: item.gambar,
    ukuran: item.ukuran,
    hargaSatuan: item.hargaSatuan,
    qty: item.qty,
    subtotal: item.subtotal,
  };
}

function serializePayment(payment: Payment) {
  return {
    paymentId: payment.paymentId,
    metode: payment.metode,
    jumlah: payment.jumlah,
    externalId: payment.externalId,
    externalStatus: payment.externalStatus,
    buktiTransfer: payment.buktiTransfer,
    namaPengirim: payment.namaPengirim,
    bankPengirim: payment.bankPengirim,
    status: payment.status,
    createdAt: payment.createdAt,
    verifiedAt: payment.verifiedAt,
    verifiedBy: payment.verifiedBy,
  };
}

function serializeStatusLog(log: OrderStatusLog) {
  return {
    logId: log.logId,
    statusLama: log.statusLama,
    statusBaru: log.statusBaru,
    keterangan: log.keterangan,
    changedBy: log.changedBy,
    createdAt: log.createdAt,
  };
}

function serializeOrderSummary(order: OrderWithItems) {
  return {
    orderId: order.orderId,
    orderCode: order.orderCode,
    kurir: order.kurir,
    kurirNama: order.kurirNama,
    ongkir: order.ongkir,
    subtotal: order.subtotal,
    diskon: order.diskon,
    total: order.total,
    status: order.status,
    statusBayar: order.statusBayar,
    createdAt: order.createdAt,
    itemCount: order.items.length,
    items: order.items.map(serializeItem),
  };
}

function serializeOrderDetail(order: OrderWithRelations) {
  return {
    orderId: order.orderId,
    orderCode: order.orderCode,
    alamatSnapshot: order.alamatSnapshot,
    kurir: order.kurir,
    kurirNama: order.kurirNama,
    ongkir: order.ongkir,
    resi: order.resi,
    metodeBayar: order.metodeBayar,
    codFee: order.codFee,
    subtotal: order.subtotal,
    diskon: order.diskon,
    total: order.total,
    status: order.status,
    statusBayar: order.statusBayar,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    paidAt: order.paidAt,
    shippedAt: order.shippedAt,
    deliveredAt: order.deliveredAt,
    cancelledAt: order.cancelledAt,
    items: order.items.map(serializeItem),
    payments: order.payments.map(serializePayment),
    statusLogs: [...order.statusLogs]
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map(serializeStatusLog),
  };
}

function serializeReview(review: Review, user: Pick<User, 'nama' | 'avatar'> | null) {
  return {
    reviewId: review.reviewId,
    productId: review.productId,
    orderId: review.orderId,
    rating: review.rating,
    komentar: review.komentar,
    isApproved: review.isApproved,
    createdAt: review.createdAt,
    user: user ? { nama: user.nama, avatar: user.avatar } : null,
  };
}

router.get('/', requireAuth, validateQuery(orderListQuerySchema), async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const query = validatedQuery<OrderListQuery>(res);
    const where = {
      userId: user.id,
      ...(query.status ? { status: query.status } : {}),
    };
    const skip = (query.page - 1) * query.limit;

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    res.json({
      orders: orders.map(serializeOrderSummary),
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

router.get('/track/:code', async (req, res, next) => {
  try {
    const code = String(req.params.code ?? '').trim().toUpperCase();
    if (!code) throw new NotFoundError('Pesanan tidak ditemukan');

    const order = await prisma.order.findUnique({
      where: { orderCode: code },
      include: { items: true, statusLogs: { orderBy: { createdAt: 'asc' } } },
    });
    if (!order) throw new NotFoundError('Pesanan tidak ditemukan');

    res.json({
      tracking: {
        orderCode: order.orderCode,
        status: order.status,
        resi: order.resi,
        kurir: order.kurir,
        kurirNama: order.kurirNama,
        metodeBayar: order.metodeBayar,
        ongkir: order.ongkir,
        subtotal: order.subtotal,
        diskon: order.diskon,
        total: order.total,
        createdAt: order.createdAt,
        items: order.items.map(serializeItem),
        timeline: order.statusLogs.map((log) => ({
          statusLama: log.statusLama,
          statusBaru: log.statusBaru,
          keterangan: log.keterangan,
          createdAt: log.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number; role?: string };
    const orderId = parsePositiveInt(String(req.params.id));

    const order = await prisma.order.findUnique({
      where: { orderId },
      include: { items: true, payments: true, statusLogs: true },
    });

    if (!order || (order.userId !== user.id && user.role !== 'admin')) {
      throw new NotFoundError('Order tidak ditemukan');
    }

    res.json({ order: serializeOrderDetail(order) });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/payment', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const orderId = parsePositiveInt(String(req.params.id));

    const order = await prisma.order.findUnique({ where: { orderId } });
    if (!order || order.userId !== user.id) {
      throw new NotFoundError('Order tidak ditemukan');
    }
    if (order.status !== 'pending') {
      throw new ValidationError('Pesanan tidak menunggu pembayaran');
    }

    await updateOrderStatus(
      orderId,
      {
        status: 'diproses',
        resi: null,
        keterangan: 'Pembayaran dimulai oleh customer',
      },
      user.id
    );

    const updated = await prisma.order.update({
      where: { orderId },
      data: { statusBayar: 'pending' },
      include: { items: true, payments: true, statusLogs: true },
    });

    res.json({ order: serializeOrderDetail(updated) });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/reviews', requireAuth, validateBody(reviewSchema), async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const orderId = parsePositiveInt(String(req.params.id));
    const body = req.body as z.infer<typeof reviewSchema>;

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { orderId },
        include: { items: true },
      });
      if (!order || order.userId !== user.id) {
        throw new NotFoundError('Order tidak ditemukan');
      }
      if (order.status !== 'selesai') {
        throw new ValidationError('Order belum selesai dan belum bisa direview');
      }

      const item = order.items.find((row) => row.productId === body.productId);
      if (!item) {
        throw new ValidationError('Produk tidak ada dalam pesanan ini');
      }

      const existing = await tx.review.findFirst({
        where: { userId: user.id, productId: body.productId, orderId },
      });
      if (existing) {
        throw new AppError(409, 'Produk ini sudah direview pada pesanan ini');
      }

      const review = await tx.review.create({
        data: {
          userId: user.id,
          productId: body.productId,
          orderId,
          rating: body.rating,
          komentar: body.komentar ?? null,
          isApproved: true,
        },
        include: { user: { select: { nama: true, avatar: true } } },
      });

      const aggregate = await tx.review.aggregate({
        where: { productId: body.productId, isApproved: true },
        _avg: { rating: true },
        _count: { _all: true },
      });

      const ratingAvg = Number((aggregate._avg.rating ?? 0).toFixed(1));
      const totalReview = aggregate._count._all;
      await tx.product.update({
        where: { productId: body.productId },
        data: { ratingAvg, totalReview },
      });

      return { review, ratingAvg, totalReview };
    });

    res.status(201).json({
      review: serializeReview(result.review, result.review.user),
      product: {
        productId: body.productId,
        ratingAvg: result.ratingAvg,
        totalReview: result.totalReview,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;

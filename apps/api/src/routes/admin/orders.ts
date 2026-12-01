import { Router } from 'express';
import { z } from 'zod';
import { OrderStatus, Payment, OrderItem, OrderStatusLog, Prisma, User } from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import { NotFoundError, ValidationError, ForbiddenError } from '../../lib/errors.js';
import { updateOrderStatus } from '../../lib/order-status.js';
import { validateBody, validateQuery, validatedQuery } from '../../middleware/validate.js';

const router = Router();

const listQuerySchema = z.object({
  status: z.enum(['pending', 'diproses', 'dikirim', 'selesai', 'batal', 'refund']).optional(),
  q: z.string().trim().max(150).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const statusSchema = z.object({
  status: z.enum(['pending', 'diproses', 'dikirim', 'selesai', 'batal', 'refund']),
  resi: z.string().trim().max(50).nullish(),
  keterangan: z.string().trim().max(255).nullish(),
});

type AdminOrder = Prisma.OrderGetPayload<{
  include: {
    user: { select: { userId: true; nama: true; email: true; telepon: true } };
    items: true;
    payments: true;
    statusLogs: { include: { user: { select: { nama: true } } } };
  };
}>;

type AdminStatusLog = OrderStatusLog & { user: Pick<User, 'nama'> | null };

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

function serializeStatusLog(log: AdminStatusLog) {
  return {
    logId: log.logId,
    statusLama: log.statusLama,
    statusBaru: log.statusBaru,
    keterangan: log.keterangan,
    changedBy: log.changedBy,
    changedByName: log.user?.nama ?? null,
    createdAt: log.createdAt,
  };
}

function serializeAdminOrder(order: AdminOrder) {
  return {
    orderId: order.orderId,
    orderCode: order.orderCode,
    userId: order.userId,
    customer: {
      userId: order.user.userId,
      nama: order.user.nama,
      email: order.user.email,
      telepon: order.user.telepon,
    },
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
    stockRestoredAt: order.stockRestoredAt,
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

function parsePositiveInt(value: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new ValidationError('Parameter ID tidak valid');
  }
  return parsed;
}

router.get('/', validateQuery(listQuerySchema), async (req, res, next) => {
  try {
    const query = validatedQuery<z.infer<typeof listQuerySchema>>(res);
    const where: Prisma.OrderWhereInput = {
      ...(query.status ? { status: query.status as OrderStatus } : {}),
      ...(query.q
        ? {
            OR: [
              { orderCode: { contains: query.q, mode: 'insensitive' } },
              {
                user: {
                  OR: [
                    { nama: { contains: query.q, mode: 'insensitive' } },
                    { email: { contains: query.q, mode: 'insensitive' } },
                  ],
                },
              },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          user: { select: { userId: true, nama: true, email: true, telepon: true } },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    res.json({
      orders: orders.map((order) => ({
        orderId: order.orderId,
        orderCode: order.orderCode,
        customer: {
          userId: order.user.userId,
          nama: order.user.nama,
          email: order.user.email,
          telepon: order.user.telepon,
        },
        total: order.total,
        status: order.status,
        statusBayar: order.statusBayar,
        resi: order.resi,
        kurir: order.kurir,
        createdAt: order.createdAt,
        itemCount: order._count.items,
      })),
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
    const orderId = parsePositiveInt(String(req.params.id));
    const order = await prisma.order.findUnique({
      where: { orderId },
      include: {
        user: { select: { userId: true, nama: true, email: true, telepon: true } },
        items: true,
        payments: true,
        statusLogs: {
          include: { user: { select: { nama: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!order) throw new NotFoundError('Order tidak ditemukan');
    res.json({ order: serializeAdminOrder(order) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', validateBody(statusSchema), async (req, res, next) => {
  try {
    const admin = (req as any).authUser as { id: number };
    const orderId = parsePositiveInt(String(req.params.id));
    const body = req.body as z.infer<typeof statusSchema>;

    await updateOrderStatus(
      orderId,
      {
        status: body.status,
        resi: body.resi ?? null,
        keterangan: body.keterangan ?? null,
      },
      admin.id
    );

    const order = await prisma.order.findUnique({
      where: { orderId },
      include: {
        user: { select: { userId: true, nama: true, email: true, telepon: true } },
        items: true,
        payments: true,
        statusLogs: {
          include: { user: { select: { nama: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!order) throw new NotFoundError('Order tidak ditemukan');

    res.json({ order: serializeAdminOrder(order) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const orderId = parsePositiveInt(String(req.params.id));
    const order = await prisma.order.findUnique({ where: { orderId } });
    if (!order) throw new NotFoundError('Order tidak ditemukan');
    if (order.status !== 'batal' && order.status !== 'refund') {
      throw new ForbiddenError('Hanya order batal/refund yang boleh dihapus');
    }

    await prisma.order.delete({ where: { orderId } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;

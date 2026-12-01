import { Router } from 'express';
import { z } from 'zod';
import { Payment, PaymentVerificationStatus, Prisma } from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import { NotFoundError, ValidationError, AppError } from '../../lib/errors.js';
import { validateBody, validateQuery, validatedQuery } from '../../middleware/validate.js';

const router = Router();

const listQuerySchema = z.object({
  status: z.enum(['pending', 'success', 'failed', 'expired', 'refunded']).optional(),
  metode: z.string().trim().max(50).optional(),
  q: z.string().trim().max(150).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const verifySchema = z.object({
  status: z.enum(['success', 'failed']),
  buktiTransfer: z.string().trim().max(255).nullish(),
  namaPengirim: z.string().trim().max(100).nullish(),
  bankPengirim: z.string().trim().max(50).nullish(),
});

function serializePayment(payment: Payment & { order: any }) {
  return {
    paymentId: payment.paymentId,
    orderId: payment.orderId,
    orderCode: payment.order?.orderCode ?? null,
    customer: payment.order?.user
      ? { userId: payment.order.user.userId, nama: payment.order.user.nama }
      : null,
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

router.get('/', validateQuery(listQuerySchema), async (req, res, next) => {
  try {
    const query = validatedQuery<z.infer<typeof listQuerySchema>>(res);
    const where: Prisma.PaymentWhereInput = {
      ...(query.status ? { status: query.status as PaymentVerificationStatus } : {}),
      ...(query.metode ? { metode: query.metode } : {}),
      ...(query.q
        ? {
            OR: [
              { order: { is: { orderCode: { contains: query.q, mode: 'insensitive' } } } },
              {
                order: {
                  is: {
                    user: {
                      OR: [
                        { nama: { contains: query.q, mode: 'insensitive' } },
                        { email: { contains: query.q, mode: 'insensitive' } },
                      ],
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.limit;

    const [total, payments] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        include: {
          order: {
            include: {
              user: { select: { userId: true, nama: true, email: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    res.json({
      payments: payments.map(serializePayment),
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

router.patch('/:id/verify', validateBody(verifySchema), async (req, res, next) => {
  try {
    const admin = (req as any).authUser as { id: number };
    const paymentId = Number(req.params.id);
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }
    const body = req.body as z.infer<typeof verifySchema>;

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { paymentId },
        include: { order: true },
      });
      if (!payment) throw new NotFoundError('Pembayaran tidak ditemukan');
      if (payment.status === 'success') {
        throw new AppError(409, 'Pembayaran ini sudah lunas');
      }
      if (payment.status === 'refunded') {
        throw new AppError(409, 'Pembayaran ini sudah direfund');
      }

      const now = new Date();
      const updatedPayment = await tx.payment.update({
        where: { paymentId },
        data: {
          status: body.status,
          verifiedAt: now,
          verifiedBy: admin.id,
          ...(body.buktiTransfer !== undefined ? { buktiTransfer: body.buktiTransfer } : {}),
          ...(body.namaPengirim !== undefined ? { namaPengirim: body.namaPengirim } : {}),
          ...(body.bankPengirim !== undefined ? { bankPengirim: body.bankPengirim } : {}),
        },
        include: { order: { include: { user: { select: { userId: true, nama: true } } } } },
      });

      const updatedOrder = await tx.order.update({
        where: { orderId: payment.orderId },
        data: {
          statusBayar: body.status === 'success' ? 'lunas' : 'gagal',
          ...(body.status === 'success' && payment.order.paidAt == null
            ? { paidAt: now }
            : {}),
        },
      });

      return { payment: updatedPayment, order: updatedOrder };
    });

    res.json({
      payment: serializePayment(result.payment),
      order: {
        orderId: result.order.orderId,
        statusBayar: result.order.statusBayar,
        paidAt: result.order.paidAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;

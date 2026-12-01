import { OrderStatus, Prisma } from '@lumier/database';
import { prisma, runSerializable } from './prisma.js';
import { AppError, NotFoundError, ValidationError } from './errors.js';
import { generateResi } from './format.js';

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['diproses', 'batal'],
  diproses: ['dikirim', 'batal'],
  dikirim: ['selesai', 'batal'],
  selesai: ['refund'],
  batal: [],
  refund: [],
};

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return ORDER_TRANSITIONS[status].length === 0;
}

export type OrderStatusPayload = {
  status: OrderStatus;
  resi?: string | null;
  keterangan?: string | null;
};

export async function updateOrderStatus(
  orderId: number,
  payload: OrderStatusPayload,
  adminId: number
) {
  if (!(payload.status in ORDER_TRANSITIONS)) {
    throw new ValidationError('Status order tidak valid');
  }

  return runSerializable(async (tx) => {
    await tx.$executeRaw(
      Prisma.sql`SELECT order_id FROM orders WHERE order_id = ${orderId} FOR UPDATE`
    );

    const order = await tx.order.findUnique({
      where: { orderId },
      include: { items: true },
    });
    if (!order) throw new NotFoundError('Order tidak ditemukan');

    const currentStatus = order.status;
    const nextStatus = payload.status;

    if (currentStatus === nextStatus) {
      throw new ValidationError('Status order tidak berubah');
    }
    if (!ORDER_TRANSITIONS[currentStatus].includes(nextStatus)) {
      throw new ValidationError(
        `Transisi ${currentStatus} ke ${nextStatus} tidak diperbolehkan`
      );
    }

    const now = new Date();
    const requestedResi = payload.resi?.trim();
    let resi = requestedResi || order.resi;

    if (nextStatus === 'dikirim' && !resi) {
      resi = generateResi(order.kurir);
    }

    const data: Prisma.OrderUpdateInput = {
      status: nextStatus,
      resi: resi ?? null,
    };

    if (nextStatus === 'dikirim') {
      data.shippedAt = order.shippedAt ?? now;
    }
    if (nextStatus === 'selesai') {
      data.deliveredAt = order.deliveredAt ?? now;
    }
    if (nextStatus === 'batal' || nextStatus === 'refund') {
      data.cancelledAt = order.cancelledAt ?? now;
    }

    if (
      (nextStatus === 'batal' || nextStatus === 'refund') &&
      order.stockRestoredAt == null
    ) {
      for (const item of order.items) {
        if (item.variantId != null) {
          await tx.$executeRaw(
            Prisma.sql`UPDATE product_variants SET stok = stok + ${item.qty} WHERE variant_id = ${item.variantId}`
          );
        }
        await tx.$executeRaw(
          Prisma.sql`UPDATE products
            SET stok = stok + ${item.qty},
                total_terjual = GREATEST(total_terjual - ${item.qty}, 0)
            WHERE product_id = ${item.productId}`
        );
      }
      data.stockRestoredAt = now;
    }

    const updated = await tx.order.update({
      where: { orderId },
      data,
      include: { items: true },
    });

    await tx.orderStatusLog.create({
      data: {
        orderId,
        statusLama: currentStatus,
        statusBaru: nextStatus,
        keterangan:
          payload.keterangan?.trim() || `Status diubah ke ${nextStatus}`,
        changedBy: adminId,
      },
    });

    return updated;
  });
}

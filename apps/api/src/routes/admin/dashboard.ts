import { Router } from 'express';
import { Prisma } from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import { effectivePrice } from '@lumier/shared';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const year = new Date().getUTCFullYear();

    const [revenueAggregate, totalOrders, activeProducts, totalCustomers, monthlyRows] =
      await Promise.all([
        prisma.order.aggregate({
          where: { status: 'selesai' },
          _sum: { total: true },
        }),
        prisma.order.count(),
        prisma.product.count({ where: { status: 'aktif' } }),
        prisma.user.count({ where: { role: 'customer' } }),
        prisma.$queryRaw<{ month: number; total: number }[]>(Prisma.sql`
          SELECT EXTRACT(MONTH FROM created_at)::int AS month,
                 COALESCE(SUM(total), 0)::float8 AS total
          FROM orders
          WHERE status = 'selesai'::"OrderStatus"
            AND EXTRACT(YEAR FROM created_at)::int = ${year}
          GROUP BY month
          ORDER BY month
        `),
      ]);

    const monthlySales = Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      const found = monthlyRows.find((row) => row.month === month);
      return {
        month,
        label: new Date(Date.UTC(2000, index, 1)).toLocaleString('id-ID', {
          month: 'short',
          timeZone: 'UTC',
        }),
        total: found?.total ?? 0,
      };
    });

    const bestSellers = await prisma.product.findMany({
      orderBy: [{ totalTerjual: 'desc' }, { productId: 'asc' }],
      take: 5,
      select: {
        productId: true,
        namaProduk: true,
        harga: true,
        hargaDiskon: true,
        totalTerjual: true,
      },
    });

    const recentOrders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { user: { select: { nama: true } } },
    });

    res.json({
      stats: {
        revenue: revenueAggregate._sum.total ?? 0,
        totalOrders,
        activeProducts,
        totalCustomers,
      },
      monthlySales,
      bestSellers: bestSellers.map((product) => ({
        productId: product.productId,
        namaProduk: product.namaProduk,
        totalTerjual: product.totalTerjual,
        pendapatan: effectivePrice(product) * product.totalTerjual,
      })),
      recentOrders: recentOrders.map((order) => ({
        orderId: order.orderId,
        orderCode: order.orderCode,
        namaPelanggan: order.user.nama,
        total: order.total,
        status: order.status,
        createdAt: order.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;

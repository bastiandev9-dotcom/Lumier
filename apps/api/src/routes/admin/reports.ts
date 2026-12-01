import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@lumier/database';
import { prisma } from '../../lib/prisma.js';
import { ValidationError } from '../../lib/errors.js';
import { validateQuery, validatedQuery } from '../../middleware/validate.js';

const router = Router();

const reportQuerySchema = z.object({
  bulan: z.coerce.number().int().min(1).max(12).default(() => new Date().getUTCMonth() + 1),
  tahun: z.coerce.number().int().min(2000).max(2999).default(() => new Date().getUTCFullYear()),
});

type ReportQuery = z.infer<typeof reportQuerySchema>;

function getRange(query: ReportQuery) {
  const start = new Date(Date.UTC(query.tahun, query.bulan - 1, 1));
  const end = new Date(Date.UTC(query.tahun, query.bulan, 1));
  return { start, end };
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function csvCell(value: unknown) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function formatDateTime(value: Date) {
  const pad = (input: number) => input.toString().padStart(2, '0');
  const date = new Date(value);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

async function loadReport(query: ReportQuery) {
  const { start, end } = getRange(query);
  const where = { createdAt: { gte: start, lt: end } };
  const whereRevenue = { ...where, status: 'selesai' as const };

  const [totalOrder, totalNilai, revenue, dibatalkan, refund, dailyRows, topProducts] =
    await Promise.all([
      prisma.order.count({ where }),
      prisma.order.aggregate({ where, _sum: { total: true } }),
      prisma.order.aggregate({ where: whereRevenue, _sum: { total: true } }),
      prisma.order.count({ where: { ...where, status: 'batal' } }),
      prisma.order.count({ where: { ...where, status: 'refund' } }),
      prisma.$queryRaw<{ day: number; total_order: number; revenue: number }[]>(Prisma.sql`
        SELECT EXTRACT(DAY FROM created_at)::int AS day,
               COUNT(*)::int AS total_order,
               COALESCE(SUM(CASE WHEN status = 'selesai'::"OrderStatus" THEN total ELSE 0 END), 0)::float8 AS revenue
        FROM orders
        WHERE created_at >= ${start} AND created_at < ${end}
        GROUP BY day
        ORDER BY day
      `),
      prisma.orderItem.groupBy({
        by: ['productId', 'namaProduk'],
        where: { order: { status: 'selesai', createdAt: { gte: start, lt: end } } },
        _sum: { qty: true, subtotal: true },
        orderBy: { _sum: { qty: 'desc' } },
        take: 10,
      }),
    ]);

  return {
    period: { bulan: query.bulan, tahun: query.tahun },
    summary: {
      totalOrder,
      totalNilai: totalNilai._sum.total ?? 0,
      revenue: revenue._sum.total ?? 0,
      dibatalkan,
      refund,
    },
    harian: dailyRows.map((row) => ({
      hari: row.day,
      totalOrder: row.total_order,
      revenue: row.revenue,
    })),
    produkTerlaris: topProducts.map((row) => ({
      productId: row.productId,
      namaProduk: row.namaProduk,
      totalTerjual: row._sum.qty ?? 0,
      pendapatan: row._sum.subtotal ?? 0,
    })),
  };
}

router.get('/', validateQuery(reportQuerySchema), async (req, res, next) => {
  try {
    const query = validatedQuery<ReportQuery>(res);
    const report = await loadReport(query);
    res.json(report);
  } catch (error) {
    next(error);
  }
});

router.get('/export.csv', validateQuery(reportQuerySchema), async (req, res, next) => {
  try {
    const query = validatedQuery<ReportQuery>(res);
    const { start, end } = getRange(query);
    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: start, lt: end } },
      include: { user: { select: { nama: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const rows = [
      ['Kode Pesanan', 'Tanggal', 'Pelanggan', 'Total', 'Status', 'Metode Bayar', 'Kurir'],
      ...orders.map((order) => [
        order.orderCode,
        formatDateTime(order.createdAt),
        order.user.nama,
        String(order.total),
        capitalize(order.status),
        order.metodeBayar.replace(/_/g, ' ').toUpperCase(),
        order.kurir.toUpperCase(),
      ]),
    ];

    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const filename = `laporan-${query.tahun}-${query.bulan.toString().padStart(2, '0')}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
});

export default router;

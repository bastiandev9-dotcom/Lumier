import { Router } from 'express';
import { z } from 'zod';
import { Order, OrderItem, OrderStatusLog, Prisma } from '@lumier/database';
import { prisma, runSerializable } from '../lib/prisma.js';
import {
  COURIERS,
  CourierKey,
  PAYMENT_METHODS,
  PaymentMethodKey,
  formatRupiah,
  generateOrderCode,
} from '../lib/format.js';
import { loadCart } from '../lib/cart.js';
import { assertPromoUsable } from '../lib/promo.js';
import { AppError, NotFoundError, ValidationError } from '../lib/errors.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const courierSchema = z.enum(['jne', 'jnt', 'sicepat', 'anteraja']);
const paymentSchema = z.enum(['transfer_bca', 'transfer_bni', 'transfer_mandiri', 'cod']);

const checkoutSchema = z
  .object({
    addressId: z.number().int().positive().optional(),
    nama: z.string().trim().min(1).max(100).optional(),
    telepon: z.string().trim().min(1).max(20).optional(),
    alamat: z.string().trim().min(1).optional(),
    kota: z.string().trim().min(1).max(100).optional(),
    kodepos: z.string().trim().min(1).max(10).optional(),
    kurir: courierSchema,
    metodeBayar: paymentSchema,
    promoCode: z.string().trim().max(20).optional(),
  })
  .refine(
    (data) =>
      data.addressId != null ||
      (data.nama != null &&
        data.telepon != null &&
        data.alamat != null &&
        data.kota != null &&
        data.kodepos != null),
    { message: 'Alamat pengiriman wajib diisi' }
  );

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: { items: true; payments: true; statusLogs: true };
}>;

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

function serializeAddress(address: any) {
  return {
    addressId: address.addressId,
    label: address.label,
    namaPenerima: address.namaPenerima,
    telepon: address.telepon,
    alamatLengkap: address.alamatLengkap,
    kota: address.kota,
    kecamatan: address.kecamatan,
    kodepos: address.kodepos,
    isDefault: address.isDefault,
  };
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

function serializeOrder(order: OrderWithRelations) {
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
    payments: order.payments.map((payment) => ({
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
    })),
    statusLogs: [...order.statusLogs]
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((log) => ({
        logId: log.logId,
        statusLama: log.statusLama,
        statusBaru: log.statusBaru,
        keterangan: log.keterangan,
        changedBy: log.changedBy,
        createdAt: log.createdAt,
      })),
  };
}

router.get('/options', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };

    const [addresses, codSetting, bankSettings] = await Promise.all([
      prisma.address.findMany({
        where: { userId: user.id },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
      }),
      prisma.setting.findUnique({ where: { sKey: 'cod_fee' } }),
      prisma.setting.findMany({
        where: { sKey: { in: ['bank_bca', 'bank_bni', 'bank_mandiri'] } },
      }),
    ]);

    const codFee = Number.parseInt(codSetting?.value ?? '', 10);
    const safeCodFee = Number.isFinite(codFee) && codFee >= 0 ? codFee : 5000;
    const bankValues = new Map(bankSettings.map((setting) => [setting.sKey, setting.value]));

    const bankKeys: Record<PaymentMethodKey, string> = {
      transfer_bca: 'bank_bca',
      transfer_bni: 'bank_bni',
      transfer_mandiri: 'bank_mandiri',
      cod: '',
    };

    const paymentMethods = Object.values(PAYMENT_METHODS).map((method) => {
      const bankValue = bankKeys[method.id];
      const deskripsi =
        method.bank && bankValue
          ? `${method.deskripsi} ${bankValues.get(bankValue) ?? ''}`.trim()
          : `${method.deskripsi} ${formatRupiah(safeCodFee)}`;
      return {
        id: method.id,
        nama: method.nama,
        bank: method.bank,
        deskripsi,
      };
    });

    res.json({
      couriers: Object.values(COURIERS),
      paymentMethods,
      addresses: addresses.map(serializeAddress),
      codFee: safeCodFee,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, validateBody(checkoutSchema), async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const body = req.body as z.infer<typeof checkoutSchema>;

    let alamatSnapshot: {
      nama: string;
      telepon: string;
      alamat: string;
      kota: string;
      kodepos: string;
    };

    if (body.addressId != null) {
      const address = await prisma.address.findFirst({
        where: { addressId: body.addressId, userId: user.id },
      });
      if (!address) throw new NotFoundError('Alamat tidak ditemukan');
      alamatSnapshot = {
        nama: address.namaPenerima,
        telepon: address.telepon,
        alamat: address.alamatLengkap,
        kota: address.kota,
        kodepos: address.kodepos,
      };
    } else {
      alamatSnapshot = {
        nama: body.nama!,
        telepon: body.telepon!,
        alamat: body.alamat!,
        kota: body.kota!,
        kodepos: body.kodepos!,
      };
    }

    const cart = await loadCart({ userId: user.id });
    if (cart.items.length === 0) {
      throw new ValidationError('Keranjang belanja kosong');
    }

    const codSetting = await prisma.setting.findUnique({ where: { sKey: 'cod_fee' } });
    const parsedCodFee = Number.parseInt(codSetting?.value ?? '', 10);
    const codFee =
      body.metodeBayar === 'cod'
        ? Number.isFinite(parsedCodFee) && parsedCodFee >= 0
          ? parsedCodFee
          : 5000
        : 0;

    const courier = COURIERS[body.kurir as CourierKey];
    const ongkir = courier.harga;
    const subtotal = cart.subtotal;
    const promoCode = body.promoCode?.trim().toUpperCase();

    const created = await runSerializable(async (tx) => {
      const productIds = Array.from(new Set(cart.items.map((item) => item.productId))).sort(
        (a, b) => a - b
      );
      const variantIds = Array.from(
        new Set(
          cart.items
            .map((item) => item.variantId)
            .filter((id): id is number => id != null)
        )
      ).sort((a, b) => a - b);

      await tx.$executeRaw(
        Prisma.sql`SELECT product_id FROM products WHERE product_id IN (${Prisma.join(productIds)}) FOR UPDATE`
      );
      const products = await tx.product.findMany({
        where: { productId: { in: productIds } },
        include: { variants: true },
      });
      const productMap = new Map(products.map((product) => [product.productId, product]));

      if (variantIds.length > 0) {
        await tx.$executeRaw(
          Prisma.sql`SELECT variant_id FROM product_variants WHERE variant_id IN (${Prisma.join(variantIds)}) FOR UPDATE`
        );
      }
      const variants = variantIds.length
        ? await tx.productVariant.findMany({ where: { variantId: { in: variantIds } } })
        : [];
      const variantMap = new Map(variants.map((variant) => [variant.variantId, variant]));

      for (const item of cart.items) {
        const product = productMap.get(item.productId);
        if (!product || product.status !== 'aktif') {
          throw new AppError(409, `Produk ${item.product.namaProduk} tidak tersedia`);
        }
        if (item.qty > product.stok) {
          throw new AppError(409, `Stok ${product.namaProduk} tidak mencukupi`);
        }

        if (item.variantId != null) {
          const variant = variantMap.get(item.variantId);
          if (!variant || variant.productId !== item.productId || !variant.isActive) {
            throw new ValidationError('Varian produk tidak valid atau tidak aktif');
          }
          if (item.qty > variant.stok) {
            throw new AppError(409, `Stok varian ${variant.ukuran} tidak mencukupi`);
          }
        }
      }

      let diskon = 0;
      let promoRecord = null as Awaited<ReturnType<typeof tx.promoCode.findUnique>>;

      if (promoCode) {
        await tx.$executeRaw(
          Prisma.sql`SELECT promo_id FROM promo_codes WHERE kode = ${promoCode} FOR UPDATE`
        );
        promoRecord = await tx.promoCode.findUnique({ where: { kode: promoCode } });
        if (!promoRecord) {
          throw new ValidationError(`Kode promo ${promoCode} tidak ditemukan`);
        }
        const result = assertPromoUsable(promoRecord, subtotal);
        diskon = result.diskon;
      }

      const total = Math.max(0, subtotal + ongkir + codFee - diskon);

      const order = await tx.order.create({
        data: {
          orderCode: generateOrderCode(),
          userId: user.id,
          alamatSnapshot,
          kurir: body.kurir,
          kurirNama: courier.nama,
          ongkir,
          resi: null,
          metodeBayar: body.metodeBayar,
          codFee,
          subtotal,
          diskon,
          total,
          status: 'pending',
          statusBayar: body.metodeBayar === 'cod' ? 'pending' : 'belum',
        },
      });

      await tx.orderItem.createMany({
        data: cart.items.map((item) => {
          const variant = item.variantId != null ? variantMap.get(item.variantId) : null;
          return {
            orderId: order.orderId,
            productId: item.productId,
            variantId: item.variantId,
            namaProduk: item.product.namaProduk,
            brand: item.product.brand.namaBrand,
            gambar: item.product.gambarUtama,
            ukuran: variant?.ukuran ?? null,
            hargaSatuan: item.hargaSatuan,
            qty: item.qty,
            subtotal: item.qty * item.hargaSatuan,
          };
        }),
      });

      await tx.payment.create({
        data: {
          orderId: order.orderId,
          metode: body.metodeBayar,
          jumlah: total,
          status: 'pending',
        },
      });

      await tx.orderStatusLog.create({
        data: {
          orderId: order.orderId,
          statusBaru: 'pending',
          keterangan: 'Order dibuat',
        },
      });

      for (const item of cart.items) {
        const product = productMap.get(item.productId)!;

        if (item.variantId != null) {
          const variant = variantMap.get(item.variantId)!;
          const variantResult = await tx.productVariant.updateMany({
            where: {
              variantId: variant.variantId,
              productId: variant.productId,
              stok: { gte: item.qty },
              isActive: true,
            },
            data: { stok: { decrement: item.qty } },
          });
          if (variantResult.count !== 1) {
            throw new AppError(409, `Stok varian ${variant.ukuran} tidak mencukupi`);
          }
        }

        const productResult = await tx.product.updateMany({
          where: {
            productId: product.productId,
            stok: { gte: item.qty },
            status: 'aktif',
          },
          data: {
            stok: { decrement: item.qty },
            totalTerjual: { increment: item.qty },
          },
        });
        if (productResult.count !== 1) {
          throw new AppError(409, `Stok ${product.namaProduk} tidak mencukupi`);
        }
      }

      if (promoRecord) {
        await tx.promoCode.update({
          where: { promoId: promoRecord.promoId },
          data: { terpakai: { increment: 1 } },
        });
      }

      const cartIds = cart.items.flatMap((item) => item.cartIds);
      if (cartIds.length > 0) {
        await tx.cart.deleteMany({
          where: { userId: user.id, cartId: { in: cartIds } },
        });
      }

      return order;
    });

    const order = await prisma.order.findUnique({
      where: { orderId: created.orderId },
      include: { items: true, payments: true, statusLogs: true },
    });

    res.status(201).json({ order: serializeOrder(order!) });
  } catch (error) {
    next(error);
  }
});

export default router;

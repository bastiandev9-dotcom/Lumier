import { PromoCode, Prisma } from '@lumier/database';
import { prisma } from './prisma.js';
import { formatRupiah } from './format.js';
import { ValidationError } from './errors.js';

type PromoDb = Pick<Prisma.TransactionClient, 'promoCode'>;

export type PromoLike = Pick<
  PromoCode,
  | 'kode'
  | 'tipe'
  | 'nilai'
  | 'minPembelian'
  | 'maxDiskon'
  | 'maxPenggunaan'
  | 'terpakai'
  | 'berlakuDari'
  | 'berlakuSampai'
  | 'isActive'
>;

function todayAtUtcMidnight(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function hitungDiskon(promo: PromoLike, subtotal: number): number {
  if (subtotal <= 0) return 0;

  let diskon: number;
  if (promo.tipe === 'persen') {
    diskon = Math.floor((subtotal * promo.nilai) / 100);
    if (promo.maxDiskon != null) diskon = Math.min(diskon, promo.maxDiskon);
  } else {
    diskon = promo.nilai;
  }

  return Math.max(0, Math.min(diskon, subtotal));
}

export function assertPromoUsable(
  promo: PromoLike,
  subtotal: number
): { diskon: number } {
  if (!promo.isActive) {
    throw new ValidationError('Kode promo tidak aktif');
  }

  const today = todayAtUtcMidnight();
  if (promo.berlakuDari > today) {
    throw new ValidationError('Kode promo belum berlaku');
  }
  if (promo.berlakuSampai < today) {
    throw new ValidationError('Kode promo sudah kadaluarsa');
  }

  if (subtotal < promo.minPembelian) {
    throw new ValidationError(
      `Minimum pembelian ${formatRupiah(promo.minPembelian)} untuk kode ini`
    );
  }

  if (promo.maxPenggunaan != null && promo.terpakai >= promo.maxPenggunaan) {
    throw new ValidationError('Kode promo sudah mencapai batas penggunaan');
  }

  return { diskon: hitungDiskon(promo, subtotal) };
}

export async function validatePromo(
  kodeRaw: string,
  subtotal: number,
  db: PromoDb = prisma
): Promise<{ promo: PromoCode; diskon: number }> {
  const kode = kodeRaw.trim().toUpperCase();
  if (!kode) throw new ValidationError('Kode promo wajib diisi');

  const promo = await db.promoCode.findUnique({ where: { kode } });
  if (!promo) {
    throw new ValidationError(`Kode promo ${kode} tidak ditemukan`);
  }

  const { diskon } = assertPromoUsable(promo, subtotal);
  return { promo, diskon };
}

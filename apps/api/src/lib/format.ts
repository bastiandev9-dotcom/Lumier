import crypto from 'node:crypto';

export function formatRupiah(value: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(value))}`;
}

export function effectivePrice(product: {
  harga: number;
  hargaDiskon: number | null;
}): number {
  return product.hargaDiskon ?? product.harga;
}

export function generateOrderCode(): string {
  return `LMR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

const RESI_PREFIXES: Record<string, string> = {
  jne: 'JNE',
  jnt: 'JNT',
  sicepat: 'SICEPAT',
  anteraja: 'ANTERAJA',
};

export function generateResi(kurir?: string): string {
  const prefix = (kurir && RESI_PREFIXES[kurir]) || 'LMR';
  const timestamp = Date.now().toString().slice(-8);
  const random = crypto.randomInt(0, 10000).toString().padStart(4, '0');
  return `${prefix}${timestamp}${random}`.slice(0, 30);
}

export const COURIERS = {
  jne: { id: 'jne', nama: 'JNE Reguler', harga: 18000, estimasi: '2-3 hari' },
  jnt: { id: 'jnt', nama: 'J&T Express', harga: 15000, estimasi: '2-3 hari' },
  sicepat: { id: 'sicepat', nama: 'SiCepat BEST', harga: 12000, estimasi: '1-2 hari' },
  anteraja: { id: 'anteraja', nama: 'AnterAja', harga: 14000, estimasi: '2-3 hari' },
} as const;

export type CourierKey = keyof typeof COURIERS;

export const PAYMENT_METHODS = {
  transfer_bca: {
    id: 'transfer_bca',
    nama: 'Transfer BCA',
    bank: 'BCA',
    deskripsi: 'Rekening BCA a/n Lumiere Parfum',
  },
  transfer_bni: {
    id: 'transfer_bni',
    nama: 'Transfer BNI',
    bank: 'BNI',
    deskripsi: 'Rekening BNI a/n Lumiere Parfum',
  },
  transfer_mandiri: {
    id: 'transfer_mandiri',
    nama: 'Transfer Mandiri',
    bank: 'Mandiri',
    deskripsi: 'Rekening Mandiri a/n Lumiere Parfum',
  },
  cod: {
    id: 'cod',
    nama: 'Bayar di Tempat (COD)',
    bank: null,
    deskripsi: 'Bayar saat barang diterima. Tambahan biaya COD.',
  },
} as const;

export type PaymentMethodKey = keyof typeof PAYMENT_METHODS;

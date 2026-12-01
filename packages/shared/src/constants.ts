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

export const ORDER_STATUSES = [
  'pending',
  'diproses',
  'dikirim',
  'selesai',
  'batal',
  'refund',
] as const;

export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['belum', 'pending', 'lunas', 'gagal'] as const;

export type PaymentStatusValue = (typeof PAYMENT_STATUSES)[number];

export const PRODUCT_STATUSES = ['aktif', 'habis', 'nonaktif', 'draft'] as const;

export type ProductStatusValue = (typeof PRODUCT_STATUSES)[number];

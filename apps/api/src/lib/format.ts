import crypto from 'node:crypto';

export {
  COURIERS,
  PAYMENT_METHODS,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  PRODUCT_STATUSES,
} from '@lumier/shared';
export type {
  CourierKey,
  PaymentMethodKey,
  OrderStatusValue,
  PaymentStatusValue,
  ProductStatusValue,
} from '@lumier/shared';
export { formatRupiah, effectivePrice } from '@lumier/shared';

export function generateOrderCode(): string {
  return `LMR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function slugify(value: string): string {
  const slug = value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150);
  return slug || 'item';
}

const RESI_PREFIXES: Record<string, string> = {
  jne: 'JNE',
  jnt: 'JNT',
  sicepat: 'SIC',
  anteraja: 'ANT',
  pos: 'POS',
};

export function generateResi(kurir?: string): string {
  const prefix = (kurir && RESI_PREFIXES[kurir]) || 'LMR';
  const now = new Date();
  const yy = now.getFullYear().toString().slice(-2).padStart(2, '0');
  const mm = (now.getMonth() + 1).toString().padStart(2, '0');
  const dd = now.getDate().toString().padStart(2, '0');
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}${yy}${mm}${dd}${random}`;
}

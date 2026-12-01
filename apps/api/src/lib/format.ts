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

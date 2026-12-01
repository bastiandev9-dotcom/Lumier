import { PrismaClient } from '../generated/client/index.js';
import fs from 'node:fs';

const prisma = new PrismaClient();

const SOURCE_SQL = process.env.SOURCE_SQL ?? 'D:/DOWNLOAD/ogi/perfume/lumier_parfum.sql';

type TableConfig = {
  table: string;
  model: keyof typeof prisma;
  dbColumns: string[];
  fields: string[];
  boolFields?: string[];
  dateFields?: string[];
  dateOnlyFields?: string[];
  jsonFields?: string[];
  idColumn: string;
};

const TABLES: TableConfig[] = [
  {
    table: 'users',
    model: 'user',
    idColumn: 'user_id',
    dbColumns: ['user_id', 'nama', 'email', 'password_hash', 'telepon', 'avatar', 'role', 'status', 'created_at', 'updated_at'],
    fields: ['userId', 'nama', 'email', 'passwordHash', 'telepon', 'avatar', 'role', 'status', 'createdAt', 'updatedAt'],
    dateFields: ['createdAt', 'updatedAt'],
  },
  {
    table: 'brands',
    model: 'brand',
    idColumn: 'brand_id',
    dbColumns: ['brand_id', 'nama_brand', 'slug', 'logo', 'deskripsi', 'negara_asal', 'website', 'is_active', 'created_at'],
    fields: ['brandId', 'namaBrand', 'slug', 'logo', 'deskripsi', 'negaraAsal', 'website', 'isActive', 'createdAt'],
    boolFields: ['isActive'],
    dateFields: ['createdAt'],
  },
  {
    table: 'categories',
    model: 'category',
    idColumn: 'category_id',
    dbColumns: ['category_id', 'nama_kategori', 'slug', 'deskripsi', 'icon', 'urutan', 'is_active', 'created_at'],
    fields: ['categoryId', 'namaKategori', 'slug', 'deskripsi', 'icon', 'urutan', 'isActive', 'createdAt'],
    boolFields: ['isActive'],
    dateFields: ['createdAt'],
  },
  {
    table: 'products',
    model: 'product',
    idColumn: 'product_id',
    dbColumns: ['product_id', 'nama_produk', 'slug', 'brand_id', 'category_id', 'harga', 'harga_diskon', 'deskripsi', 'aroma', 'gender', 'stok', 'stok_minimum', 'gambar_utama', 'rating_avg', 'total_review', 'total_terjual', 'status', 'is_best_seller', 'is_new_arrival', 'created_at', 'updated_at'],
    fields: ['productId', 'namaProduk', 'slug', 'brandId', 'categoryId', 'harga', 'hargaDiskon', 'deskripsi', 'aroma', 'gender', 'stok', 'stokMinimum', 'gambarUtama', 'ratingAvg', 'totalReview', 'totalTerjual', 'status', 'isBestSeller', 'isNewArrival', 'createdAt', 'updatedAt'],
    boolFields: ['isBestSeller', 'isNewArrival'],
    dateFields: ['createdAt', 'updatedAt'],
  },
  {
    table: 'product_variants',
    model: 'productVariant',
    idColumn: 'variant_id',
    dbColumns: ['variant_id', 'product_id', 'ukuran', 'stok', 'sku', 'is_active'],
    fields: ['variantId', 'productId', 'ukuran', 'stok', 'sku', 'isActive'],
    boolFields: ['isActive'],
  },
  {
    table: 'product_gallery',
    model: 'productGallery',
    idColumn: 'gallery_id',
    dbColumns: ['gallery_id', 'product_id', 'gambar', 'urutan', 'created_at'],
    fields: ['galleryId', 'productId', 'gambar', 'urutan', 'createdAt'],
    dateFields: ['createdAt'],
  },
  {
    table: 'product_notes',
    model: 'productNote',
    idColumn: 'note_id',
    dbColumns: ['note_id', 'product_id', 'note', 'tipe_note', 'urutan'],
    fields: ['noteId', 'productId', 'note', 'tipeNote', 'urutan'],
  },
  {
    table: 'addresses',
    model: 'address',
    idColumn: 'address_id',
    dbColumns: ['address_id', 'user_id', 'label', 'nama_penerima', 'telepon', 'alamat_lengkap', 'kota', 'kecamatan', 'kodepos', 'is_default', 'created_at', 'updated_at'],
    fields: ['addressId', 'userId', 'label', 'namaPenerima', 'telepon', 'alamatLengkap', 'kota', 'kecamatan', 'kodepos', 'isDefault', 'createdAt', 'updatedAt'],
    boolFields: ['isDefault'],
    dateFields: ['createdAt', 'updatedAt'],
  },
  {
    table: 'carts',
    model: 'cart',
    idColumn: 'cart_id',
    dbColumns: ['cart_id', 'user_id', 'product_id', 'variant_id', 'qty', 'harga_satuan', 'catatan', 'created_at', 'updated_at'],
    fields: ['cartId', 'userId', 'productId', 'variantId', 'qty', 'hargaSatuan', 'catatan', 'createdAt', 'updatedAt'],
    dateFields: ['createdAt', 'updatedAt'],
  },
  {
    table: 'orders',
    model: 'order',
    idColumn: 'order_id',
    dbColumns: ['order_id', 'order_code', 'user_id', 'alamat_snapshot', 'kurir', 'kurir_nama', 'ongkir', 'resi', 'metode_bayar', 'cod_fee', 'subtotal', 'diskon', 'total', 'status', 'status_bayar', 'created_at', 'updated_at', 'paid_at', 'shipped_at', 'delivered_at', 'cancelled_at'],
    fields: ['orderId', 'orderCode', 'userId', 'alamatSnapshot', 'kurir', 'kurirNama', 'ongkir', 'resi', 'metodeBayar', 'codFee', 'subtotal', 'diskon', 'total', 'status', 'statusBayar', 'createdAt', 'updatedAt', 'paidAt', 'shippedAt', 'deliveredAt', 'cancelledAt'],
    jsonFields: ['alamatSnapshot'],
    dateFields: ['createdAt', 'updatedAt', 'paidAt', 'shippedAt', 'deliveredAt', 'cancelledAt'],
  },
  {
    table: 'order_items',
    model: 'orderItem',
    idColumn: 'item_id',
    dbColumns: ['item_id', 'order_id', 'product_id', 'variant_id', 'nama_produk', 'brand', 'gambar', 'ukuran', 'harga_satuan', 'qty', 'subtotal'],
    fields: ['itemId', 'orderId', 'productId', 'variantId', 'namaProduk', 'brand', 'gambar', 'ukuran', 'hargaSatuan', 'qty', 'subtotal'],
  },
  {
    table: 'order_status_logs',
    model: 'orderStatusLog',
    idColumn: 'log_id',
    dbColumns: ['log_id', 'order_id', 'status_lama', 'status_baru', 'keterangan', 'changed_by', 'created_at'],
    fields: ['logId', 'orderId', 'statusLama', 'statusBaru', 'keterangan', 'changedBy', 'createdAt'],
    dateFields: ['createdAt'],
  },
  {
    table: 'payments',
    model: 'payment',
    idColumn: 'payment_id',
    dbColumns: ['payment_id', 'order_id', 'metode', 'jumlah', 'external_id', 'external_status', 'bukti_transfer', 'nama_pengirim', 'bank_pengirim', 'status', 'created_at', 'verified_at', 'verified_by'],
    fields: ['paymentId', 'orderId', 'metode', 'jumlah', 'externalId', 'externalStatus', 'buktiTransfer', 'namaPengirim', 'bankPengirim', 'status', 'createdAt', 'verifiedAt', 'verifiedBy'],
    dateFields: ['createdAt', 'verifiedAt'],
  },
  {
    table: 'promo_codes',
    model: 'promoCode',
    idColumn: 'promo_id',
    dbColumns: ['promo_id', 'kode', 'tipe', 'nilai', 'min_pembelian', 'max_diskon', 'max_penggunaan', 'terpakai', 'berlaku_dari', 'berlaku_sampai', 'is_active', 'created_at'],
    fields: ['promoId', 'kode', 'tipe', 'nilai', 'minPembelian', 'maxDiskon', 'maxPenggunaan', 'terpakai', 'berlakuDari', 'berlakuSampai', 'isActive', 'createdAt'],
    boolFields: ['isActive'],
    dateOnlyFields: ['berlakuDari', 'berlakuSampai'],
    dateFields: ['createdAt'],
  },
];

function unescapeMysqlString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = raw[i + 1];
    i++;
    switch (next) {
      case 'n': out += '\n'; break;
      case 'r': out += '\r'; break;
      case 't': out += '\t'; break;
      case '0': out += '\0'; break;
      case 'Z': out += '\x1a'; break;
      case 'b': out += '\b'; break;
      case 'f': out += '\f'; break;
      case '\\': out += '\\'; break;
      case "'": out += "'"; break;
      case '"': out += '"'; break;
      case '/': out += '/'; break;
      case '%': out += '%'; break;
      case '_': out += '_'; break;
      default: out += next ?? ''; break;
    }
  }
  return out;
}

function parseValues(payload: string): unknown[][] {
  const rows: unknown[][] = [];
  let row: unknown[] = [];
  let depth = 0;
  let i = 0;

  while (i < payload.length) {
    const ch = payload[i];

    if (ch === "'") {
      let value = '';
      i++;
      while (i < payload.length) {
        const c = payload[i];
        if (c === '\\') {
          const next = payload[i + 1] ?? '';
          value += '\\' + next;
          i += 2;
        } else if (c === "'") {
          if (payload[i + 1] === "'") {
            value += "'";
            i += 2;
          } else {
            i++;
            break;
          }
        } else {
          value += c;
          i++;
        }
      }
      row.push(unescapeMysqlString(value));
      continue;
    }

    if (ch === '(') {
      depth++;
      if (depth === 1) {
        row = [];
        i++;
        continue;
      }
      i++;
      continue;
    }

    if (ch === ')') {
      depth--;
      if (depth === 0) {
        rows.push(row);
        row = [];
        i++;
        continue;
      }
      i++;
      continue;
    }

    if (ch === ',') {
      i++;
      continue;
    }

    const rest = payload.slice(i);
    const match = /^(NULL\b|-?\d+(?:\.\d+)?)/.exec(rest);
    if (!match) {
      i++;
      continue;
    }
    const token = match[0];
    if (token === 'NULL') {
      row.push(null);
    } else {
      row.push(Number(token));
    }
    i += token.length;
  }

  return rows;
}

function toDate(value: unknown, dateOnly = false): Date {
  const text = String(value);
  return new Date(dateOnly ? `${text}T00:00:00Z` : `${text.replace(' ', 'T')}Z`);
}

function buildRecord(cfg: TableConfig, values: unknown[]): Record<string, unknown> {
  const record: Record<string, unknown> = {};
  cfg.fields.forEach((field, index) => {
    const value = values[index] ?? null;
    if (value === null) {
      record[field] = null;
      return;
    }
    if (field === 'metodeBayar' && value === '') {
      record[field] = 'unknown';
    } else if (cfg.boolFields?.includes(field)) {
      record[field] = Boolean(value);
    } else if (cfg.jsonFields?.includes(field)) {
      record[field] = JSON.parse(String(value));
    } else if (cfg.dateOnlyFields?.includes(field)) {
      record[field] = toDate(value, true);
    } else if (cfg.dateFields?.includes(field)) {
      record[field] = toDate(value);
    } else {
      record[field] = value;
    }
  });
  return record;
}

async function insertTable(cfg: TableConfig, rows: unknown[][]): Promise<number> {
  if (rows.length === 0) return 0;
  const data = rows.map((row) => buildRecord(cfg, row));
  const delegate = prisma[cfg.model] as unknown as {
    createMany: (args: { data: Record<string, unknown>[] }) => Promise<unknown>;
  };
  await delegate.createMany({ data });
  return data.length;
}

async function resetSequences() {
  for (const cfg of TABLES) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${cfg.table}"','${cfg.idColumn}'), COALESCE((SELECT MAX("${cfg.idColumn}") FROM "${cfg.table}"), 1), true)`
    );
  }
}

async function seedSettings() {
  const defaults: Record<string, { label: string; value: string }> = {
    store_name: { label: 'Nama Toko', value: 'Lumière Parfum' },
    store_email: { label: 'Email Toko', value: 'info@lumiereparfum.com' },
    store_phone: { label: 'Nomor Telepon', value: '+62 812-3456-7890' },
    store_address: { label: 'Alamat Toko', value: 'Jl. Parfum Indah No. 1, Jakarta' },
    store_whatsapp: { label: 'WhatsApp', value: '6281234567890' },
    store_instagram: { label: 'Instagram', value: '@lumiereparfum' },
    bank_bca: { label: 'No. Rekening BCA', value: '1234567890' },
    bank_bni: { label: 'No. Rekening BNI', value: '0987654321' },
    bank_mandiri: { label: 'No. Rekening Mandiri', value: '1122334455' },
    cod_fee: { label: 'Biaya COD (Rp)', value: '5000' },
  };
  for (const [key, item] of Object.entries(defaults)) {
    await prisma.setting.upsert({
      where: { sKey: key },
      create: { sKey: key, value: item.value, label: item.label },
      update: {},
    });
  }
}

async function main() {
  const sql = fs.readFileSync(SOURCE_SQL, 'utf8');
  const lines = sql.split(/\r?\n/);
  const parsed = new Map<string, unknown[][]>();

  for (const line of lines) {
    const match = /^INSERT INTO `([^`]+)` VALUES (.*);\s*$/.exec(line);
    if (!match) continue;
    const [, table, payload] = match;
    parsed.set(table, parseValues(payload));
  }

  const summary: string[] = [];
  for (const cfg of TABLES) {
    const rows = parsed.get(cfg.table) ?? [];
    const inserted = await insertTable(cfg, rows);
    summary.push(`${cfg.table}: ${inserted} rows`);
  }

  await resetSequences();
  await seedSettings();

  for (const cfg of TABLES) {
    const result = await prisma.$queryRawUnsafe<{ count: bigint }[]>(`SELECT COUNT(*) AS count FROM "${cfg.table}"`);
    const dbCount = Number(result[0].count);
    const parsedCount = parsed.get(cfg.table)?.length ?? 0;
    if (dbCount !== parsedCount) {
      throw new Error(`Count mismatch on ${cfg.table}: db=${dbCount}, dump=${parsedCount}`);
    }
  }

  const settingsCount = await prisma.setting.count();
  summary.push(`settings: ${settingsCount} rows (seeded)`);
  console.log(summary.join('\n'));
  console.log('ETL selesai.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

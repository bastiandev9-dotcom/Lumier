import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

const PUBLIC_SETTINGS = [
  { key: 'store_name', label: 'Nama Toko', defaultValue: 'Lumiere Parfum' },
  { key: 'store_email', label: 'Email Toko', defaultValue: 'info@lumiereparfum.com' },
  { key: 'store_phone', label: 'Nomor Telepon', defaultValue: '+62 812-3456-7890' },
  { key: 'store_address', label: 'Alamat Toko', defaultValue: 'Jl. Parfum Indah No. 1, Jakarta' },
  { key: 'store_whatsapp', label: 'WhatsApp', defaultValue: '6281234567890' },
  { key: 'store_instagram', label: 'Instagram', defaultValue: '@lumiereparfum' },
] as const;

router.get('/public', async (_req, res, next) => {
  try {
    const rows = await prisma.setting.findMany({
      where: { sKey: { in: PUBLIC_SETTINGS.map((item) => item.key) } },
    });
    const values = new Map(rows.map((row) => [row.sKey, row.value]));

    res.json({
      settings: PUBLIC_SETTINGS.map((item) => ({
        key: item.key,
        label: item.label,
        value: values.get(item.key) ?? item.defaultValue,
      })),
    });
  } catch (error) {
    next(error);
  }
});

export default router;

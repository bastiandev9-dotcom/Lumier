import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ValidationError } from '../../lib/errors.js';
import { validateBody } from '../../middleware/validate.js';

const router = Router();

const SETTING_DEFINITIONS = [
  { key: 'store_name', label: 'Nama Toko', defaultValue: 'Lumiere Parfum' },
  { key: 'store_email', label: 'Email Toko', defaultValue: 'info@lumiereparfum.com' },
  { key: 'store_phone', label: 'Nomor Telepon', defaultValue: '+62 812-3456-7890' },
  { key: 'store_address', label: 'Alamat Toko', defaultValue: 'Jl. Parfum Indah No. 1, Jakarta' },
  { key: 'store_whatsapp', label: 'WhatsApp', defaultValue: '6281234567890' },
  { key: 'store_instagram', label: 'Instagram', defaultValue: '@lumiereparfum' },
  { key: 'bank_bca', label: 'No. Rekening BCA', defaultValue: '1234567890' },
  { key: 'bank_bni', label: 'No. Rekening BNI', defaultValue: '0987654321' },
  { key: 'bank_mandiri', label: 'No. Rekening Mandiri', defaultValue: '1122334455' },
  { key: 'cod_fee', label: 'Biaya COD (Rp)', defaultValue: '5000' },
] as const;

type SettingKey = (typeof SETTING_DEFINITIONS)[number]['key'];

const settingValue = z.union([z.string(), z.number(), z.boolean()]);

const settingsSchema = z.object({
  store_name: settingValue.optional(),
  store_email: settingValue.optional(),
  store_phone: settingValue.optional(),
  store_address: settingValue.optional(),
  store_whatsapp: settingValue.optional(),
  store_instagram: settingValue.optional(),
  bank_bca: settingValue.optional(),
  bank_bni: settingValue.optional(),
  bank_mandiri: settingValue.optional(),
  cod_fee: settingValue.optional(),
});

function serializeSettings(
  rows: Array<{ sKey: string; label: string | null; value: string | null }>
) {
  const values = new Map(rows.map((row) => [row.sKey, row]));
  return SETTING_DEFINITIONS.map((definition) => {
    const row = values.get(definition.key);
    return {
      key: definition.key,
      label: row?.label ?? definition.label,
      value: row?.value ?? definition.defaultValue,
    };
  });
}

router.get('/', async (_req, res, next) => {
  try {
    const settings = await prisma.setting.findMany();
    res.json({ settings: serializeSettings(settings) });
  } catch (error) {
    next(error);
  }
});

router.put('/', validateBody(settingsSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof settingsSchema>;

    if (body.cod_fee !== undefined) {
      const codFee = Number(body.cod_fee);
      if (!Number.isFinite(codFee) || codFee < 0) {
        throw new ValidationError('cod_fee harus angka dan tidak negatif');
      }
    }

    const updates = Object.entries(body).filter(
      ([key]) => (SETTING_DEFINITIONS as ReadonlyArray<{ key: string }>).some((item) => item.key === key)
    );

    await Promise.all(
      updates.map(([key, value]) => {
        const definition = SETTING_DEFINITIONS.find((item) => item.key === key)!;
        return prisma.setting.upsert({
          where: { sKey: key },
          create: {
            sKey: key as SettingKey,
            label: definition.label,
            value: String(value),
          },
          update: { value: String(value) },
        });
      })
    );

    const settings = await prisma.setting.findMany();
    res.json({ settings: serializeSettings(settings) });
  } catch (error) {
    next(error);
  }
});

export default router;

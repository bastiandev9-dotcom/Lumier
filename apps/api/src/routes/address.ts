import { Router } from 'express';
import { z } from 'zod';
import { Address } from '@lumier/database';
import { prisma } from '../lib/prisma.js';
import { NotFoundError, ValidationError } from '../lib/errors.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const addressCreateSchema = z.object({
  label: z.string().trim().max(50).default('Rumah'),
  namaPenerima: z.string().trim().min(1).max(100),
  telepon: z.string().trim().min(1).max(20),
  alamatLengkap: z.string().trim().min(1),
  kota: z.string().trim().min(1).max(100),
  kecamatan: z.string().trim().max(100).nullish(),
  kodepos: z.string().trim().min(1).max(10),
  isDefault: z.boolean().optional(),
});

const addressUpdateSchema = addressCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Tidak ada data yang diubah',
  });

function serializeAddress(address: Address) {
  return {
    addressId: address.addressId,
    userId: address.userId,
    label: address.label,
    namaPenerima: address.namaPenerima,
    telepon: address.telepon,
    alamatLengkap: address.alamatLengkap,
    kota: address.kota,
    kecamatan: address.kecamatan,
    kodepos: address.kodepos,
    isDefault: address.isDefault,
    createdAt: address.createdAt,
    updatedAt: address.updatedAt,
  };
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    res.json({ addresses: addresses.map(serializeAddress) });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, validateBody(addressCreateSchema), async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const data = req.body;

    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId: user.id } });
      const makeDefault = count === 0 || data.isDefault === true;

      if (makeDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: user.id,
          label: data.label,
          namaPenerima: data.namaPenerima,
          telepon: data.telepon,
          alamatLengkap: data.alamatLengkap,
          kota: data.kota,
          kecamatan: data.kecamatan ?? null,
          kodepos: data.kodepos,
          isDefault: makeDefault,
        },
      });
    });

    res.status(201).json({ address: serializeAddress(created) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireAuth, validateBody(addressUpdateSchema), async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const addressId = Number(req.params.id);
    if (!Number.isInteger(addressId) || addressId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const current = await prisma.address.findFirst({
      where: { addressId, userId: user.id },
    });
    if (!current) throw new NotFoundError('Alamat tidak ditemukan');

    const updated = await prisma.$transaction(async (tx) => {
      if (req.body.isDefault === true) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { addressId },
        data: {
          ...(req.body.label !== undefined ? { label: req.body.label } : {}),
          ...(req.body.namaPenerima !== undefined
            ? { namaPenerima: req.body.namaPenerima }
            : {}),
          ...(req.body.telepon !== undefined ? { telepon: req.body.telepon } : {}),
          ...(req.body.alamatLengkap !== undefined
            ? { alamatLengkap: req.body.alamatLengkap }
            : {}),
          ...(req.body.kota !== undefined ? { kota: req.body.kota } : {}),
          ...(req.body.kecamatan !== undefined
            ? { kecamatan: req.body.kecamatan ?? null }
            : {}),
          ...(req.body.kodepos !== undefined ? { kodepos: req.body.kodepos } : {}),
          ...(req.body.isDefault !== undefined
            ? { isDefault: req.body.isDefault }
            : {}),
        },
      });
    });

    res.json({ address: serializeAddress(updated) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const addressId = Number(req.params.id);
    if (!Number.isInteger(addressId) || addressId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const current = await prisma.address.findFirst({
      where: { addressId, userId: user.id },
    });
    if (!current) throw new NotFoundError('Alamat tidak ditemukan');

    await prisma.$transaction(async (tx) => {
      await tx.address.delete({ where: { addressId } });

      if (current.isDefault) {
        const remaining = await tx.address.findFirst({
          where: { userId: user.id },
          orderBy: { createdAt: 'asc' },
        });
        if (remaining) {
          await tx.address.update({
            where: { addressId: remaining.addressId },
            data: { isDefault: true },
          });
        }
      }
    });

    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    res.json({ addresses: addresses.map(serializeAddress) });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/default', requireAuth, async (req, res, next) => {
  try {
    const user = (req as any).authUser as { id: number };
    const addressId = Number(req.params.id);
    if (!Number.isInteger(addressId) || addressId <= 0) {
      throw new ValidationError('Parameter ID tidak valid');
    }

    const current = await prisma.address.findFirst({
      where: { addressId, userId: user.id },
    });
    if (!current) throw new NotFoundError('Alamat tidak ditemukan');

    const updated = await prisma.$transaction(async (tx) => {
      await tx.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
      return tx.address.update({
        where: { addressId },
        data: { isDefault: true },
      });
    });

    res.json({ address: serializeAddress(updated) });
  } catch (error) {
    next(error);
  }
});

export default router;

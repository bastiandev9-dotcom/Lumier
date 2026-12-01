import { Router } from 'express';
import { uploadImages, saveImagesAsWebp, listSavedImages, UploadInput } from '../../lib/upload.js';
import { ValidationError } from '../../lib/errors.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const files = await listSavedImages();
    res.json({ files });
  } catch (error) {
    next(error);
  }
});

router.post('/', uploadImages, async (req, res, next) => {
  try {
    const files = (req.files ?? {}) as Record<string, Express.Multer.File[] | undefined>;
    const inputs: UploadInput[] = [
      ...(files.files ?? []),
      ...(files.file ?? []),
    ].map((file) => ({ originalname: file.originalname, buffer: file.buffer }));

    if (inputs.length === 0) {
      throw new ValidationError('File gambar wajib diisi');
    }

    const saved = await saveImagesAsWebp(inputs);
    res.status(201).json({ files: saved });
  } catch (error) {
    next(error);
  }
});

export default router;

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import sharp from 'sharp';
import { env } from '../config/env.js';
import { AppError } from './errors.js';

export const PRODUCT_IMAGE_DIR = path.resolve(env.UPLOAD_DIR, 'assets/images/products');
export const SEED_IMAGE_DIR = path.resolve('assets/images/products');

fs.mkdirSync(PRODUCT_IMAGE_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;

export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (_req, file, callback) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(null, true);
      return;
    }
    callback(new AppError(400, `Format gambar tidak didukung: ${file.mimetype}`));
  },
}).fields([
  { name: 'files', maxCount: MAX_FILES },
  { name: 'file', maxCount: 1 },
]);

export type UploadInput = {
  originalname: string;
  buffer: Buffer;
};

export type SavedImage = {
  path: string;
  filename: string;
  size: number;
};

function slugifyName(name: string): string {
  const base = path.parse(name).name;
  const slug = base
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'image';
}

export async function saveImagesAsWebp(inputs: UploadInput[]): Promise<SavedImage[]> {
  const saved: SavedImage[] = [];

  for (const input of inputs) {
    const buffer = await sharp(input.buffer)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const filename = `${slugifyName(input.originalname)}-${crypto
      .randomBytes(4)
      .toString('hex')
      .toUpperCase()}.webp`;
    const target = path.join(PRODUCT_IMAGE_DIR, filename);
    await fs.promises.writeFile(target, buffer);

    saved.push({
      path: `assets/images/products/${filename}`,
      filename,
      size: buffer.length,
    });
  }

  return saved;
}

export async function listSavedImages(): Promise<SavedImage[]> {
  const result = new Map<string, SavedImage>();

  for (const dir of [SEED_IMAGE_DIR, PRODUCT_IMAGE_DIR]) {
    let entries: string[] = [];
    try {
      entries = await fs.promises.readdir(dir);
    } catch {
      continue;
    }
    for (const filename of entries) {
      if (!filename.toLowerCase().endsWith('.webp')) continue;
      const fullPath = path.join(dir, filename);
      const stat = await fs.promises.stat(fullPath).catch(() => null);
      if (!stat) continue;
      result.set(filename, {
        path: `assets/images/products/${filename}`,
        filename,
        size: stat.size,
      });
    }
  }

  return [...result.values()].sort((a, b) => a.filename.localeCompare(b.filename));
}

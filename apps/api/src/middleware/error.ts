import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Not found' });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Data tidak valid', details: err.flatten() });
    return;
  }
  if (typeof err === 'object' && err !== null) {
    const candidate = err as {
      status?: number;
      statusCode?: number;
      type?: string;
      code?: string;
    };
    if (
      (candidate.status === 400 || candidate.statusCode === 400) &&
      candidate.type === 'entity.parse.failed'
    ) {
      res.status(400).json({ error: 'Data tidak valid' });
      return;
    }
    if (candidate.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'Ukuran file terlalu besar' });
      return;
    }
    if (candidate.code === 'LIMIT_UNEXPECTED_FILE') {
      res.status(400).json({ error: 'Field file tidak diterima atau jumlah file melebihi batas' });
      return;
    }
    if (candidate.statusCode === 413) {
      res.status(413).json({ error: 'Payload terlalu besar' });
      return;
    }
  }
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan server' });
}

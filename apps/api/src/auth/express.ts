import { Auth, setEnvDefaults } from '@auth/core';
import type { NextFunction, Request, Response as ExpressResponse } from 'express';
import { authConfig } from './config.js';

const basePath = '/api/auth';

export async function authMiddleware(req: Request, res: ExpressResponse, next: NextFunction) {
  try {
    const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
    const headers = new Headers();

    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          if (item) headers.append(key, item);
        });
      } else if (value) {
        headers.append(key, String(value));
      }
    }

    let body: string | undefined;
    if (!['GET', 'HEAD'].includes(req.method)) {
      const params = new URLSearchParams();
      if (req.body && typeof req.body === 'object') {
        for (const [key, value] of Object.entries(req.body)) {
          if (value !== undefined && value !== null) {
            params.append(key, String(value));
          }
        }
      }
      body = params.toString();
      headers.set('content-type', 'application/x-www-form-urlencoded');
    }

    const request = new Request(url, { method: req.method, headers, body });
    const config = { ...authConfig, basePath };
    setEnvDefaults(process.env, config);

    const response = (await Auth(request, config)) as unknown as Response;

    const setCookies = (response.headers as any).getSetCookie?.() ?? [];
    for (const cookie of setCookies) {
      res.append('set-cookie', cookie);
    }
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== 'set-cookie' && value) {
        res.append(key, value);
      }
    });

    const text = await response.text();
    res.status(response.status);
    if (text) {
      res.send(text);
    } else {
      res.end();
    }
  } catch (error) {
    next(error);
  }
}

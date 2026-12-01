import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { authMiddleware } from './auth/express.js';
import { attachSession } from './middleware/auth.js';
import authRouter from './routes/auth.js';
import catalogRouter from './routes/catalog.js';
import cartRouter from './routes/cart.js';
import wishlistRouter from './routes/wishlist.js';
import addressRouter from './routes/address.js';
import checkoutRouter from './routes/checkout.js';
import ordersRouter from './routes/orders.js';
import adminRouter from './routes/admin/index.js';
import settingsRouter from './routes/settings.js';
import { attachGuest } from './middleware/guest.js';
import { PRODUCT_IMAGE_DIR, SEED_IMAGE_DIR } from './lib/upload.js';
import { errorHandler, notFound } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimit.js';

const app = express();

app.set('trust proxy', false);
app.disable('x-powered-by');

app.use(helmet());
app.use(cors({ origin: env.APP_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  pinoHttp({
    autoLogging: { ignore: (req: any) => req.url === '/health' },
  })
);

app.get('/health', (_req, res) => {
  res.json({ ok: true, env: env.NODE_ENV });
});

app.use('/assets/images/products', express.static(SEED_IMAGE_DIR));
app.use('/assets/images/products', express.static(PRODUCT_IMAGE_DIR));

app.use('/api', apiLimiter);
app.use('/api/auth', authRouter, authMiddleware);

app.use('/api', attachSession);
app.use('/api', catalogRouter);
app.use('/api/cart', attachGuest, cartRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/addresses', addressRouter);
app.use('/api/checkout', checkoutRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/admin', adminRouter);

app.use(notFound);
app.use(errorHandler);

export default app;

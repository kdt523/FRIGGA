import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { authRoutes } from './routes/authRoutes.js';
import { productRoutes } from './routes/productRoutes.js';
import { getDashboard } from './services/dashboardService.js';

const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

/** Builds the app without connecting or listening, so tests can use it directly. */
export function createApp({ jwtSecret, production = false, authRateLimit = 30 }) {
  const app = express();
  // In production the app sits behind one proxy, which supplies the real client IP.
  if (production) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'database unavailable' });
  });
  app.use('/api/auth', authRoutes({ jwtSecret, secureCookies: production, authRateLimit }));
  app.use('/api/products', requireAuth(jwtSecret), productRoutes);
  app.get('/api/dashboard', requireAuth(jwtSecret), async (req, res) => {
    res.json(await getDashboard(req.userId));
  });
  app.use('/api', notFoundHandler);

  if (production) {
    app.use(express.static(clientDist));
    // Any other GET is a client-side route, so let React Router handle it.
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

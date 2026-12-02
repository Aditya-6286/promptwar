import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { aiRouter } from './routes/ai.js';
import { healthRouter } from './routes/health.js';
import { studentRouter } from './routes/student.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  app.use(
    cors({
      origin: env.isProduction ? true : env.clientOrigin,
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '1mb' }));

  const aiRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many AI requests. Please pause briefly and try again.',
      code: 'RATE_LIMITED',
    },
  });

  app.use('/api/health', healthRouter);
  app.use('/api/ai', aiRateLimiter, aiRouter);
  app.use('/api', studentRouter);

  // Serve built Vite SPA in production or when client/dist exists
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { AppError, errorHandler } from './middleware/errorHandler.js';
import { aiRouter } from './routes/ai.js';
import { guestRouter } from './routes/guest.js';
import { healthRouter } from './routes/health.js';
import { studentRouter } from './routes/student.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createTimeoutMiddleware(ms: number) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const timer = setTimeout(() => {
      if (!res.headersSent) {
        next(new AppError('Request timed out', 504, 'REQUEST_TIMEOUT'));
      }
    }, ms);
    res.on('finish', () => clearTimeout(timer));
    res.on('close', () => clearTimeout(timer));
    next();
  };
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    }),
  );

  // Safe CORS allowlist scoped to /api routes: allows same-origin requests, configured CLIENT_ORIGIN list,
  // and dev localhost origins (excluding static SPA assets which browsers load with crossorigin tags).
  app.use('/api', (req, res, next) => {
    const requestHost = req.get('host');
    const requestProto = req.protocol || 'https';
    const expectedSameOrigin = requestHost ? `${requestProto}://${requestHost}` : '';
    const expectedHttpsSameOrigin = requestHost ? `https://${requestHost}` : '';

    return cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (
          expectedSameOrigin &&
          (origin === expectedSameOrigin || origin === expectedHttpsSameOrigin)
        ) {
          callback(null, true);
          return;
        }
        if (env.clientOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        if (
          !env.isProduction &&
          (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))
        ) {
          callback(null, true);
          return;
        }
        callback(new AppError('Origin not allowed by CORS policy', 403, 'CORS_FORBIDDEN'));
      },
      credentials: true,
    })(req, res, next);
  });

  // Safe structured request logger (never logs Authorization headers, tokens, or payloads)
  if (process.env.NODE_ENV !== 'test' && process.env.VITEST !== 'true') {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        if (req.path.startsWith('/api')) {
          const ms = Date.now() - start;
          console.log(`[API] ${req.method} ${req.path} ${res.statusCode} ${ms}ms`);
        }
      });
      next();
    });
  }

  app.use(express.json({ limit: '512kb' }));

  const generalApiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many API requests. Please slow down and try again.',
      code: 'RATE_LIMITED',
    },
  });

  const aiRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many AI requests. Please pause briefly and try again.',
      code: 'RATE_LIMITED',
    },
  });

  const guestSessionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many guest sessions created. Please pause briefly and try again.',
      code: 'RATE_LIMITED',
    },
  });

  app.use('/api/health', healthRouter);
  app.use('/api/guest', guestSessionLimiter, guestRouter);
  app.use('/api/ai', generalApiLimiter, aiRateLimiter, createTimeoutMiddleware(env.aiTimeoutMs + 5000), aiRouter);
  app.use('/api', generalApiLimiter, createTimeoutMiddleware(env.apiTimeoutMs), studentRouter);

  // Explicit JSON 404 for unknown API paths
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'API endpoint not found',
      code: 'NOT_FOUND',
    });
  });

  // Serve built Vite SPA in production or when client/dist exists
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(
      express.static(clientDistPath, {
        maxAge: '1h',
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        service: 'careerpilot-ai-api',
        status: 'ok',
        health: '/api/health',
      });
    });
  }

  app.use(errorHandler);
  return app;
}

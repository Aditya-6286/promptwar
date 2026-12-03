import { Router } from 'express';
import { env } from '../config/env.js';
import {
  getFirebaseInitError,
  isFirebaseAdminConfigured,
  isUsingFirebaseEmulators,
} from '../config/firebase.js';

export const healthRouter = Router();

function buildHealthPayload() {
  const firebaseConfigured = isFirebaseAdminConfigured();
  const geminiConfigured = Boolean(env.geminiApiKey);
  const usingEmulators = isUsingFirebaseEmulators();
  const rawFbError = getFirebaseInitError();

  return {
    status: 'ok',
    service: 'careerpilot-ai-api',
    timestamp: new Date().toISOString(),
    environment: env.nodeEnv,
    checks: {
      gemini: geminiConfigured ? 'configured' : 'unconfigured',
      firebase: firebaseConfigured
        ? usingEmulators
          ? 'emulator'
          : 'configured'
        : env.allowLocalDevMode
          ? 'local_dev_fallback'
          : 'unconfigured',
      firebaseError:
        rawFbError && env.isProduction
          ? 'Firebase Admin initialization failed (inspect server logs).'
          : rawFbError,
    },
  };
}

// Liveness endpoint (for Cloud Run container startup & health checks)
healthRouter.get('/', (_req, res) => {
  res.json(buildHealthPayload());
});

// Readiness endpoint (verifies database & AI readiness for traffic)
healthRouter.get('/ready', (_req, res) => {
  const payload = buildHealthPayload();
  const dbReady = isFirebaseAdminConfigured() || env.allowLocalDevMode;
  const aiReady = Boolean(env.geminiApiKey);

  if (!dbReady || (env.isProduction && !aiReady)) {
    res.status(503).json({
      ...payload,
      status: 'degraded',
      ready: false,
    });
    return;
  }

  res.json({
    ...payload,
    ready: true,
  });
});

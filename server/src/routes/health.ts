import { Router } from 'express';
import { env } from '../config/env.js';
import { getFirebaseInitError, isFirebaseAdminConfigured } from '../config/firebase.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'careerpilot-ai-api',
    timestamp: new Date().toISOString(),
    environment: env.nodeEnv,
    checks: {
      gemini: env.geminiApiKey ? 'configured' : 'unconfigured',
      firebase: isFirebaseAdminConfigured()
        ? 'configured'
        : env.allowLocalDevMode
          ? 'local_dev_fallback'
          : 'unconfigured',
      firebaseError: getFirebaseInitError(),
    },
  });
});

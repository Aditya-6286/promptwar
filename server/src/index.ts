import { createApp } from './app.js';
import { env } from './config/env.js';
import { isFirebaseAdminConfigured } from './config/firebase.js';

const app = createApp();

if (env.isProduction) {
  if (!isFirebaseAdminConfigured()) {
    console.warn(
      '[CareerPilot AI] WARNING: Firebase Admin is not configured in production mode. Protected endpoints will return 503 until configured.',
    );
  }
  if (!env.geminiApiKey) {
    console.warn(
      '[CareerPilot AI] WARNING: GEMINI_API_KEY is not set in production mode. AI endpoints will return 503 until configured.',
    );
  }
}

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(
    `[CareerPilot AI] API server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`,
  );
});

server.requestTimeout = Math.max(env.aiTimeoutMs + 10000, 65000);
server.keepAliveTimeout = 65000;

function shutdown(signal: string) {
  console.log(`[CareerPilot AI] Received ${signal}. Shutting down gracefully...`);
  server.close((err) => {
    if (err) {
      console.error('[CareerPilot AI] Error during shutdown:', err.message);
      process.exit(1);
    }
    console.log('[CareerPilot AI] HTTP server closed cleanly.');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[CareerPilot AI] Forced shutdown after timeout.');
    process.exit(1);
  }, 8000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

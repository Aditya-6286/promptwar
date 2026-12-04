import dotenv from 'dotenv';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../');

const isUnitTestRuntime =
  process.env.VITEST === 'true' || process.env.NODE_ENV === 'test';

// Load from repo root first, then workspace cwd if distinct (skip in unit tests to keep tests isolated from local .env secrets)
if (!isUnitTestRuntime) {
  dotenv.config({ path: path.resolve(repoRoot, '.env') });
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
  dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
}

function resolveCredentialPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('~/')) {
    return path.join(os.homedir(), trimmed.slice(2));
  }
  if (!path.isAbsolute(trimmed)) {
    return path.resolve(repoRoot, trimmed);
  }
  return trimmed;
}

export interface AppEnv {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  clientOrigins: string[];
  geminiApiKey: string;
  geminiModel: string;
  geminiThinkingBudget: number;
  aiTimeoutMs: number;
  apiTimeoutMs: number;
  firebaseProjectId: string;
  googleApplicationCredentials: string;
  firebaseServiceAccountJson: string;
  firestoreEmulatorHost: string;
  firebaseAuthEmulatorHost: string;
  allowLocalDevMode: boolean;
  guestSessionSecret: string;
}

export function loadEnv(): AppEnv {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const rawOrigin = process.env.CLIENT_ORIGIN ?? (isProduction ? '' : 'http://localhost:5173');
  const clientOrigins = rawOrigin
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const googleApplicationCredentials = resolveCredentialPath(
    process.env.GOOGLE_APPLICATION_CREDENTIALS || '',
  );
  if (googleApplicationCredentials) {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = googleApplicationCredentials;
  }

  const rawPort = Number(process.env.PORT || 8080);
  const rawAiTimeout = Number(process.env.AI_TIMEOUT_MS || 90000);
  const rawApiTimeout = Number(process.env.API_TIMEOUT_MS || 15000);
  const rawThinkingBudget = Number(process.env.GEMINI_THINKING_BUDGET ?? 0);

  return {
    port: Number.isFinite(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 8080,
    nodeEnv,
    isProduction,
    clientOrigins,
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    geminiThinkingBudget: Number.isFinite(rawThinkingBudget) ? rawThinkingBudget : 0,
    aiTimeoutMs:
      Number.isFinite(rawAiTimeout) && rawAiTimeout >= 5000 ? rawAiTimeout : 90000,
    apiTimeoutMs:
      Number.isFinite(rawApiTimeout) && rawApiTimeout >= 1000 ? rawApiTimeout : 15000,
    firebaseProjectId:
      (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
    googleApplicationCredentials,
    firebaseServiceAccountJson: (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim(),
    firestoreEmulatorHost: (process.env.FIRESTORE_EMULATOR_HOST || '').trim(),
    firebaseAuthEmulatorHost: (process.env.FIREBASE_AUTH_EMULATOR_HOST || '').trim(),
    allowLocalDevMode:
      !isProduction && process.env.ALLOW_LOCAL_DEV_MODE === 'true',
    guestSessionSecret: (process.env.GUEST_SESSION_SECRET || '').trim(),
  };
}

export function validateStartupEnv(config: AppEnv): string[] {
  const warnings: string[] = [];
  if (!config.geminiApiKey) {
    warnings.push('GEMINI_API_KEY is missing; AI endpoints will return 503 GEMINI_UNCONFIGURED.');
  }
  if (!config.geminiModel) {
    warnings.push('GEMINI_MODEL is empty; set GEMINI_MODEL (e.g., gemini-3.5-flash-lite).');
  }
  if (!config.firebaseProjectId) {
    warnings.push('FIREBASE_PROJECT_ID is not set; project matching checks may be skipped.');
  }
  if (config.isProduction && config.clientOrigins.length === 0) {
    warnings.push('CLIENT_ORIGIN is empty in production; only same-origin browser requests will succeed.');
  }
  if (config.isProduction && process.env.ALLOW_LOCAL_DEV_MODE === 'true') {
    warnings.push('ALLOW_LOCAL_DEV_MODE is ignored and forced false in production mode.');
  }
  if (config.isProduction && (config.firestoreEmulatorHost || config.firebaseAuthEmulatorHost)) {
    warnings.push('Firebase emulator host variables are ignored in production mode.');
  }
  return warnings;
}

export const env = loadEnv();

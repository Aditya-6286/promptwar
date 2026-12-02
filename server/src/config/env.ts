import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

export interface AppEnv {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  clientOrigins: string[];
  geminiApiKey: string;
  geminiModel: string;
  aiTimeoutMs: number;
  apiTimeoutMs: number;
  firebaseProjectId: string;
  firebaseServiceAccountJson: string;
  firestoreEmulatorHost: string;
  firebaseAuthEmulatorHost: string;
  allowLocalDevMode: boolean;
}

export function loadEnv(): AppEnv {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const rawOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const clientOrigins = rawOrigin
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    port: Number(process.env.PORT || 8080),
    nodeEnv,
    isProduction,
    clientOrigins,
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS || 50000),
    apiTimeoutMs: Number(process.env.API_TIMEOUT_MS || 15000),
    firebaseProjectId:
      process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '',
    firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',
    firestoreEmulatorHost: process.env.FIRESTORE_EMULATOR_HOST || '',
    firebaseAuthEmulatorHost: process.env.FIREBASE_AUTH_EMULATOR_HOST || '',
    allowLocalDevMode:
      !isProduction && process.env.ALLOW_LOCAL_DEV_MODE === 'true',
  };
}

export const env = loadEnv();

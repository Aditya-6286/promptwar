import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

export interface AppEnv {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  clientOrigin: string;
  geminiApiKey: string;
  geminiModel: string;
  firebaseProjectId: string;
  firebaseServiceAccountJson: string;
  allowLocalDevMode: boolean;
}

export function loadEnv(): AppEnv {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  return {
    port: Number(process.env.PORT || 8080),
    nodeEnv,
    isProduction,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    firebaseProjectId:
      process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '',
    firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',
    allowLocalDevMode:
      !isProduction && process.env.ALLOW_LOCAL_DEV_MODE === 'true',
  };
}

export const env = loadEnv();

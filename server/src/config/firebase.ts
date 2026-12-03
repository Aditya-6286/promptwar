import fs from 'node:fs';
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { env, loadEnv, type AppEnv } from './env.js';

let initialized = false;
let initError: string | null = null;
let firebaseApp: App | null = null;
let firestoreConfigured = false;

type ServiceAccountWithProject = ServiceAccount & {
  project_id?: string;
};

function parseAndValidateServiceAccount(
  rawJson: string,
  expectedProjectId: string,
): ServiceAccountWithProject {
  const parsed = JSON.parse(rawJson) as ServiceAccountWithProject;
  const credProjectId = parsed.projectId || parsed.project_id || '';
  if (!credProjectId) {
    throw new Error('Service account JSON is missing project_id.');
  }
  if (expectedProjectId && credProjectId !== expectedProjectId) {
    throw new Error(
      `Firebase project mismatch: credential belongs to "${credProjectId}" but FIREBASE_PROJECT_ID is "${expectedProjectId}".`,
    );
  }
  return parsed;
}

export function initFirebaseAdmin(config: AppEnv = env): void {
  if (getApps().length > 0) {
    firebaseApp = getApps()[0] ?? null;
    initialized = true;
    initError = null;
    return;
  }

  initialized = false;
  initError = null;
  firebaseApp = null;

  try {
    if (config.firebaseServiceAccountJson) {
      const parsed = parseAndValidateServiceAccount(
        config.firebaseServiceAccountJson,
        config.firebaseProjectId,
      );
      const projectId = config.firebaseProjectId || parsed.projectId || parsed.project_id;
      firebaseApp = initializeApp({
        credential: cert(parsed),
        ...(projectId ? { projectId } : {}),
      });
      initialized = true;
      return;
    }

    if (config.googleApplicationCredentials) {
      if (!fs.existsSync(config.googleApplicationCredentials)) {
        initError =
          'GOOGLE_APPLICATION_CREDENTIALS file was not found at the configured path.';
        return;
      }
      const rawFile = fs.readFileSync(config.googleApplicationCredentials, 'utf8');
      const parsed = parseAndValidateServiceAccount(rawFile, config.firebaseProjectId);
      const projectId = config.firebaseProjectId || parsed.projectId || parsed.project_id;
      firebaseApp = initializeApp({
        credential: cert(parsed),
        ...(projectId ? { projectId } : {}),
      });
      initialized = true;
      return;
    }

    if (process.env.K_SERVICE) {
      firebaseApp = initializeApp({
        credential: applicationDefault(),
        ...(config.firebaseProjectId ? { projectId: config.firebaseProjectId } : {}),
      });
      initialized = true;
      return;
    }

    // Support Firebase Emulator Suite cleanly in local/CI testing
    if (!config.isProduction && (config.firestoreEmulatorHost || config.firebaseAuthEmulatorHost)) {
      firebaseApp = initializeApp({
        projectId: config.firebaseProjectId || 'careerpilot-emulator',
      });
      initialized = true;
      return;
    }

    if (config.firebaseProjectId && config.isProduction) {
      firebaseApp = initializeApp({
        credential: applicationDefault(),
        projectId: config.firebaseProjectId,
      });
      initialized = true;
      return;
    }

    initError =
      'Firebase Admin credentials not configured. Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_JSON.';
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Failed to initialize Firebase Admin';
  }
}

initFirebaseAdmin(loadEnv());

export function isFirebaseAdminConfigured(): boolean {
  return initialized && (firebaseApp !== null || getApps().length > 0);
}

export function isUsingFirebaseEmulators(): boolean {
  return !env.isProduction && Boolean(env.firestoreEmulatorHost || env.firebaseAuthEmulatorHost);
}

export function getFirebaseInitError(): string | null {
  return initError;
}

export function getFirestoreDb(): Firestore | null {
  if (!isFirebaseAdminConfigured()) return null;
  const db = getFirestore();
  if (!firestoreConfigured) {
    db.settings({ ignoreUndefinedProperties: true });
    firestoreConfigured = true;
  }
  return db;
}

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseAdminConfigured()) return null;
  return getAuth();
}

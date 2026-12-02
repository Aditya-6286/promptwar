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
import { env } from './env.js';

let initialized = false;
let initError: string | null = null;
let firebaseApp: App | null = null;

function initFirebaseAdmin(): void {
  if (initialized || getApps().length > 0) {
    firebaseApp = getApps()[0] ?? null;
    initialized = true;
    return;
  }

  try {
    if (env.firebaseServiceAccountJson) {
      const parsed = JSON.parse(env.firebaseServiceAccountJson) as ServiceAccount;
      firebaseApp = initializeApp({
        credential: cert(parsed),
        projectId: env.firebaseProjectId || parsed.projectId,
      });
      initialized = true;
      return;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
      firebaseApp = initializeApp({
        credential: applicationDefault(),
        ...(env.firebaseProjectId ? { projectId: env.firebaseProjectId } : {}),
      });
      initialized = true;
      return;
    }

    // Support Firebase Emulator Suite cleanly in local/CI testing
    if (!env.isProduction && (env.firestoreEmulatorHost || env.firebaseAuthEmulatorHost)) {
      firebaseApp = initializeApp({
        projectId: env.firebaseProjectId || 'careerpilot-emulator',
      });
      initialized = true;
      return;
    }

    if (env.firebaseProjectId && env.isProduction) {
      firebaseApp = initializeApp({
        credential: applicationDefault(),
        projectId: env.firebaseProjectId,
      });
      initialized = true;
      return;
    }

    initError = 'Firebase Admin credentials not configured';
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Failed to initialize Firebase Admin';
  }
}

initFirebaseAdmin();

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
  return getFirestore();
}

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseAdminConfigured()) return null;
  return getAuth();
}

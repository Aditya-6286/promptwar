import admin from 'firebase-admin';
import type { Firestore } from 'firebase-admin/firestore';
import type { Auth } from 'firebase-admin/auth';
import { env } from './env.js';

let initialized = false;
let initError: string | null = null;

function initFirebaseAdmin(): void {
  if (initialized || admin.apps.length > 0) {
    initialized = true;
    return;
  }

  try {
    if (env.firebaseServiceAccountJson) {
      const parsed = JSON.parse(env.firebaseServiceAccountJson) as admin.ServiceAccount;
      admin.initializeApp({
        credential: admin.credential.cert(parsed),
        projectId: env.firebaseProjectId || parsed.projectId,
      });
      initialized = true;
      return;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        ...(env.firebaseProjectId ? { projectId: env.firebaseProjectId } : {}),
      });
      initialized = true;
      return;
    }

    if (env.firebaseProjectId) {
      admin.initializeApp({
        projectId: env.firebaseProjectId,
      });
      initialized = true;
      return;
    }

    initError = 'Firebase credentials not configured';
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Failed to initialize Firebase Admin';
  }
}

initFirebaseAdmin();

export function isFirebaseAdminConfigured(): boolean {
  return initialized && admin.apps.length > 0;
}

export function getFirebaseInitError(): string | null {
  return initError;
}

export function getFirestoreDb(): Firestore | null {
  if (!isFirebaseAdminConfigured()) return null;
  return admin.firestore();
}

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseAdminConfigured()) return null;
  return admin.auth();
}

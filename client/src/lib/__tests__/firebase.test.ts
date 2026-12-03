import { deleteApp, getApps } from 'firebase/app';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function clearFirebaseApps() {
  await Promise.all(getApps().map((existing) => deleteApp(existing)));
}

describe('Firebase Web client initialization', () => {
  beforeEach(async () => {
    vi.resetModules();
    await clearFirebaseApps();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await clearFirebaseApps();
  });

  it('stays unconfigured safely when VITE_FIREBASE_* variables are missing', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', '');
    vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', '');
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', '');

    const mod = await import('../firebase');
    expect(mod.isFirebaseConfigured).toBe(false);
    expect(mod.app).toBeNull();
    expect(mod.auth).toBeNull();
    expect(mod.firestore).toBeNull();
  });

  it('initializes Firebase App, Auth, and Firestore cleanly when synthetic VITE_FIREBASE_* env vars are provided', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', 'synthetic-test-web-api-key');
    vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'synthetic-test-app.firebaseapp.com');
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'synthetic-test-app');
    vi.stubEnv('VITE_FIREBASE_STORAGE_BUCKET', 'synthetic-test-app.firebasestorage.app');
    vi.stubEnv('VITE_FIREBASE_MESSAGING_SENDER_ID', '123456789000');
    vi.stubEnv('VITE_FIREBASE_APP_ID', '1:123456789000:web:synthetic123');
    vi.stubEnv('VITE_FIREBASE_MEASUREMENT_ID', '');

    const mod = await import('../firebase');
    expect(mod.isFirebaseConfigured).toBe(true);
    expect(mod.app).not.toBeNull();
    expect(mod.auth).not.toBeNull();
    expect(mod.firestore).not.toBeNull();
    expect(mod.app?.options.projectId).toBe('synthetic-test-app');
    expect(mod.app?.options.authDomain).toBe('synthetic-test-app.firebaseapp.com');
  });
});

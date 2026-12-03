import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadEnv } from '../config/env.js';
import {
  getFirebaseInitError,
  initFirebaseAdmin,
  isFirebaseAdminConfigured,
} from '../config/firebase.js';

describe('Firebase Admin Configuration & Onboarding Auth Regression Tests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 503 AUTH_UNCONFIGURED on PUT /api/profile when Bearer token is sent without Firebase Admin credentials', async () => {
    const { createApp } = await import('../app.js');
    const app = createApp();

    expect(isFirebaseAdminConfigured()).toBe(false);

    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', 'Bearer test-firebase-id-token')
      .send({ name: 'Student' });

    expect(res.status).toBe(503);
    expect(res.body.code).toBe('AUTH_UNCONFIGURED');
    expect(res.body.error).toBe('Authentication service is not configured on the server.');
  });

  it('reports a clear non-secret error when GOOGLE_APPLICATION_CREDENTIALS points to a missing file', () => {
    const base = loadEnv();
    initFirebaseAdmin({
      ...base,
      isProduction: false,
      firebaseProjectId: 'careerpilot-ai-71aaf',
      firebaseServiceAccountJson: '',
      googleApplicationCredentials: '/nonexistent/path/to/sa.json',
      firestoreEmulatorHost: '',
      firebaseAuthEmulatorHost: '',
    });

    expect(isFirebaseAdminConfigured()).toBe(false);
    expect(getFirebaseInitError()).toContain('GOOGLE_APPLICATION_CREDENTIALS file was not found');
  });

  it('rejects mismatched service-account project_id against FIREBASE_PROJECT_ID', () => {
    const tmpFile = path.join(os.tmpdir(), `cp-mismatch-${Date.now()}.json`);
    fs.writeFileSync(
      tmpFile,
      JSON.stringify({
        type: 'service_account',
        project_id: 'different-project-123',
        private_key: 'not-a-real-key',
        client_email: 'test@different-project-123.iam.gserviceaccount.com',
      }),
    );

    try {
      const base = loadEnv();
      initFirebaseAdmin({
        ...base,
        isProduction: false,
        firebaseProjectId: 'careerpilot-ai-71aaf',
        firebaseServiceAccountJson: '',
        googleApplicationCredentials: tmpFile,
        firestoreEmulatorHost: '',
        firebaseAuthEmulatorHost: '',
      });

      expect(isFirebaseAdminConfigured()).toBe(false);
      expect(getFirebaseInitError()).toContain('Firebase project mismatch');
    } finally {
      fs.unlinkSync(tmpFile);
    }
  });

  it('verifies Bearer token (mocked Firebase Admin verifyIdToken) and persists onboarding profile under decoded uid', async () => {
    vi.resetModules();
    process.env.NODE_ENV = 'test';
    process.env.ALLOW_LOCAL_DEV_MODE = 'true';

    const fbMod = await import('../config/firebase.js');
    vi.spyOn(fbMod, 'isFirebaseAdminConfigured').mockReturnValue(true);
    vi.spyOn(fbMod, 'getFirebaseAuth').mockReturnValue({
      verifyIdToken: vi.fn().mockResolvedValue({
        uid: 'firebase-uid-real-123',
        email: 'verified.student@university.edu',
      }),
    } as unknown as ReturnType<typeof fbMod.getFirebaseAuth>);

    const { createApp } = await import('../app.js');
    const app = createApp();

    const saveRes = await request(app)
      .put('/api/profile')
      .set('Authorization', 'Bearer mock-valid-id-token')
      .send({
        uid: 'attacker-spoofed-uid', // Must be ignored in favor of decoded.uid
        name: 'Verified Student',
        email: 'verified.student@university.edu',
        college: 'National Institute of Tech',
        degree: 'B.Tech / B.E.',
        department: 'Computer Science',
        academicYear: '3rd Year',
        graduationYear: '2027',
        careerInterests: ['AI'],
        preferredJobRoles: ['Software Developer'],
        targetCareerRole: 'Software Developer',
        careerAmbitions: 'Ship reliable systems',
        existingSkills: [{ name: 'TypeScript', level: 'intermediate' }],
        experienceLevel: 'some_projects',
        preferredIndustries: ['SaaS'],
        learningPreferences: ['Projects'],
        availableStudyHoursPerWeek: 10,
        preferredLearningResources: ['Docs'],
        existingCertifications: [],
        previousProjects: [],
        onboardingCompleted: true,
      });

    expect(saveRes.status).toBe(200);
    expect(saveRes.body.profile.uid).toBe('firebase-uid-real-123');
    expect(saveRes.body.profile.onboardingCompleted).toBe(true);

    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', 'Bearer mock-valid-id-token');

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.profile.uid).toBe('firebase-uid-real-123');
    expect(dashRes.body.profile.name).toBe('Verified Student');
  });
});

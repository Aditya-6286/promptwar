import crypto from 'node:crypto';
import request from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.ALLOW_LOCAL_DEV_MODE = 'true';

let app: ReturnType<Awaited<typeof import('../app.js')>['createApp']>;
let guestWorkspaceStore: Awaited<typeof import('../services/guestDemoData.js')>['guestWorkspaceStore'];
let issueGuestSession: Awaited<typeof import('../services/guestSession.js')>['issueGuestSession'];
let verifyGuestToken: Awaited<typeof import('../services/guestSession.js')>['verifyGuestToken'];

beforeAll(async () => {
  const [appMod, demoMod, sessMod] = await Promise.all([
    import('../app.js'),
    import('../services/guestDemoData.js'),
    import('../services/guestSession.js'),
  ]);
  app = appMod.createApp();
  guestWorkspaceStore = demoMod.guestWorkspaceStore;
  issueGuestSession = sessMod.issueGuestSession;
  verifyGuestToken = sessMod.verifyGuestToken;
});

describe('Guest Judge Session Security & Isolation', () => {
  it('issues valid HMAC-signed guest tokens and rejects tampered, expired, or non-guest UIDs', () => {
    const secret = 'test-guest-hmac-secret-value';
    const session = issueGuestSession(secret);
    expect(session.guestId).toMatch(/^guest_[a-f0-9]{24}$/);
    expect(verifyGuestToken(session.token, secret)).toEqual({ uid: session.guestId });

    // Tampered signature rejected
    const [gid, exp, sig] = session.token.split('.');
    const badSig = (sig[0] === 'a' ? 'b' : 'a') + sig.slice(1);
    expect(verifyGuestToken(`${gid}.${exp}.${badSig}`, secret)).toBeNull();

    // Wrong signing secret rejected
    expect(verifyGuestToken(session.token, 'different-secret')).toBeNull();

    // Non-guest Firebase UID attempt rejected even if signed with matching HMAC structure
    const fakeUid = 'real_firebase_uid_12345';
    const fakeKey = crypto
      .createHmac('sha256', secret)
      .update('careerpilot:guest-session:v1')
      .digest();
    const fakeSig = crypto
      .createHmac('sha256', fakeKey)
      .update(`${fakeUid}.${exp}`)
      .digest('hex');
    expect(verifyGuestToken(`${fakeUid}.${exp}.${fakeSig}`, secret)).toBeNull();

    // Expired token rejected
    const pastExp = Date.now() - 5000;
    const expiredSig = crypto
      .createHmac('sha256', fakeKey)
      .update(`${gid}.${pastExp}`)
      .digest('hex');
    expect(verifyGuestToken(`${gid}.${pastExp}.${expiredSig}`, secret)).toBeNull();
  });

  it('provisions isolated pre-seeded guest workspaces, blocks cross-guest access, and recovers after store clear', async () => {
    const s1 = await request(app).post('/api/guest/session');
    const s2 = await request(app).post('/api/guest/session');
    expect(s1.status).toBe(201);
    expect(s2.status).toBe(201);
    expect(s1.body.guestId).not.toBe(s2.body.guestId);

    // Guest 1 immediately gets rich pre-seeded demo workspace without login
    const dash1 = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Guest ${s1.body.token}`);
    expect(dash1.status).toBe(200);
    expect(dash1.body.profile.onboardingCompleted).toBe(true);
    expect(dash1.body.savedCareerPaths.length).toBeGreaterThanOrEqual(3);
    expect(dash1.body.latestAssessment).not.toBeNull();
    expect(dash1.body.roadmap).not.toBeNull();
    expect(dash1.body.allTasks.length).toBe(30);
    expect(dash1.body.projects.length).toBeGreaterThanOrEqual(1);

    // Guest 1 creates a project and Guest 2 cannot view, modify, or delete it
    const projCreate = await request(app)
      .post('/api/projects')
      .set('Authorization', `Guest ${s1.body.token}`)
      .send({
        title: 'Guest 1 Private Demo Idea',
        difficulty: 'Beginner',
        problemStatement: 'Verify cross-guest isolation on projects.',
        description: 'Ensures Guest B cannot read or mutate Guest A projects.',
      });
    expect(projCreate.status).toBe(201);

    const g2Patch = await request(app)
      .patch(`/api/projects/${projCreate.body.project.id}`)
      .set('Authorization', `Guest ${s2.body.token}`)
      .send({ status: 'completed' });
    expect(g2Patch.status).toBe(404);

    // Simulate Cloud Run cold container restart: clearing in-memory guest store auto-reseeds valid token
    guestWorkspaceStore.clearAll();
    const afterRestartDash = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Guest ${s1.body.token}`);
    expect(afterRestartDash.status).toBe(200);
    expect(afterRestartDash.body.profile.onboardingCompleted).toBe(true);

    // Mutate Guest 1 profile, then reset via POST /api/guest/reset cleanly
    await request(app)
      .put('/api/profile')
      .set('Authorization', `Guest ${s1.body.token}`)
      .send({
        ...afterRestartDash.body.profile,
        targetCareerRole: 'Data Analyst',
      });
    const resetRes = await request(app)
      .post('/api/guest/reset')
      .set('Authorization', `Guest ${s1.body.token}`);
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.ok).toBe(true);

    const afterReset = await request(app)
      .get('/api/profile')
      .set('Authorization', `Guest ${s1.body.token}`);
    expect(afterReset.body.profile.targetCareerRole).toBe('AI/ML Engineer');

    // Dev/authenticated user cannot call guest reset
    const devReset = await request(app)
      .post('/api/guest/reset')
      .set('x-dev-uid', 'student-dev-1');
    expect(devReset.status).toBe(403);
    expect(devReset.body.code).toBe('FORBIDDEN');
  });

  it('enforces guest auth cleanly in NODE_ENV=production while blocking x-dev-uid and invalid Guest tokens', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevOrigin = process.env.CLIENT_ORIGIN;
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_ORIGIN = 'https://careerpilot-demo.run.app';
    vi.resetModules();

    const { createApp } = await import('../app.js');
    const prodApp = createApp();

    // Production blocks x-dev-uid spoofing completely
    const devSpoof = await request(prodApp)
      .get('/api/dashboard')
      .set('x-dev-uid', 'victim-user-uid');
    expect(devSpoof.status).toBe(401);
    expect(devSpoof.body.code).toBe('UNAUTHORIZED');

    // Production blocks forged/invalid Guest tokens
    const badGuest = await request(prodApp)
      .get('/api/dashboard')
      .set('Authorization', 'Guest forged.9999999999999.0000');
    expect(badGuest.status).toBe(401);
    expect(badGuest.body.code).toBe('INVALID_TOKEN');

    // Legitimate guest session works in production without Firebase credentials
    const guestInit = await request(prodApp).post('/api/guest/session');
    expect(guestInit.status).toBe(201);

    const guestDash = await request(prodApp)
      .get('/api/dashboard')
      .set('Authorization', `Guest ${guestInit.body.token}`);
    expect(guestDash.status).toBe(200);
    expect(guestDash.body.profile.onboardingCompleted).toBe(true);

    if (prevEnv !== undefined) process.env.NODE_ENV = prevEnv;
    if (prevOrigin !== undefined) process.env.CLIENT_ORIGIN = prevOrigin;
    else delete process.env.CLIENT_ORIGIN;
    vi.resetModules();
  });
});

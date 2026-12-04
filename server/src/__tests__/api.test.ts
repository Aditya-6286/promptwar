import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.ALLOW_LOCAL_DEV_MODE = 'true';

let app: ReturnType<Awaited<typeof import('../app.js')>['createApp']>;

beforeAll(async () => {
  const mod = await import('../app.js');
  app = mod.createApp();
});

describe('CareerPilot AI API Endpoints & Security', () => {
  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('careerpilot-ai-api');
  });

  it('GET /api/careers/catalog returns all Tech, Business, and Other career categories', async () => {
    const res = await request(app).get('/api/careers/catalog');
    expect(res.status).toBe(200);
    expect(res.body.careers.length).toBeGreaterThanOrEqual(19);
  });

  it('rejects unauthenticated requests to private student routes', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('saves profile, isolates records per student uid, and validates payloads', async () => {
    const invalidRes = await request(app)
      .put('/api/profile')
      .set('x-dev-uid', 'student-a')
      .send({ name: '' });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.code).toBe('VALIDATION_ERROR');

    const validProfile = {
      name: 'Priya Nair',
      email: 'priya@college.edu',
      college: 'State Arts & Commerce College',
      degree: 'B.Com',
      department: 'Finance',
      academicYear: 'Final Year',
      graduationYear: '2027',
      careerInterests: ['Financial Analysis', 'Business Strategy'],
      preferredJobRoles: ['Financial Analyst'],
      targetCareerRole: 'Financial Analyst',
      careerAmbitions: 'Work in corporate finance and FP&A',
      existingSkills: [{ name: 'Excel', level: 'intermediate' }],
      experienceLevel: 'internship_exp',
      preferredIndustries: ['Banking', 'FinTech'],
      learningPreferences: ['Case Studies'],
      availableStudyHoursPerWeek: 10,
      preferredLearningResources: ['Coursera'],
      existingCertifications: ['Bloomberg Market Concepts'],
      previousProjects: ['DCF Valuation Case'],
      onboardingCompleted: true,
    };

    const putRes = await request(app)
      .put('/api/profile')
      .set('x-dev-uid', 'student-a')
      .send(validProfile);
    expect(putRes.status).toBe(200);
    expect(putRes.body.profile.name).toBe('Priya Nair');

    // Student B cannot see Student A profile
    const studentBRes = await request(app)
      .get('/api/profile')
      .set('x-dev-uid', 'student-b');
    expect(studentBRes.status).toBe(200);
    expect(studentBRes.body.profile).toBeNull();

    // Student A creates a project and tracks an opportunity application
    const projRes = await request(app)
      .post('/api/projects')
      .set('x-dev-uid', 'student-a')
      .send({
        title: 'SaaS Financial Model',
        difficulty: 'Intermediate',
        problemStatement: 'Evaluate unit economics of B2B SaaS startups',
        description: '3-statement DCF and sensitivity model in Excel',
        requiredSkills: ['Excel', 'Accounting'],
        techStack: ['Excel', 'Power BI'],
      });
    expect(projRes.status).toBe(201);

    // Student B cannot modify Student A's project
    const forbiddenPatch = await request(app)
      .patch(`/api/projects/${projRes.body.project.id}`)
      .set('x-dev-uid', 'student-b')
      .send({ status: 'completed' });
    expect(forbiddenPatch.status).toBe(404);

    // Student A dashboard reflects saved data
    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('x-dev-uid', 'student-a');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.profile.name).toBe('Priya Nair');
    expect(dashRes.body.projects).toHaveLength(1);

    // Student B cannot delete Student A's project
    const forbiddenDelete = await request(app)
      .delete(`/api/projects/${projRes.body.project.id}`)
      .set('x-dev-uid', 'student-b');
    expect(forbiddenDelete.status).toBe(404);

    // Student A creates, updates, and deletes an opportunity application
    const appCreate = await request(app)
      .post('/api/applications')
      .set('x-dev-uid', 'student-a')
      .send({
        opportunityId: 'opp-gsoc',
        opportunityTitle: 'Google Summer of Code (GSoC)',
        organisation: 'Google Open Source',
        deadline: 'Annual cycle',
        applicationLink: 'https://summerofcode.withgoogle.com/',
        status: 'saved',
        reminderDate: '2027-02-01',
      });
    expect(appCreate.status).toBe(201);

    // Student B cannot update Student A's application
    const forbiddenAppPatch = await request(app)
      .patch(`/api/applications/${appCreate.body.application.id}`)
      .set('x-dev-uid', 'student-b')
      .send({ status: 'applied' });
    expect(forbiddenAppPatch.status).toBe(404);

    // Notifications created by reminder can be listed and marked read
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('x-dev-uid', 'student-a');
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.notifications.length).toBeGreaterThanOrEqual(1);

    const readAllRes = await request(app)
      .post('/api/notifications/read-all')
      .set('x-dev-uid', 'student-a');
    expect(readAllRes.status).toBe(200);

    // Student A deletes project and application cleanly
    const delProj = await request(app)
      .delete(`/api/projects/${projRes.body.project.id}`)
      .set('x-dev-uid', 'student-a');
    expect(delProj.status).toBe(200);

    const delApp = await request(app)
      .delete(`/api/applications/${appCreate.body.application.id}`)
      .set('x-dev-uid', 'student-a');
    expect(delApp.status).toBe(200);
  });

  it('persists preferences, opportunities, roadmaps, and enforces UID isolation across all endpoints', async () => {
    const prefsRes = await request(app)
      .put('/api/settings/preferences')
      .set('x-dev-uid', 'student-a')
      .send({ compactDashboard: true, emailDeadlineReminders: false });
    expect(prefsRes.status).toBe(200);
    expect(prefsRes.body.account.preferences.compactDashboard).toBe(true);
    expect(prefsRes.body.account.preferences.emailDeadlineReminders).toBe(false);

    const oppRes = await request(app).get('/api/opportunities').set('x-dev-uid', 'student-a');
    expect(oppRes.status).toBe(200);
    expect(oppRes.body.opportunities.length).toBeGreaterThanOrEqual(10);
    expect(oppRes.body.opportunities[0].workMode).toBeDefined();

    // Rejects invalid GitHub URLs (javascript:) on project creation
    const xssProjRes = await request(app)
      .post('/api/projects')
      .set('x-dev-uid', 'student-a')
      .send({
        title: 'XSS Check Project',
        difficulty: 'Beginner',
        problemStatement: 'Validate URL protocol enforcement.',
        description: 'Should block non-HTTP URLs.',
        githubUrl: 'javascript:alert(1)',
      });
    expect(xssProjRes.status).toBe(400);
    expect(xssProjRes.body.code).toBe('VALIDATION_ERROR');

    // Enforces auth and Zod validation on AI routes
    const unauthAi = await request(app).post('/api/ai/career-coach').send({ message: 'Hi' });
    expect(unauthAi.status).toBe(401);

    const badAi = await request(app)
      .post('/api/ai/learning-roadmap')
      .set('x-dev-uid', 'student-a')
      .send({ targetRole: 'A', durationDays: 45 });
    expect(badAi.status).toBe(400);
    expect(badAi.body.code).toBe('VALIDATION_ERROR');

    // Missing notification/session/roadmap routes respond safely with UID isolation
    const roadmapRes = await request(app).get('/api/roadmap').set('x-dev-uid', 'student-b');
    expect(roadmapRes.status).toBe(200);
    expect(roadmapRes.body.roadmap).toBeNull();
    expect(roadmapRes.body.tasks).toEqual([]);

    const delMissingSession = await request(app)
      .delete('/api/ai/career-coach/sessions/non-existent')
      .set('x-dev-uid', 'student-a');
    expect(delMissingSession.status).toBe(404);
  });

  it('handles readiness check, malformed JSON, unknown API routes, and untrusted CORS origins', async () => {
    const readyRes = await request(app).get('/api/health/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.ready).toBe(true);

    const unauthUnknown = await request(app).get('/api/does-not-exist');
    expect(unauthUnknown.status).toBe(401);

    const notFoundRes = await request(app)
      .get('/api/does-not-exist')
      .set('x-dev-uid', 'student-a');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.code).toBe('NOT_FOUND');

    const badJsonRes = await request(app)
      .post('/api/projects')
      .set('x-dev-uid', 'student-a')
      .set('Content-Type', 'application/json')
      .send('{"title": broken');
    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body.code).toBe('INVALID_JSON');

    const corsRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-attacker.example.com');
    expect(corsRes.status).toBe(403);
  });

  it('normalizes CLIENT_ORIGIN trailing slashes and enforces exact Cloudflare Pages origin in production', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevOrigin = process.env.CLIENT_ORIGIN;
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_ORIGIN = 'https://careerpilot-ai.pages.dev/';

    const { vi } = await import('vitest');
    vi.resetModules();
    const { createApp } = await import('../app.js');
    const prodApp = createApp();

    const allowedCors = await request(prodApp)
      .get('/api/health')
      .set('Origin', 'https://careerpilot-ai.pages.dev');
    expect(allowedCors.status).toBe(200);
    expect(allowedCors.headers['access-control-allow-origin']).toBe(
      'https://careerpilot-ai.pages.dev',
    );

    const preflightRes = await request(prodApp)
      .options('/api/profile')
      .set('Origin', 'https://careerpilot-ai.pages.dev')
      .set('Access-Control-Request-Method', 'PUT')
      .set('Access-Control-Request-Headers', 'Authorization, Content-Type');
    expect(preflightRes.status).toBe(204);
    expect(preflightRes.headers['access-control-allow-origin']).toBe(
      'https://careerpilot-ai.pages.dev',
    );

    const blockedLocalhost = await request(prodApp)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(blockedLocalhost.status).toBe(403);

    const blockedPreview = await request(prodApp)
      .get('/api/health')
      .set('Origin', 'https://other-site.pages.dev');
    expect(blockedPreview.status).toBe(403);

    // Same-origin browser requests (e.g., module scripts / same-origin fetches) succeed in production
    const sameOriginRes = await request(prodApp)
      .get('/api/health')
      .set('Host', 'careerpilot-service.asia-south1.run.app')
      .set('Origin', 'https://careerpilot-service.asia-south1.run.app');
    expect(sameOriginRes.status).toBe(200);

    if (prevEnv !== undefined) process.env.NODE_ENV = prevEnv;
    if (prevOrigin !== undefined) process.env.CLIENT_ORIGIN = prevOrigin;
    else delete process.env.CLIENT_ORIGIN;
    vi.resetModules();
  });
});

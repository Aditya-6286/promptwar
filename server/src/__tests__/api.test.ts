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
  });
});

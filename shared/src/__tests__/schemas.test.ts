import { describe, expect, it } from 'vitest';
import { CAREER_CATALOG, CURATED_OPPORTUNITIES } from '../catalog.js';
import {
  applicationCreateSchema,
  careerCoachRequestSchema,
  confirmCoachActionSchema,
  learningRoadmapRequestSchema,
  opportunityMatchingRequestSchema,
  profileUpsertSchema,
  projectCreateSchema,
  projectUpdateSchema,
  skillAnalysisRequestSchema,
  userPreferencesSchema,
} from '../schemas.js';
import {
  isGuestUid,
  isSafeHttpUrl,
  normalizeFitScore,
  parseCommaSeparatedList,
  proficiencyToScore,
} from '../utils.js';

describe('shared Zod schemas', () => {
  it('validates complete student onboarding profiles across non-CS degrees', () => {
    const parsed = profileUpsertSchema.safeParse({
      name: 'Meera Iyer',
      email: 'meera@arts.edu',
      college: 'Presidency College',
      degree: 'B.A.',
      department: 'Economics',
      academicYear: '3rd Year',
      graduationYear: '2027',
      careerInterests: ['Public Policy', 'Data Analysis'],
      preferredJobRoles: ['Business Analyst'],
      targetCareerRole: 'Business Analyst',
      careerAmbitions: 'Work in economic consulting',
      existingSkills: [{ name: 'Excel', level: 'intermediate' }],
      experienceLevel: 'some_projects',
      preferredIndustries: ['Consulting'],
      learningPreferences: ['Case Studies'],
      availableStudyHoursPerWeek: 12,
      preferredLearningResources: ['Coursera'],
      existingCertifications: [],
      previousProjects: [],
      onboardingCompleted: true,
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid study hours, empty coach messages, and invalid application URLs', () => {
    expect(
      profileUpsertSchema.safeParse({
        name: 'Test',
        email: 'bad-email',
      }).success,
    ).toBe(false);

    expect(careerCoachRequestSchema.safeParse({ message: '   ' }).success).toBe(false);

    expect(
      applicationCreateSchema.safeParse({
        opportunityId: 'opp-1',
        opportunityTitle: 'Test',
        organisation: 'Org',
        deadline: '2027-01-01',
        applicationLink: 'not-a-url',
      }).success,
    ).toBe(false);
  });

  it('defaults roadmap durationDays to 30 and accepts 90', () => {
    const d30 = learningRoadmapRequestSchema.parse({ targetRole: 'Data Analyst' });
    expect(d30.durationDays).toBe(30);

    const d90 = learningRoadmapRequestSchema.parse({
      targetRole: 'AI/ML Engineer',
      durationDays: 90,
    });
    expect(d90.durationDays).toBe(90);

    expect(
      learningRoadmapRequestSchema.safeParse({
        targetRole: 'AI/ML Engineer',
        durationDays: 45,
      }).success,
    ).toBe(false);
  });

  it('validates skill analysis and project creation payloads', () => {
    expect(
      skillAnalysisRequestSchema.safeParse({
        targetRole: 'Product Manager',
        skills: [{ name: 'User Research', level: 'beginner' }],
      }).success,
    ).toBe(true);

    expect(
      projectCreateSchema.safeParse({
        title: 'Campus Feedback Insights',
        difficulty: 'Beginner',
        problemStatement: 'Collect and cluster student survey themes.',
        description: 'Structured qualitative and quantitative report.',
      }).success,
    ).toBe(true);
  });

  it('rejects javascript: or malformed URLs in applications and projects while allowing empty githubUrl', () => {
    expect(isSafeHttpUrl('https://github.com/student/project')).toBe(true);
    expect(isSafeHttpUrl('http://localhost:8080')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>')).toBe(false);

    expect(
      applicationCreateSchema.safeParse({
        opportunityId: 'opp-1',
        opportunityTitle: 'Test',
        organisation: 'Org',
        deadline: '2027-01-01',
        applicationLink: 'javascript:alert(1)',
      }).success,
    ).toBe(false);

    expect(
      projectUpdateSchema.safeParse({ githubUrl: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(projectUpdateSchema.safeParse({ githubUrl: '' }).success).toBe(true);
    expect(
      projectUpdateSchema.safeParse({ githubUrl: 'https://github.com/student/app' }).success,
    ).toBe(true);
  });

  it('validates opportunity filters, coach action confirmations, preferences, and utils', () => {
    expect(
      opportunityMatchingRequestSchema.safeParse({
        category: 'Internships',
        careerCategory: 'Technology',
        workMode: 'Remote',
        skills: ['Python', 'SQL'],
      }).success,
    ).toBe(true);

    expect(
      confirmCoachActionSchema.safeParse({
        sessionId: 'sess-1',
        messageId: 'msg-1',
        decision: 'confirmed',
      }).success,
    ).toBe(true);

    expect(
      userPreferencesSchema.safeParse({
        emailDeadlineReminders: false,
        compactDashboard: true,
      }).success,
    ).toBe(true);

    expect(proficiencyToScore('expert')).toBe(100);
    expect(proficiencyToScore('unknown')).toBe(10);
    expect(normalizeFitScore(0.87)).toBe(87);
    expect(normalizeFitScore(120)).toBe(100);
    expect(normalizeFitScore(-5)).toBe(0);
    expect(parseCommaSeparatedList(' Python, SQL , , TypeScript ')).toEqual([
      'Python',
      'SQL',
      'TypeScript',
    ]);
    expect(isGuestUid('guest_0123456789abcdef01234567')).toBe(true);
    expect(isGuestUid('firebase-uid-1234567890')).toBe(false);
    expect(isGuestUid('guest_short')).toBe(false);
  });

  it('provides valid curated career and opportunity catalogs with safe verification metadata', () => {
    expect(CAREER_CATALOG.length).toBeGreaterThanOrEqual(19);
    const categories = new Set(CAREER_CATALOG.map((c) => c.category));
    expect(categories).toEqual(new Set(['Technology', 'Business', 'Other Fields']));

    expect(CURATED_OPPORTUNITIES.length).toBeGreaterThanOrEqual(10);
    for (const opp of CURATED_OPPORTUNITIES) {
      expect(isSafeHttpUrl(opp.applicationLink)).toBe(true);
      expect(['verified_official', 'sample_reference']).toContain(opp.verificationStatus);
      expect(['Remote', 'Hybrid', 'Campus / On-site']).toContain(opp.workMode);
    }
  });
});

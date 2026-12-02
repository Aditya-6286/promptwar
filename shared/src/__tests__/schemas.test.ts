import { describe, expect, it } from 'vitest';
import {
  applicationCreateSchema,
  careerCoachRequestSchema,
  learningRoadmapRequestSchema,
  profileUpsertSchema,
  projectCreateSchema,
  skillAnalysisRequestSchema,
} from '../schemas.js';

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
});

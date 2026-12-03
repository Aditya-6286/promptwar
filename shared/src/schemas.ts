import { z } from 'zod';
import { isSafeHttpUrl } from './utils.js';

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHttpUrl, { message: 'Must be a valid http:// or https:// URL' });

export const optionalSafeHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => val === '' || isSafeHttpUrl(val), {
    message: 'Must be empty or a valid http:// or https:// URL',
  })
  .optional();

export const proficiencyLevelSchema = z.enum([
  'none',
  'beginner',
  'intermediate',
  'advanced',
  'expert',
]);

export const skillEntrySchema = z.object({
  name: z.string().trim().min(1).max(80),
  level: proficiencyLevelSchema,
  verified: z.boolean().optional(),
  source: z.enum(['self_reported', 'assessment', 'ai_estimated']).optional(),
  updatedAt: z.string().optional(),
});

export const profileUpsertSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  college: z.string().trim().min(1, 'College/University is required').max(180),
  degree: z.string().trim().min(1, 'Degree is required').max(120),
  department: z.string().trim().min(1, 'Department/Major is required').max(120),
  academicYear: z.string().trim().min(1, 'Academic year is required').max(40),
  graduationYear: z.string().trim().min(4, 'Graduation year is required').max(10),
  careerInterests: z.array(z.string().trim().min(1)).max(20),
  preferredJobRoles: z.array(z.string().trim().min(1)).max(15),
  targetCareerRole: z.string().trim().max(120).default(''),
  careerAmbitions: z.string().trim().max(1000).default(''),
  existingSkills: z.array(skillEntrySchema).max(50),
  experienceLevel: z.enum([
    'student_no_exp',
    'some_projects',
    'internship_exp',
    'fresh_graduate',
  ]),
  preferredIndustries: z.array(z.string().trim().min(1)).max(15),
  learningPreferences: z.array(z.string().trim().min(1)).max(10),
  availableStudyHoursPerWeek: z.coerce.number().min(1).max(80),
  preferredLearningResources: z.array(z.string().trim().min(1)).max(15),
  existingCertifications: z.array(z.string().trim().min(1)).max(25),
  previousProjects: z.array(z.string().trim().min(1)).max(25),
  onboardingCompleted: z.boolean().default(true),
});

export const careerDiscoveryRequestSchema = z.object({
  focusQuery: z.string().trim().max(300).optional(),
  categoryFilter: z.enum(['All', 'Technology', 'Business', 'Other Fields']).optional(),
});

export const skillAnalysisRequestSchema = z.object({
  targetRole: z.string().trim().min(2).max(120),
  skills: z.array(skillEntrySchema).optional(),
});

export const learningRoadmapRequestSchema = z.object({
  targetRole: z.string().trim().min(2).max(120),
  durationDays: z.union([z.literal(30), z.literal(90)]).optional().default(30),
  focusAreas: z.array(z.string().trim().min(1)).max(10).optional(),
  regenerate: z.boolean().optional(),
});

export const projectRecommendationRequestSchema = z.object({
  targetRole: z.string().trim().min(2).max(120),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  preferredStack: z.array(z.string().trim().min(1)).max(10).optional(),
});

export const opportunityMatchingRequestSchema = z.object({
  category: z.string().trim().max(60).optional(),
  careerCategory: z.string().trim().max(60).optional(),
  location: z.string().trim().max(80).optional(),
  workMode: z.enum(['All', 'Remote', 'Hybrid', 'Campus / On-site']).optional(),
  skills: z.array(z.string().trim().min(1)).max(20).optional(),
});

export const careerCoachRequestSchema = z.object({
  sessionId: z.string().trim().optional(),
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
});

export const toggleTaskSchema = z.object({
  taskId: z.string().trim().min(1),
  completed: z.boolean(),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(2).max(150),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  problemStatement: z.string().trim().min(5).max(1000),
  description: z.string().trim().min(5).max(2000),
  requiredSkills: z.array(z.string()).default([]),
  techStack: z.array(z.string()).default([]),
  architectureOverview: z.string().default(''),
  implementationStages: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        completed: z.boolean(),
      }),
    )
    .default([]),
  expectedOutcome: z.string().default(''),
  githubChecklist: z.array(z.string()).default([]),
  portfolioTips: z.array(z.string()).default([]),
  status: z.enum(['saved', 'in_progress', 'completed']).default('saved'),
  githubUrl: optionalSafeHttpUrlSchema,
  isAiRecommended: z.boolean().default(true),
});

export const projectUpdateSchema = z.object({
  status: z.enum(['saved', 'in_progress', 'completed']).optional(),
  githubUrl: optionalSafeHttpUrlSchema,
  implementationStages: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        completed: z.boolean(),
      }),
    )
    .optional(),
});

export const applicationCreateSchema = z.object({
  opportunityId: z.string().trim().min(1),
  opportunityTitle: z.string().trim().min(1),
  organisation: z.string().trim().min(1),
  deadline: z.string().trim().min(1),
  applicationLink: safeHttpUrlSchema,
  status: z
    .enum(['saved', 'preparing', 'applied', 'interviewing', 'accepted', 'rejected'])
    .default('saved'),
  reminderDate: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export const applicationUpdateSchema = z.object({
  status: z
    .enum(['saved', 'preparing', 'applied', 'interviewing', 'accepted', 'rejected'])
    .optional(),
  reminderDate: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export const confirmCoachActionSchema = z.object({
  sessionId: z.string().trim().min(1),
  messageId: z.string().trim().min(1),
  decision: z.enum(['confirmed', 'dismissed']),
});

export const userPreferencesSchema = z.object({
  emailDeadlineReminders: z.boolean().optional(),
  weeklySummaryEnabled: z.boolean().optional(),
  aiPersonalizationEnabled: z.boolean().optional(),
  compactDashboard: z.boolean().optional(),
});

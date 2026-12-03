import { z } from 'zod';
import type { DifficultyLevel, ProjectItem } from '@careerpilot/shared';
import { sanitizeUntrustedInput, type GeminiClientPort } from '../geminiClient.js';
import type { CompactStudentContext } from '../contextBuilder.js';

const stageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(3),
  description: z.string().min(5),
});

const projectRecSchema = z.object({
  title: z.string().min(4),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  problemStatement: z.string().min(10),
  description: z.string().min(15),
  requiredSkills: z.array(z.string()).min(2).max(8),
  techStack: z.array(z.string()).min(2).max(8),
  architectureOverview: z.string().min(15),
  implementationStages: z.array(stageSchema).min(3).max(6),
  expectedOutcome: z.string().min(10),
  githubChecklist: z.array(z.string()).min(3).max(8),
  portfolioTips: z.array(z.string()).min(2).max(5),
});

const outputValidator = z.object({
  projects: z.array(projectRecSchema).min(2).max(4),
});

const jsonSchema = {
  type: 'object',
  required: ['projects'],
  properties: {
    projects: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'title',
          'difficulty',
          'problemStatement',
          'description',
          'requiredSkills',
          'techStack',
          'architectureOverview',
          'implementationStages',
          'expectedOutcome',
          'githubChecklist',
          'portfolioTips',
        ],
        properties: {
          title: { type: 'string' },
          difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
          problemStatement: { type: 'string' },
          description: { type: 'string' },
          requiredSkills: { type: 'array', items: { type: 'string' } },
          techStack: { type: 'array', items: { type: 'string' } },
          architectureOverview: { type: 'string' },
          implementationStages: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'title', 'description'],
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                description: { type: 'string' },
              },
            },
          },
          expectedOutcome: { type: 'string' },
          githubChecklist: { type: 'array', items: { type: 'string' } },
          portfolioTips: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
};

export async function runProjectRecommendationAgent(
  client: GeminiClientPort,
  context: CompactStudentContext,
  input: { targetRole: string; difficulty: DifficultyLevel; preferredStack?: string[] },
  signal?: AbortSignal,
): Promise<Array<Omit<ProjectItem, 'id' | 'uid' | 'createdAt' | 'updatedAt'>>> {
  const safeRole = sanitizeUntrustedInput(input.targetRole, 120);
  const safeStack = input.preferredStack
    ?.map((s) => sanitizeUntrustedInput(s, 60))
    .filter(Boolean)
    .join(', ');

  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    '',
    `<student_input>TARGET ROLE: ${safeRole}</student_input>`,
    `REQUESTED DIFFICULTY: ${input.difficulty}`,
    `<student_input>PREFERRED TOOLS/STACK: ${safeStack || 'Best industry-aligned tools for target role'}</student_input>`,
    '',
    'Recommend 3 practical, portfolio-worthy projects (note: for non-software roles such as Business, Marketing, Finance, Design, or Research, recommend authentic applied domain projects and documentation checklists rather than forcing web apps). Include clear problem statements, architecture/methodology overview, implementation stages, and GitHub/portfolio documentation checklists.',
  ].join('\n');

  const result = await client.generateStructured({
    agentName: 'Project Recommendation Agent',
    systemInstruction:
      'You are CareerPilot Project Recommendation Agent. Suggest practical, verifiable student portfolio projects tailored to skill level and target career.',
    prompt,
    jsonSchema,
    validator: outputValidator,
    signal,
  });

  return result.projects.map((p) => ({
    ...p,
    implementationStages: p.implementationStages.map((s) => ({
      ...s,
      completed: false,
    })),
    status: 'saved' as const,
    isAiRecommended: true,
  }));
}

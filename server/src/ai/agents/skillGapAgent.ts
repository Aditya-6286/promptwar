import { z } from 'zod';
import { proficiencyLevelSchema, type SkillAssessmentReport, type SkillEntry } from '@careerpilot/shared';
import { sanitizeUntrustedInput, type GeminiClientPort } from '../geminiClient.js';
import type { CompactStudentContext } from '../contextBuilder.js';

const gapItemSchema = z.object({
  skill: z.string().min(1),
  currentLevel: proficiencyLevelSchema,
  targetLevel: proficiencyLevelSchema,
  priority: z.enum(['critical', 'high', 'medium', 'nice_to_have']),
  gapScore: z.number().min(0).max(100),
  recommendation: z.string().min(5),
  estimatedHours: z.number().min(1).max(300),
});

const outputValidator = z.object({
  readinessEstimate: z.number().min(0).max(100),
  summary: z.string().min(10),
  missingSkills: z.array(gapItemSchema).min(3).max(10),
  recommendedLearningOrder: z.array(z.string()).min(3).max(10),
});

const jsonSchema = {
  type: 'object',
  required: ['readinessEstimate', 'summary', 'missingSkills', 'recommendedLearningOrder'],
  properties: {
    readinessEstimate: { type: 'number' },
    summary: { type: 'string' },
    missingSkills: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'skill',
          'currentLevel',
          'targetLevel',
          'priority',
          'gapScore',
          'recommendation',
          'estimatedHours',
        ],
        properties: {
          skill: { type: 'string' },
          currentLevel: {
            type: 'string',
            enum: ['none', 'beginner', 'intermediate', 'advanced', 'expert'],
          },
          targetLevel: {
            type: 'string',
            enum: ['none', 'beginner', 'intermediate', 'advanced', 'expert'],
          },
          priority: {
            type: 'string',
            enum: ['critical', 'high', 'medium', 'nice_to_have'],
          },
          gapScore: { type: 'number' },
          recommendation: { type: 'string' },
          estimatedHours: { type: 'number' },
        },
      },
    },
    recommendedLearningOrder: { type: 'array', items: { type: 'string' } },
  },
};

export async function runSkillGapAgent(
  client: GeminiClientPort,
  context: CompactStudentContext,
  input: { targetRole: string; currentSkills: SkillEntry[] },
  signal?: AbortSignal,
): Promise<Omit<SkillAssessmentReport, 'id' | 'uid' | 'createdAt'>> {
  const safeTargetRole = sanitizeUntrustedInput(input.targetRole, 120);
  const skillsText =
    input.currentSkills.length > 0
      ? input.currentSkills
          .map(
            (s) =>
              `${sanitizeUntrustedInput(s.name, 80)}: ${s.level} (${s.verified ? 'verified' : 'self-reported'})`,
          )
          .join(', ')
      : 'No skills listed yet';

  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    '',
    `<student_input>TARGET ROLE: ${safeTargetRole}</student_input>`,
    `<student_input>CURRENT SKILLS: ${skillsText}</student_input>`,
    '',
    'Analyze the gap between the student current skills and entry-level / internship readiness for the target role. Provide realistic readinessEstimate (0-100), prioritized missing or under-developed skills, concrete learning recommendations, and recommendedLearningOrder.',
  ].join('\n');

  const result = await client.generateStructured({
    agentName: 'Skill Gap Analysis Agent',
    systemInstruction:
      'You are CareerPilot Skill Gap Analysis Agent. Evaluate student skills realistically against target role standards. Clearly treat readiness scores as AI estimates based on self-reported proficiency.',
    prompt,
    jsonSchema,
    validator: outputValidator,
    signal,
  });

  return {
    targetRole: safeTargetRole || input.targetRole,
    readinessEstimate: Math.round(result.readinessEstimate),
    isAiEstimate: true,
    verificationLabel: 'AI-Estimated Gap Analysis',
    summary: result.summary,
    existingStrengths: input.currentSkills,
    missingSkills: result.missingSkills,
    recommendedLearningOrder: result.recommendedLearningOrder,
  };
}

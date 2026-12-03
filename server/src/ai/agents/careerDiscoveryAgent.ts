import { z } from 'zod';
import type { CareerRecommendation } from '@careerpilot/shared';
import { sanitizeUntrustedInput, type GeminiClientPort } from '../geminiClient.js';
import type { CompactStudentContext } from '../contextBuilder.js';

const careerItemSchema = z.object({
  title: z.string().min(2),
  category: z.enum(['Technology', 'Business', 'Other Fields']),
  fitScore: z.number().min(0).max(100),
  description: z.string().min(10),
  reasoning: z.string().min(10),
  requiredSkills: z.array(z.string()).min(2).max(10),
  recommendedQualifications: z.array(z.string()).min(1).max(6),
  learningRequirements: z.array(z.string()).min(1).max(6),
  careerOpportunities: z.array(z.string()).min(1).max(6),
  suggestedProjects: z.array(z.string()).min(1).max(5),
  alternativePathways: z.array(z.string()).min(1).max(5),
  relevantIndustries: z.array(z.string()).min(1).max(6),
});

const outputValidator = z.object({
  recommendations: z.array(careerItemSchema).min(3).max(6),
});

const jsonSchema = {
  type: 'object',
  required: ['recommendations'],
  properties: {
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'title',
          'category',
          'fitScore',
          'description',
          'reasoning',
          'requiredSkills',
          'recommendedQualifications',
          'learningRequirements',
          'careerOpportunities',
          'suggestedProjects',
          'alternativePathways',
          'relevantIndustries',
        ],
        properties: {
          title: { type: 'string' },
          category: { type: 'string', enum: ['Technology', 'Business', 'Other Fields'] },
          fitScore: { type: 'number' },
          description: { type: 'string' },
          reasoning: { type: 'string' },
          requiredSkills: { type: 'array', items: { type: 'string' } },
          recommendedQualifications: { type: 'array', items: { type: 'string' } },
          learningRequirements: { type: 'array', items: { type: 'string' } },
          careerOpportunities: { type: 'array', items: { type: 'string' } },
          suggestedProjects: { type: 'array', items: { type: 'string' } },
          alternativePathways: { type: 'array', items: { type: 'string' } },
          relevantIndustries: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
};

export async function runCareerDiscoveryAgent(
  client: GeminiClientPort,
  context: CompactStudentContext,
  input: { focusQuery?: string; categoryFilter?: string },
  signal?: AbortSignal,
): Promise<CareerRecommendation[]> {
  const safeQuery = input.focusQuery
    ? sanitizeUntrustedInput(input.focusQuery, 300)
    : 'Recommend best-fit career paths based on my background and interests';
  const safeCategory = sanitizeUntrustedInput(input.categoryFilter || 'All', 40) || 'All';
  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    '',
    `<student_input>FOCUS QUERY: ${safeQuery}</student_input>`,
    `CATEGORY FILTER: ${safeCategory}`,
    '',
    'Return 4 personalized career recommendations (respecting the category filter if not All) covering Technology, Business, or Other Fields as appropriate. Provide fitScore as an integer percentage from 0 to 100 (for example 88, NOT 0.88), and clear, honest reasoning grounded in the student academic degree, skills, and ambitions.',
  ].join('\n');

  const result = await client.generateStructured({
    agentName: 'Career Discovery Agent',
    systemInstruction:
      'You are CareerPilot Career Discovery Agent. You advise college students across Engineering, Arts, Science, Commerce, and Management. Recommend realistic, well-explained career pathways, relevant industries, required qualifications, and alternative options. Never invent fake credentials.',
    prompt,
    jsonSchema,
    validator: outputValidator,
    signal,
  });

  return result.recommendations.map((rec, idx) => {
    const normalizedScore =
      rec.fitScore > 0 && rec.fitScore <= 1
        ? Math.round(rec.fitScore * 100)
        : Math.round(rec.fitScore);
    return {
      ...rec,
      fitScore: Math.max(0, Math.min(100, normalizedScore)),
      id: `ai-career-${Date.now()}-${idx}`,
      isAiEstimate: true,
    };
  });
}

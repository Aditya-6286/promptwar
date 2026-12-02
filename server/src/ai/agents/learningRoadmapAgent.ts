import { z } from 'zod';
import type { LearningRoadmap, LearningTask } from '@careerpilot/shared';
import type { GeminiClientPort } from '../geminiClient.js';
import type { CompactStudentContext } from '../contextBuilder.js';

const milestoneSchema = z.object({
  week: z.number().int().min(1).max(5),
  title: z.string().min(3),
  goal: z.string().min(5),
  deliverable: z.string().min(5),
});

const taskSchema = z.object({
  day: z.number().int().min(1).max(30),
  week: z.number().int().min(1).max(5),
  topic: z.string().min(2),
  objective: z.string().min(5),
  description: z.string().min(10),
  resourceTitle: z.string().min(2),
  resourceUrl: z.string().url(),
  estimatedMinutes: z.number().int().min(15).max(360),
});

const outputValidator = z.object({
  title: z.string().min(5),
  overview: z.string().min(10),
  weeklyMilestones: z.array(milestoneSchema).length(4),
  tasks: z.array(taskSchema).length(30),
});

const jsonSchema = {
  type: 'object',
  required: ['title', 'overview', 'weeklyMilestones', 'tasks'],
  properties: {
    title: { type: 'string' },
    overview: { type: 'string' },
    weeklyMilestones: {
      type: 'array',
      minItems: 4,
      maxItems: 4,
      items: {
        type: 'object',
        required: ['week', 'title', 'goal', 'deliverable'],
        properties: {
          week: { type: 'number' },
          title: { type: 'string' },
          goal: { type: 'string' },
          deliverable: { type: 'string' },
        },
      },
    },
    tasks: {
      type: 'array',
      minItems: 30,
      maxItems: 30,
      items: {
        type: 'object',
        required: [
          'day',
          'week',
          'topic',
          'objective',
          'description',
          'resourceTitle',
          'resourceUrl',
          'estimatedMinutes',
        ],
        properties: {
          day: { type: 'number' },
          week: { type: 'number' },
          topic: { type: 'string' },
          objective: { type: 'string' },
          description: { type: 'string' },
          resourceTitle: { type: 'string' },
          resourceUrl: { type: 'string' },
          estimatedMinutes: { type: 'number' },
        },
      },
    },
  },
};

export async function runLearningRoadmapAgent(
  client: GeminiClientPort,
  context: CompactStudentContext,
  input: { targetRole: string; focusAreas?: string[]; availableHoursPerWeek?: number },
): Promise<{
  roadmap: Omit<
    LearningRoadmap,
    'id' | 'uid' | 'completedCount' | 'streakDays' | 'createdAt' | 'updatedAt'
  >;
  tasks: Array<Omit<LearningTask, 'id' | 'uid' | 'roadmapId' | 'completed'>>;
}> {
  const dailyBudget = Math.max(
    30,
    Math.min(180, Math.round(((input.availableHoursPerWeek || 10) * 60) / 7)),
  );

  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    '',
    `TARGET ROLE: ${input.targetRole}`,
    `PRIORITY FOCUS AREAS: ${input.focusAreas?.join(', ') || 'Based on student skill gaps'}`,
    `TARGET DAILY MINUTES: ~${dailyBudget} minutes/day`,
    '',
    'Generate a structured 30-day learning roadmap (exactly 4 weeklyMilestones and 30 daily tasks numbered day 1..30, week 1..4/5). Use real, reputable, public learning resource URLs (e.g., MDN, React docs, Python docs, Kaggle Learn, Google Cloud Skills Boost, Khan Academy, Harvard CS50, freeCodeCamp, Coursera, roadmap.sh). Adapt difficulty to the student existing progress.',
  ].join('\n');

  const result = await client.generateStructured({
    agentName: 'Learning Roadmap Agent',
    systemInstruction:
      'You are CareerPilot Learning Roadmap Agent. Design actionable, realistic 30-day study plans matched to the student weekly time budget and skill gaps. Always provide valid public https:// educational resource URLs.',
    prompt,
    jsonSchema,
    validator: outputValidator,
  });

  const sortedTasks = [...result.tasks].sort((a, b) => a.day - b.day);

  return {
    roadmap: {
      targetRole: input.targetRole,
      title: result.title,
      overview: result.overview,
      totalDays: 30,
      weeklyMilestones: result.weeklyMilestones,
      isAiGenerated: true,
    },
    tasks: sortedTasks,
  };
}

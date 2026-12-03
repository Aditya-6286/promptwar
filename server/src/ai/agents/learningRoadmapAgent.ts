import { z } from 'zod';
import { isSafeHttpUrl, type LearningRoadmap, type LearningTask } from '@careerpilot/shared';
import { sanitizeUntrustedInput, type GeminiClientPort } from '../geminiClient.js';
import type { CompactStudentContext } from '../contextBuilder.js';

const milestoneSchema = z.object({
  week: z.number().int().min(1).max(13),
  title: z.string().min(3),
  goal: z.string().min(5),
  deliverable: z.string().min(5),
});

const taskSchema = z.object({
  day: z.number().int().min(1).max(90),
  week: z.number().int().min(1).max(13),
  topic: z.string().min(2),
  objective: z.string().min(5),
  description: z.string().min(10),
  resourceTitle: z.string().min(2),
  resourceUrl: z.string().url(),
  estimatedMinutes: z.number().int().min(15).max(360),
});

const phaseOutputValidator = z.object({
  title: z.string().min(5),
  overview: z.string().min(10),
  weeklyMilestones: z.array(milestoneSchema).min(4).max(4),
  tasks: z.array(taskSchema).min(25).max(32),
});

const jsonSchema = {
  type: 'object',
  required: ['title', 'overview', 'weeklyMilestones', 'tasks'],
  properties: {
    title: { type: 'string' },
    overview: { type: 'string' },
    weeklyMilestones: {
      type: 'array',
      items: {
        type: 'object',
        required: ['week', 'title', 'goal', 'deliverable'],
        properties: {
          week: { type: 'integer' },
          title: { type: 'string' },
          goal: { type: 'string' },
          deliverable: { type: 'string' },
        },
      },
    },
    tasks: {
      type: 'array',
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
          day: { type: 'integer' },
          week: { type: 'integer' },
          topic: { type: 'string' },
          objective: { type: 'string' },
          description: { type: 'string' },
          resourceTitle: { type: 'string' },
          resourceUrl: { type: 'string' },
          estimatedMinutes: { type: 'integer' },
        },
      },
    },
  },
};

async function generate30DayBlock(
  client: GeminiClientPort,
  context: CompactStudentContext,
  params: {
    targetRole: string;
    focusAreas?: string[];
    dailyBudget: number;
    phaseNumber: number;
    totalPhases: number;
    signal?: AbortSignal;
  },
) {
  const startDay = (params.phaseNumber - 1) * 30 + 1;
  const endDay = params.phaseNumber * 30;
  const startWeek = (params.phaseNumber - 1) * 4 + 1;
  const endWeek = params.phaseNumber * 4;

  const phaseFocus =
    params.totalPhases === 1
      ? 'Complete 30-day foundation and applied portfolio sprint'
      : params.phaseNumber === 1
        ? 'Phase 1 (Days 1-30): Core Foundations & Essential Concepts'
        : params.phaseNumber === 2
          ? 'Phase 2 (Days 31-60): Intermediate Application & Applied Projects'
          : 'Phase 3 (Days 61-90): Advanced Mastery, Portfolio Polish & Interview/Opportunity Readiness';

  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    '',
    `<student_input>TARGET ROLE: ${sanitizeUntrustedInput(params.targetRole, 120)}</student_input>`,
    `PRIORITY FOCUS AREAS: ${params.focusAreas?.map((f) => sanitizeUntrustedInput(f, 80)).join(', ') || 'Based on student skill gaps'}`,
    `TARGET DAILY MINUTES: ~${params.dailyBudget} minutes/day`,
    `PHASE SCOPE: ${phaseFocus}`,
    '',
    `Generate exactly 4 weeklyMilestones (week ${startWeek}..${endWeek}) and 30 daily tasks (day ${startDay}..${endDay}, week ${startWeek}..${endWeek}). Use real, reputable, public https:// learning resource URLs (e.g., MDN, React docs, Python docs, Kaggle Learn, Google Cloud Skills Boost, Khan Academy, Harvard CS50, freeCodeCamp, Coursera, roadmap.sh).`,
  ].join('\n');

  const block = await client.generateStructured({
    agentName: 'Learning Roadmap Agent',
    systemInstruction:
      'You are CareerPilot Learning Roadmap Agent. Design actionable, realistic study plans matched to the student weekly time budget and skill gaps. Always provide valid public https:// educational resource URLs.',
    prompt,
    jsonSchema,
    validator: phaseOutputValidator,
    maxOutputTokens: 16384,
    signal: params.signal,
  });

  // Normalize sequential day and week numbering regardless of model numbering drift
  const normalizedMilestones = block.weeklyMilestones.map((m, idx) => ({
    ...m,
    week: startWeek + idx,
  }));

  const normalizedTasks = [...block.tasks]
    .sort((a, b) => a.day - b.day)
    .slice(0, 30)
    .map((t, idx) => ({
      ...t,
      resourceUrl: isSafeHttpUrl(t.resourceUrl)
        ? t.resourceUrl
        : 'https://www.freecodecamp.org/learn/',
      day: startDay + idx,
      week: startWeek + Math.min(3, Math.floor(idx / 7)),
    }));

  while (normalizedTasks.length < 30 && normalizedTasks.length > 0) {
    const idx = normalizedTasks.length;
    const prev = normalizedTasks[idx - 1];
    normalizedTasks.push({
      ...prev,
      day: startDay + idx,
      week: startWeek + Math.min(3, Math.floor(idx / 7)),
      topic: `${prev.topic} (Review & Practice)`,
      objective: `Consolidate and apply: ${prev.objective}`,
    });
  }

  return {
    title: block.title,
    overview: block.overview,
    weeklyMilestones: normalizedMilestones,
    tasks: normalizedTasks,
  };
}

export async function runLearningRoadmapAgent(
  client: GeminiClientPort,
  context: CompactStudentContext,
  input: {
    targetRole: string;
    durationDays?: 30 | 90;
    focusAreas?: string[];
    availableHoursPerWeek?: number;
  },
  signal?: AbortSignal,
): Promise<{
  roadmap: Omit<
    LearningRoadmap,
    'id' | 'uid' | 'completedCount' | 'streakDays' | 'createdAt' | 'updatedAt'
  >;
  tasks: Array<Omit<LearningTask, 'id' | 'uid' | 'roadmapId' | 'completed'>>;
}> {
  const durationDays = input.durationDays === 90 ? 90 : 30;
  const totalPhases = durationDays === 90 ? 3 : 1;
  const dailyBudget = Math.max(
    30,
    Math.min(180, Math.round(((input.availableHoursPerWeek || 10) * 60) / 7)),
  );

  // Execute phases in parallel (independent 30-day slices) when generating a 90-day mastery plan
  const blocks = await Promise.all(
    Array.from({ length: totalPhases }, (_, idx) =>
      generate30DayBlock(client, context, {
        targetRole: input.targetRole,
        focusAreas: input.focusAreas,
        dailyBudget,
        phaseNumber: idx + 1,
        totalPhases,
        signal,
      }),
    ),
  );

  const allMilestones = blocks.flatMap((b) => b.weeklyMilestones);
  const allTasks = blocks.flatMap((b) => b.tasks).sort((a, b) => a.day - b.day);

  return {
    roadmap: {
      targetRole: sanitizeUntrustedInput(input.targetRole, 120),
      title:
        durationDays === 90
          ? `90-Day Mastery Plan: ${sanitizeUntrustedInput(input.targetRole, 80)}`
          : blocks[0].title,
      overview:
        durationDays === 90
          ? blocks.map((b, i) => `Phase ${i + 1}: ${b.overview}`).join(' ')
          : blocks[0].overview,
      totalDays: durationDays,
      weeklyMilestones: allMilestones,
      isAiGenerated: true,
    },
    tasks: allTasks,
  };
}

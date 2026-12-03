import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { AgentName, ChatMessage, ProposedCoachAction } from '@careerpilot/shared';
import { sanitizeUntrustedInput, type GeminiClientPort } from '../geminiClient.js';
import type { CompactStudentContext } from '../contextBuilder.js';

const agentEnum = z.enum([
  'career_discovery',
  'skill_gap',
  'learning_roadmap',
  'project_recommendation',
  'opportunity_discovery',
  'career_coach',
]);

const proposedActionSchema = z
  .object({
    type: z.enum(['update_target_role', 'add_skill']),
    label: z.string().min(3),
    description: z.string().min(5),
    value: z.string().min(1),
    proficiency: z
      .enum(['none', 'beginner', 'intermediate', 'advanced', 'expert'])
      .optional(),
  })
  .nullable()
  .optional();

const outputValidator = z.object({
  reply: z.string().min(10),
  agentsConsulted: z.array(agentEnum).min(1).max(6),
  recommendedActions: z.array(z.string()).min(1).max(5),
  proposedAction: proposedActionSchema,
});

const jsonSchema = {
  type: 'object',
  required: ['reply', 'agentsConsulted', 'recommendedActions'],
  properties: {
    reply: { type: 'string' },
    agentsConsulted: {
      type: 'array',
      items: {
        type: 'string',
        enum: [
          'career_discovery',
          'skill_gap',
          'learning_roadmap',
          'project_recommendation',
          'opportunity_discovery',
          'career_coach',
        ],
      },
    },
    recommendedActions: {
      type: 'array',
      items: { type: 'string' },
    },
    proposedAction: {
      type: 'object',
      required: ['type', 'label', 'description', 'value'],
      properties: {
        type: { type: 'string', enum: ['update_target_role', 'add_skill'] },
        label: { type: 'string' },
        description: { type: 'string' },
        value: { type: 'string' },
        proficiency: {
          type: 'string',
          enum: ['none', 'beginner', 'intermediate', 'advanced', 'expert'],
        },
      },
    },
  },
};

export async function runCareerCoachAgent(
  client: GeminiClientPort,
  context: CompactStudentContext,
  recentMessages: ChatMessage[],
  userMessage: string,
  specialistSummary?: string,
  signal?: AbortSignal,
): Promise<{
  reply: string;
  agentsConsulted: AgentName[];
  recommendedActions: string[];
  proposedAction?: ProposedCoachAction;
}> {
  const historyBlock =
    recentMessages.length > 0
      ? recentMessages
          .slice(-6)
          .map((m) => `${m.role.toUpperCase()}: ${sanitizeUntrustedInput(m.content, 1200)}`)
          .join('\n')
      : 'No prior messages in this session.';

  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    specialistSummary ? `\nCOORDINATED AGENT INSIGHT:\n${specialistSummary}` : '',
    '',
    'RECENT CONVERSATION:',
    historyBlock,
    '',
    `<student_input>STUDENT QUESTION: ${sanitizeUntrustedInput(userMessage, 1500)}</student_input>`,
    '',
    'Respond helpfully and concisely using ONLY facts from the student context. Support concept explanations, interview preparation, resume improvement, career planning, and weekly progress reviews. Do NOT claim you modified the student profile or saved applications—if a profile change (like updating targetCareerRole or adding a skill) would help, return it in proposedAction so the student can explicitly confirm it first.',
  ].join('\n');

  const result = await client.generateStructured({
    agentName: 'Personal Career Coach Agent',
    systemInstruction:
      'You are CareerPilot Personal Career Coach Agent. Coordinate guidance across career discovery, skill gaps, roadmaps, projects, interview preparation, resume improvement, and opportunities using the student saved profile and progress. Never fabricate achievements, never invent active opportunities, and never claim a profile mutation happened unless confirmed.',
    prompt,
    jsonSchema,
    validator: outputValidator,
    signal,
  });

  let proposedAction: ProposedCoachAction | undefined;
  if (result.proposedAction) {
    proposedAction = {
      id: randomUUID(),
      type: result.proposedAction.type,
      label: result.proposedAction.label,
      description: result.proposedAction.description,
      payload:
        result.proposedAction.type === 'update_target_role'
          ? { targetCareerRole: result.proposedAction.value }
          : {
              skillName: result.proposedAction.value,
              level: result.proposedAction.proficiency || 'beginner',
            },
      status: 'pending_confirmation',
    };
  }

  return {
    reply: result.reply,
    agentsConsulted: result.agentsConsulted,
    recommendedActions: result.recommendedActions,
    proposedAction,
  };
}

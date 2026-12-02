import { z } from 'zod';
import type { OpportunityRecord } from '@careerpilot/shared';
import type { GeminiClientPort } from '../geminiClient.js';
import type { CompactStudentContext } from '../contextBuilder.js';

const matchSchema = z.object({
  id: z.string().min(1),
  matchScore: z.number().min(0).max(100),
  matchReason: z.string().min(10),
});

const outputValidator = z.object({
  matches: z.array(matchSchema).min(1),
});

const jsonSchema = {
  type: 'object',
  required: ['matches'],
  properties: {
    matches: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'matchScore', 'matchReason'],
        properties: {
          id: { type: 'string' },
          matchScore: { type: 'number', minimum: 0, maximum: 100 },
          matchReason: { type: 'string' },
        },
      },
    },
  },
};

/**
 * Ranks and explains ONLY real curated records provided from Firestore/catalog.
 * Never fabricates new opportunities, deadlines, or external URLs.
 */
export async function runOpportunityDiscoveryAgent(
  client: GeminiClientPort,
  context: CompactStudentContext,
  catalog: OpportunityRecord[],
  filters?: { category?: string; careerCategory?: string; location?: string; skills?: string[] },
): Promise<OpportunityRecord[]> {
  const filtered = catalog.filter((item) => {
    if (filters?.category && filters.category !== 'All' && item.category !== filters.category) {
      return false;
    }
    if (
      filters?.careerCategory &&
      filters.careerCategory !== 'All' &&
      item.careerCategory !== filters.careerCategory
    ) {
      return false;
    }
    if (
      filters?.location &&
      filters.location.trim() &&
      !item.location.toLowerCase().includes(filters.location.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    return [];
  }

  const compactCatalog = filtered.map((o) => ({
    id: o.id,
    title: o.title,
    category: o.category,
    careerCategory: o.careerCategory,
    eligibility: o.eligibility,
    requiredSkills: o.requiredSkills,
    verificationStatus: o.verificationStatus,
  }));

  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    '',
    `OPTIONAL SKILL FILTER: ${filters?.skills?.join(', ') || 'None'}`,
    '',
    'VERIFIED / LABELED OPPORTUNITY CATALOG (ONLY SCORE THESE IDs, DO NOT INVENT NEW ONES):',
    JSON.stringify(compactCatalog),
  ].join('\n');

  const result = await client.generateStructured({
    agentName: 'Opportunity Discovery Agent',
    systemInstruction:
      'You are CareerPilot Opportunity Discovery Agent. Score and explain eligibility fit for ONLY the provided catalog IDs. Never invent new opportunities, fake deadlines, or external URLs.',
    prompt,
    jsonSchema,
    validator: outputValidator,
  });

  const byId = new Map(result.matches.map((m) => [m.id, m]));

  return filtered
    .map((item) => {
      const match = byId.get(item.id);
      return {
        ...item,
        matchScore: match ? Math.round(match.matchScore) : 50,
        matchReason:
          match?.matchReason ||
          'Aligned with general student eligibility; review requirements on official portal.',
      };
    })
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
}

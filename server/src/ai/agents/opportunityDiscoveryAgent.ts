import { z } from 'zod';
import type { OpportunityRecord } from '@careerpilot/shared';
import { sanitizeUntrustedInput, type GeminiClientPort } from '../geminiClient.js';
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
          matchScore: { type: 'number' },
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
  filters?: {
    category?: string;
    careerCategory?: string;
    location?: string;
    workMode?: string;
    skills?: string[];
  },
  signal?: AbortSignal,
): Promise<OpportunityRecord[]> {
  const cleanSkills = (filters?.skills || [])
    .map((s) => sanitizeUntrustedInput(s, 60).toLowerCase())
    .filter(Boolean);
  const cleanLocation = filters?.location
    ? sanitizeUntrustedInput(filters.location, 80).toLowerCase()
    : '';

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
    if (filters?.workMode && filters.workMode !== 'All' && item.workMode !== filters.workMode) {
      return false;
    }
    if (cleanLocation && !item.location.toLowerCase().includes(cleanLocation)) {
      return false;
    }
    if (cleanSkills.length > 0) {
      const haystack = `${item.title} ${item.description} ${item.requiredSkills.join(' ')}`.toLowerCase();
      if (!cleanSkills.some((sk) => haystack.includes(sk))) {
        return false;
      }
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
    workMode: o.workMode,
    eligibility: o.eligibility,
    requiredSkills: o.requiredSkills,
    verificationStatus: o.verificationStatus,
  }));

  const prompt = [
    'STUDENT CONTEXT:',
    context.summaryText,
    '',
    `<student_input>OPTIONAL SKILL FILTER: ${cleanSkills.join(', ') || 'None'}</student_input>`,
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
    signal,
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

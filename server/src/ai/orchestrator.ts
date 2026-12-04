import { randomUUID } from 'node:crypto';
import {
  proficiencyLevelSchema,
  type AgentMemory,
  type AgentName,
  type CareerRecommendation,
  type ChatMessage,
  type ChatSession,
  type DifficultyLevel,
  type LearningRoadmap,
  type LearningTask,
  type OpportunityRecord,
  type ProjectItem,
  type SkillAssessmentReport,
  type SkillEntry,
} from '@careerpilot/shared';
import { buildCompactStudentContext } from './contextBuilder.js';
import { geminiClient, type GeminiClientPort } from './geminiClient.js';
import { runCareerDiscoveryAgent } from './agents/careerDiscoveryAgent.js';
import { runSkillGapAgent } from './agents/skillGapAgent.js';
import { runLearningRoadmapAgent } from './agents/learningRoadmapAgent.js';
import { runProjectRecommendationAgent } from './agents/projectRecommendationAgent.js';
import { runOpportunityDiscoveryAgent } from './agents/opportunityDiscoveryAgent.js';
import { runCareerCoachAgent } from './agents/careerCoachAgent.js';
import { store } from '../services/store.js';
import { AppError } from '../middleware/errorHandler.js';

export function detectCoachSpecialistRoutes(message: string): AgentName[] {
  const lower = message.toLowerCase();
  const routes: AgentName[] = [];

  if (
    lower.includes('internship') ||
    lower.includes('hackathon') ||
    lower.includes('scholarship') ||
    lower.includes('opportunit') ||
    lower.includes('fellowship')
  ) {
    routes.push('opportunity_discovery');
  }
  if (
    lower.includes('missing') ||
    lower.includes('skill gap') ||
    lower.includes('ready for') ||
    lower.includes('readiness')
  ) {
    routes.push('skill_gap');
  }
  if (
    lower.includes('which career') ||
    lower.includes('suitable for me') ||
    lower.includes('career path') ||
    lower.includes('career option')
  ) {
    routes.push('career_discovery');
  }
  if (lower.includes('project') || lower.includes('portfolio') || lower.includes('github')) {
    routes.push('project_recommendation');
  }
  if (
    lower.includes('study plan') ||
    lower.includes('learn today') ||
    lower.includes('roadmap') ||
    lower.includes('weekly')
  ) {
    routes.push('learning_roadmap');
  }

  return routes.slice(0, 3);
}

export class CentralOrchestrator {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(private readonly aiClient: GeminiClientPort = geminiClient) {}

  private deduplicate<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key) as Promise<T> | undefined;
    if (existing) return existing;

    const promise = fn().finally(() => {
      this.inFlight.delete(key);
    });
    this.inFlight.set(key, promise);
    return promise;
  }

  private async recordAgentMemory(
    uid: string,
    agent: AgentName,
    summary: string,
    extraPatch: Partial<AgentMemory> = {},
  ): Promise<void> {
    const existing = await store.getAgentMemory(uid);
    const nextRecs = [
      { agent, summary, createdAt: new Date().toISOString() },
      ...(existing?.recentRecommendations || []),
    ].slice(0, 8);

    await store.updateAgentMemory(uid, {
      ...extraPatch,
      recentRecommendations: nextRecs,
    });
  }

  async discoverCareers(
    uid: string,
    input: { focusQuery?: string; categoryFilter?: string },
    signal?: AbortSignal,
  ): Promise<CareerRecommendation[]> {
    const key = `discover:${uid}:${input.categoryFilter || 'All'}:${input.focusQuery || ''}`;
    return this.deduplicate(key, async () => {
      const snapshot = await store.getDashboardSnapshot(uid);
      const context = buildCompactStudentContext(snapshot);

      const recommendations = await runCareerDiscoveryAgent(this.aiClient, context, input, signal);
      const saved = await store.saveCareerPaths(uid, recommendations);

      await this.recordAgentMemory(
        uid,
        'career_discovery',
        `Recommended ${saved.map((c) => c.title).slice(0, 3).join(', ')}`,
      );

      return saved;
    });
  }

  async analyzeSkillGap(
    uid: string,
    input: { targetRole: string; skills?: SkillEntry[] },
    signal?: AbortSignal,
  ): Promise<SkillAssessmentReport> {
    const key = `skills:${uid}:${input.targetRole}`;
    return this.deduplicate(key, async () => {
      const snapshot = await store.getDashboardSnapshot(uid);
      const context = buildCompactStudentContext(snapshot);
      const currentSkills = input.skills ?? snapshot.profile?.existingSkills ?? [];

      const reportDraft = await runSkillGapAgent(
        this.aiClient,
        context,
        {
          targetRole: input.targetRole,
          currentSkills,
        },
        signal,
      );

      const saved = await store.saveSkillAssessment(uid, reportDraft);

      await this.recordAgentMemory(
        uid,
        'skill_gap',
        `${saved.targetRole}: ${saved.readinessEstimate}% AI-estimated readiness`,
        {
          targetCareerRole: saved.targetRole,
          readinessEstimate: saved.readinessEstimate,
          prioritySkillGaps: saved.missingSkills.slice(0, 5).map((m) => m.skill),
        },
      );

      return saved;
    });
  }

  async generateLearningRoadmap(
    uid: string,
    input: {
      targetRole: string;
      durationDays?: 30 | 90;
      focusAreas?: string[];
      regenerate?: boolean;
    },
    signal?: AbortSignal,
  ): Promise<{ roadmap: LearningRoadmap; tasks: LearningTask[] }> {
    const durationDays = input.durationDays === 90 ? 90 : 30;
    const key = `roadmap:${uid}:${input.targetRole}:${durationDays}`;
    return this.deduplicate(key, async () => {
      const snapshot = await store.getDashboardSnapshot(uid);
      const context = buildCompactStudentContext(snapshot);

      const focusAreas =
        input.focusAreas && input.focusAreas.length > 0
          ? input.focusAreas
          : snapshot.latestAssessment?.missingSkills.slice(0, 5).map((s) => s.skill);

      const generated = await runLearningRoadmapAgent(
        this.aiClient,
        context,
        {
          targetRole: input.targetRole,
          durationDays,
          focusAreas,
          availableHoursPerWeek: snapshot.profile?.availableStudyHoursPerWeek,
        },
        signal,
      );

      const saved = await store.saveRoadmapWithTasks(uid, generated.roadmap, generated.tasks);

      await this.recordAgentMemory(
        uid,
        'learning_roadmap',
        `Generated ${durationDays}-day roadmap for ${saved.roadmap.targetRole}`,
        {
          targetCareerRole: saved.roadmap.targetRole,
        },
      );

      await store.createNotification(uid, {
        type: 'milestone',
        title: `${durationDays}-Day Learning Roadmap Ready`,
        message: `Your personalized roadmap for ${saved.roadmap.targetRole} (${saved.tasks.length} daily tasks) has been created.`,
        actionUrl: '/roadmap',
      });

      return saved;
    });
  }

  async recommendProjects(
    uid: string,
    input: { targetRole: string; difficulty: DifficultyLevel; preferredStack?: string[] },
    signal?: AbortSignal,
  ): Promise<Array<Omit<ProjectItem, 'id' | 'uid' | 'createdAt' | 'updatedAt'>>> {
    const key = `projects:${uid}:${input.targetRole}:${input.difficulty}`;
    return this.deduplicate(key, async () => {
      const snapshot = await store.getDashboardSnapshot(uid);
      const context = buildCompactStudentContext(snapshot);

      const recommendations = await runProjectRecommendationAgent(
        this.aiClient,
        context,
        input,
        signal,
      );

      await this.recordAgentMemory(
        uid,
        'project_recommendation',
        `Suggested ${recommendations.length} ${input.difficulty} projects for ${input.targetRole}`,
      );

      return recommendations;
    });
  }

  async matchOpportunities(
    uid: string,
    filters?: {
      category?: string;
      careerCategory?: string;
      location?: string;
      workMode?: string;
      skills?: string[];
    },
    signal?: AbortSignal,
  ): Promise<OpportunityRecord[]> {
    const key = `opps:${uid}:${filters?.category || 'All'}:${filters?.careerCategory || 'All'}:${filters?.workMode || 'All'}:${filters?.location || ''}:${(filters?.skills || []).join(',')}`;
    return this.deduplicate(key, async () => {
      const [snapshot, catalog] = await Promise.all([
        store.getDashboardSnapshot(uid),
        store.listOpportunities(),
      ]);
      const context = buildCompactStudentContext(snapshot);

      const matched = await runOpportunityDiscoveryAgent(
        this.aiClient,
        context,
        catalog,
        filters,
        signal,
      );

      await this.recordAgentMemory(
        uid,
        'opportunity_discovery',
        `Evaluated ${matched.length} curated opportunities for profile alignment`,
      );

      return matched;
    });
  }

  async chatWithCoach(
    uid: string,
    input: { sessionId?: string; message: string },
    signal?: AbortSignal,
  ): Promise<ChatSession> {
    const key = `coach:${uid}:${input.sessionId || 'new'}:${input.message.slice(0, 64)}`;
    return this.deduplicate(key, async () => {
      const [snapshot, existingSession] = await Promise.all([
        store.getDashboardSnapshot(uid),
        input.sessionId ? store.getChatSession(uid, input.sessionId) : Promise.resolve(null),
      ]);
      const context = buildCompactStudentContext(snapshot);

      const session: ChatSession = existingSession ?? {
        id: randomUUID(),
        uid,
        title: input.message.slice(0, 52),
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Gather domain summaries in parallel when a query spans multiple specialist domains
      const routedSpecialists = detectCoachSpecialistRoutes(input.message);
      const specialistParts = await Promise.all(
        routedSpecialists.map(async (agent): Promise<string | null> => {
          if (agent === 'opportunity_discovery') {
            const opps = snapshot.recommendedOpportunities.slice(0, 3);
            return `Opportunity Discovery: Top catalog items are ${opps
              .map((o) => `${o.title} (${o.category}, ${o.verificationStatus})`)
              .join('; ')}`;
          }
          if (agent === 'skill_gap' && snapshot.latestAssessment) {
            return `Skill Gap Analysis (${snapshot.latestAssessment.targetRole}): ${snapshot.latestAssessment.readinessEstimate}% AI-estimated readiness; top gaps: ${snapshot.latestAssessment.missingSkills
              .slice(0, 4)
              .map((m) => `${m.skill} [${m.priority}]`)
              .join(', ')}`;
          }
          if (agent === 'learning_roadmap' && snapshot.todayTasks.length > 0) {
            return `Learning Roadmap: Upcoming tasks are ${snapshot.todayTasks
              .slice(0, 3)
              .map((t) => `Day ${t.day}: ${t.topic} (${t.estimatedMinutes}m)`)
              .join('; ')}`;
          }
          if (agent === 'project_recommendation') {
            return `Project Lab: Saved projects are ${
              snapshot.projects.map((p) => `${p.title} (${p.status})`).join('; ') ||
              'None saved yet'
            }`;
          }
          if (agent === 'career_discovery' && snapshot.savedCareerPaths.length > 0) {
            return `Career Discovery: Saved paths are ${snapshot.savedCareerPaths
              .slice(0, 3)
              .map((c) => `${c.title} (${c.fitScore}% fit)`)
              .join('; ')}`;
          }
          return null;
        }),
      );

      const specialistSummary = specialistParts.filter(Boolean).join('\n');

      const coachResponse = await runCareerCoachAgent(
        this.aiClient,
        context,
        session.messages,
        input.message,
        specialistSummary || undefined,
        signal,
      );

      const now = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: randomUUID(),
        role: 'user',
        content: input.message,
        createdAt: now,
      };

      const mergedAgents = Array.from(
        new Set<AgentName>(['career_coach', ...routedSpecialists, ...coachResponse.agentsConsulted]),
      );

      const assistantMsg: ChatMessage = {
        id: randomUUID(),
        role: 'assistant',
        content: coachResponse.reply,
        agentsConsulted: mergedAgents,
        recommendedActions: coachResponse.recommendedActions,
        ...(coachResponse.proposedAction ? { proposedAction: coachResponse.proposedAction } : {}),
        createdAt: new Date().toISOString(),
      };

      const updatedSession: ChatSession = {
        ...session,
        messages: [...session.messages, userMsg, assistantMsg],
        updatedAt: assistantMsg.createdAt,
      };

      await store.saveChatSession(updatedSession);
      await this.recordAgentMemory(
        uid,
        'career_coach',
        `Coach session updated: ${coachResponse.recommendedActions[0] || 'Provided guidance'}`,
      );

      return updatedSession;
    });
  }

  async generateWeeklySummary(
    uid: string,
    signal?: AbortSignal,
  ): Promise<{
    summary: string;
    recommendedActions: string[];
  }> {
    const key = `weekly-summary:${uid}`;
    return this.deduplicate(key, async () => {
      const snapshot = await store.getDashboardSnapshot(uid);
      const context = buildCompactStudentContext(snapshot);

      const result = await runCareerCoachAgent(
        this.aiClient,
        context,
        [],
        'Generate a concise weekly career summary covering my completed roadmap tasks, active projects, top skill gaps, and top 3 priorities for next week.',
        undefined,
        signal,
      );

      await store.updateAgentMemory(uid, {
        weeklySummary: result.reply,
      });

      await store.createNotification(uid, {
        type: 'ai_insight',
        title: 'Weekly Career Coach Summary Ready',
        message: result.reply.slice(0, 180),
        actionUrl: '/coach',
      });

      return {
        summary: result.reply,
        recommendedActions: result.recommendedActions,
      };
    });
  }

  async confirmCoachAction(
    uid: string,
    input: { sessionId: string; messageId: string; decision: 'confirmed' | 'dismissed' },
  ): Promise<ChatSession> {
    const session = await store.getChatSession(uid, input.sessionId);
    if (!session) {
      throw new AppError('Chat session not found', 404, 'NOT_FOUND');
    }

    const targetMsg = session.messages.find((m) => m.id === input.messageId);
    if (!targetMsg || !targetMsg.proposedAction) {
      throw new AppError('Proposed action not found', 404, 'NOT_FOUND');
    }
    if (targetMsg.proposedAction.status !== 'pending_confirmation') {
      throw new AppError('Action has already been resolved', 400, 'ALREADY_RESOLVED');
    }

    if (input.decision === 'confirmed') {
      const profile = await store.getProfile(uid);
      if (!profile) {
        throw new AppError(
          'Complete your profile before applying profile updates.',
          400,
          'PROFILE_REQUIRED',
        );
      }

      if (targetMsg.proposedAction.type === 'update_target_role') {
        const nextRole = String(targetMsg.proposedAction.payload.targetCareerRole || '')
          .trim()
          .slice(0, 120);
        if (nextRole) {
          await store.upsertProfile(uid, {
            ...profile,
            targetCareerRole: nextRole,
            preferredJobRoles: Array.from(new Set([nextRole, ...profile.preferredJobRoles])),
          });
        }
      } else if (targetMsg.proposedAction.type === 'add_skill') {
        const skillName = String(targetMsg.proposedAction.payload.skillName || '')
          .trim()
          .slice(0, 80);
        const parsedLevel = proficiencyLevelSchema.safeParse(targetMsg.proposedAction.payload.level);
        const level: SkillEntry['level'] = parsedLevel.success ? parsedLevel.data : 'beginner';
        if (skillName) {
          const exists = profile.existingSkills.some(
            (s) => s.name.toLowerCase() === skillName.toLowerCase(),
          );
          if (!exists) {
            await store.upsertProfile(uid, {
              ...profile,
              existingSkills: [
                ...profile.existingSkills,
                {
                  name: skillName,
                  level,
                  verified: false,
                  source: 'self_reported',
                  updatedAt: new Date().toISOString(),
                },
              ],
            });
          }
        }
      }
    }

    const updatedSession: ChatSession = {
      ...session,
      messages: session.messages.map((m) =>
        m.id === input.messageId && m.proposedAction
          ? {
              ...m,
              proposedAction: {
                ...m.proposedAction,
                status: input.decision,
              },
            }
          : m,
      ),
      updatedAt: new Date().toISOString(),
    };

    return store.saveChatSession(updatedSession);
  }
}

export const orchestrator = new CentralOrchestrator();

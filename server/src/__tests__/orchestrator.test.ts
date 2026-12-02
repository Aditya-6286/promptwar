import { describe, expect, it } from 'vitest';
import { CURATED_OPPORTUNITIES } from '@careerpilot/shared';
import type { GeminiClientPort, GeminiStructuredRequest } from '../ai/geminiClient.js';
import { CentralOrchestrator, detectCoachSpecialistRoutes } from '../ai/orchestrator.js';
import { store } from '../services/store.js';

function createMockGeminiClient(onCall?: (agentName: string) => void): GeminiClientPort {
  return {
    async generateStructured<T>(request: GeminiStructuredRequest<T>): Promise<T> {
      onCall?.(request.agentName);
      if (request.agentName === 'Career Discovery Agent') {
        return {
          recommendations: [
            {
              title: 'AI/ML Engineer',
              category: 'Technology',
              fitScore: 88,
              description: 'Designs and deploys applied machine learning systems.',
              reasoning: 'Strong match with Python background and AI interest.',
              requiredSkills: ['Python', 'PyTorch', 'SQL'],
              recommendedQualifications: ['B.Tech CS'],
              learningRequirements: ['Deep Learning', 'RAG'],
              careerOpportunities: ['Applied AI Engineer'],
              suggestedProjects: ['RAG Study Assistant'],
              alternativePathways: ['Data Scientist'],
              relevantIndustries: ['SaaS', 'FinTech'],
            },
            {
              title: 'Data Scientist',
              category: 'Technology',
              fitScore: 82,
              description: 'Analyzes complex datasets and builds predictive models.',
              reasoning: 'Matches analytical coursework.',
              requiredSkills: ['Python', 'Statistics', 'SQL'],
              recommendedQualifications: ['STEM Degree'],
              learningRequirements: ['Experiment Design'],
              careerOpportunities: ['Junior Data Scientist'],
              suggestedProjects: ['Retention Predictor'],
              alternativePathways: ['Data Analyst'],
              relevantIndustries: ['E-Commerce'],
            },
            {
              title: 'Product Manager',
              category: 'Business',
              fitScore: 74,
              description: 'Leads product strategy and cross-functional delivery.',
              reasoning: 'Good blend of technical and product curiosity.',
              requiredSkills: ['Product Strategy', 'User Discovery', 'Analytics'],
              recommendedQualifications: ['Any Degree'],
              learningRequirements: ['PRD Writing'],
              careerOpportunities: ['APM'],
              suggestedProjects: ['Onboarding Teardown'],
              alternativePathways: ['Business Analyst'],
              relevantIndustries: ['EdTech'],
            },
          ],
        } as unknown as T;
      }

      if (request.agentName === 'Skill Gap Analysis Agent') {
        return {
          readinessEstimate: 62,
          summary: 'Solid Python fundamentals; focus next on SQL and ML deployment.',
          missingSkills: [
            {
              skill: 'SQL',
              currentLevel: 'beginner',
              targetLevel: 'intermediate',
              priority: 'critical',
              gapScore: 65,
              recommendation: 'Practice joins, CTEs, and window functions.',
              estimatedHours: 20,
            },
            {
              skill: 'PyTorch',
              currentLevel: 'none',
              targetLevel: 'intermediate',
              priority: 'high',
              gapScore: 80,
              recommendation: 'Build a neural classifier from scratch.',
              estimatedHours: 35,
            },
            {
              skill: 'Docker',
              currentLevel: 'none',
              targetLevel: 'beginner',
              priority: 'medium',
              gapScore: 50,
              recommendation: 'Containerize a FastAPI or Express service.',
              estimatedHours: 12,
            },
          ],
          recommendedLearningOrder: ['SQL', 'PyTorch', 'Docker'],
        } as unknown as T;
      }

      if (request.agentName === 'Learning Roadmap Agent') {
        const tasks = Array.from({ length: 30 }, (_, idx) => {
          const day = idx + 1;
          return {
            day,
            week: Math.min(4, Math.ceil(day / 7)),
            topic: `Day ${day} Core Concept`,
            objective: `Master milestone objective ${day}`,
            description: `Focused study block and hands-on exercise for day ${day}.`,
            resourceTitle: 'Python Official Docs',
            resourceUrl: 'https://docs.python.org/3/',
            estimatedMinutes: 60,
          };
        });
        return {
          title: '30-Day AI/ML Acceleration Plan',
          overview: 'Structured path closing SQL, PyTorch, and deployment gaps.',
          weeklyMilestones: [
            { week: 1, title: 'Data & SQL Core', goal: 'Master SQL', deliverable: '10 SQL queries' },
            { week: 2, title: 'ML Foundations', goal: 'Scikit-learn', deliverable: 'Baseline model' },
            { week: 3, title: 'Deep Learning', goal: 'PyTorch', deliverable: 'Trained classifier' },
            { week: 4, title: 'Deployment', goal: 'Docker & API', deliverable: 'Live API repo' },
          ],
          tasks,
        } as unknown as T;
      }

      if (request.agentName === 'Project Recommendation Agent') {
        return {
          projects: [
            {
              title: 'Course Syllabus RAG Assistant',
              difficulty: 'Intermediate',
              problemStatement: 'Students struggle to search dense lecture PDFs quickly.',
              description: 'Retrieval-augmented study assistant with grounded citations.',
              requiredSkills: ['Python', 'Embeddings', 'REST APIs'],
              techStack: ['TypeScript', 'Node.js', 'Gemini API'],
              architectureOverview: 'Chunking pipeline -> Vector search -> Grounded LLM synthesis.',
              implementationStages: [
                { id: 's1', title: 'Document Parser', description: 'Extract clean text chunks' },
                { id: 's2', title: 'Retrieval API', description: 'Rank relevant passages' },
                { id: 's3', title: 'Citation UI', description: 'Display source snippets' },
              ],
              expectedOutcome: 'Deployed Q&A app with verified citation links.',
              githubChecklist: ['Architecture README', 'Unit tests', '.env.example'],
              portfolioTips: ['Measure retrieval latency and accuracy'],
            },
            {
              title: 'Placement Skill Gap Classifier',
              difficulty: 'Intermediate',
              problemStatement: 'Students need fast feedback on job description alignment.',
              description: 'NLP tool comparing resumes with target job postings.',
              requiredSkills: ['Python', 'NLP', 'SQL'],
              techStack: ['Python', 'Scikit-Learn', 'FastAPI'],
              architectureOverview: 'Text normalization -> TF-IDF/Embeddings -> Gap scoring.',
              implementationStages: [
                { id: 's1', title: 'Dataset Prep', description: 'Collect sample JDs' },
                { id: 's2', title: 'Scoring Engine', description: 'Compute skill overlap' },
                { id: 's3', title: 'Evaluation Report', description: 'Log precision metrics' },
              ],
              expectedOutcome: 'Reproducible notebook and REST endpoint.',
              githubChecklist: ['Clear README', 'Sample dataset', 'Evaluation metrics'],
              portfolioTips: ['Highlight error analysis in README'],
            },
          ],
        } as unknown as T;
      }

      if (request.agentName === 'Opportunity Discovery Agent') {
        return {
          matches: CURATED_OPPORTUNITIES.slice(0, 3).map((opp, idx) => ({
            id: opp.id,
            matchScore: 90 - idx * 8,
            matchReason: `Strong match for ${opp.title} based on student skills.`,
          })),
        } as unknown as T;
      }

      // Personal Career Coach Agent
      return {
        reply:
          'Based on your saved profile and 62% readiness estimate, prioritize SQL today before starting your RAG project.',
        agentsConsulted: ['career_coach', 'skill_gap'],
        recommendedActions: [
          'Complete Day 1 SQL task',
          'Update target role if shifting focus',
        ],
        proposedAction: {
          type: 'update_target_role',
          label: 'Set Target Role to AI/ML Engineer',
          description: 'Aligns your roadmap and skill gap benchmark with AI/ML Engineer.',
          value: 'AI/ML Engineer',
        },
      } as unknown as T;
    },
  };
}

describe('CentralOrchestrator & 6 Specialised Agents', () => {
  const uid = 'test-student-orch-1';

  it('executes complete student journey across all 6 agents and requires confirmation for profile mutation', async () => {
    await store.upsertProfile(uid, {
      name: 'Aarav Sharma',
      email: 'aarav@university.edu',
      college: 'NIT Sample Institute',
      degree: 'B.Tech',
      department: 'Computer Science',
      academicYear: '3rd Year',
      graduationYear: '2027',
      careerInterests: ['Artificial Intelligence', 'Backend Systems'],
      preferredJobRoles: ['Software Developer'],
      targetCareerRole: 'Software Developer',
      careerAmbitions: 'Build production AI systems',
      existingSkills: [{ name: 'Python', level: 'intermediate', source: 'self_reported' }],
      experienceLevel: 'some_projects',
      preferredIndustries: ['SaaS', 'AI'],
      learningPreferences: ['Hands-on Projects'],
      availableStudyHoursPerWeek: 12,
      preferredLearningResources: ['Official Docs'],
      existingCertifications: [],
      previousProjects: ['Campus CLI Tool'],
      onboardingCompleted: true,
    });

    const orchestrator = new CentralOrchestrator(createMockGeminiClient());

    const careers = await orchestrator.discoverCareers(uid, {});
    expect(careers.length).toBeGreaterThanOrEqual(3);
    expect(careers[0].isAiEstimate).toBe(true);

    const assessment = await orchestrator.analyzeSkillGap(uid, { targetRole: 'AI/ML Engineer' });
    expect(assessment.readinessEstimate).toBe(62);
    expect(assessment.verificationLabel).toBe('AI-Estimated Gap Analysis');

    const roadmapRes = await orchestrator.generateLearningRoadmap(uid, {
      targetRole: 'AI/ML Engineer',
    });
    expect(roadmapRes.tasks).toHaveLength(30);
    expect(roadmapRes.roadmap.weeklyMilestones).toHaveLength(4);

    const projects = await orchestrator.recommendProjects(uid, {
      targetRole: 'AI/ML Engineer',
      difficulty: 'Intermediate',
    });
    expect(projects.length).toBeGreaterThanOrEqual(2);

    const matchedOpps = await orchestrator.matchOpportunities(uid, {});
    expect(matchedOpps.length).toBeGreaterThan(0);
    expect(matchedOpps[0].verificationStatus).toBeDefined();

    const session = await orchestrator.chatWithCoach(uid, {
      message: 'Which skills am I missing for an internship?',
    });
    const lastMsg = session.messages[session.messages.length - 1];
    expect(lastMsg.role).toBe('assistant');
    expect(lastMsg.agentsConsulted).toContain('skill_gap');
    expect(lastMsg.proposedAction?.status).toBe('pending_confirmation');

    // Profile must NOT have changed before confirmation
    const beforeConfirm = await store.getProfile(uid);
    expect(beforeConfirm?.targetCareerRole).toBe('Software Developer');

    // Confirm proposed action
    const updatedSession = await orchestrator.confirmCoachAction(uid, {
      sessionId: session.id,
      messageId: lastMsg.id,
      decision: 'confirmed',
    });
    expect(
      updatedSession.messages[updatedSession.messages.length - 1].proposedAction?.status,
    ).toBe('confirmed');

    const afterConfirm = await store.getProfile(uid);
    expect(afterConfirm?.targetCareerRole).toBe('AI/ML Engineer');
  });

  it('supports 90-day mastery roadmaps, multi-agent routing, deduplication, and weekly summaries', async () => {
    let callCount = 0;
    const orchestrator = new CentralOrchestrator(
      createMockGeminiClient(() => {
        callCount += 1;
      }),
    );

    // Concurrent identical requests deduplicate to 1 Gemini invocation
    const [r1, r2] = await Promise.all([
      orchestrator.discoverCareers(uid, { focusQuery: 'AI roles' }),
      orchestrator.discoverCareers(uid, { focusQuery: 'AI roles' }),
    ]);
    expect(r1).toHaveLength(r2.length);
    expect(callCount).toBe(1);

    // 90-day roadmap runs 3 parallel 30-day blocks and produces 90 sequential daily tasks
    const roadmap90 = await orchestrator.generateLearningRoadmap(uid, {
      targetRole: 'AI/ML Engineer',
      durationDays: 90,
    });
    expect(roadmap90.roadmap.totalDays).toBe(90);
    expect(roadmap90.roadmap.weeklyMilestones).toHaveLength(12);
    expect(roadmap90.tasks).toHaveLength(90);
    expect(roadmap90.tasks[89].day).toBe(90);

    // Multi-domain route detection
    const routes = detectCoachSpecialistRoutes(
      'Am I ready for an internship and what portfolio project should I build?',
    );
    expect(routes).toContain('opportunity_discovery');
    expect(routes).toContain('skill_gap');
    expect(routes).toContain('project_recommendation');

    // Weekly summary updates agent memory and creates notification
    const summaryRes = await orchestrator.generateWeeklySummary(uid);
    expect(summaryRes.summary.length).toBeGreaterThan(10);
    const mem = await store.getAgentMemory(uid);
    expect(mem?.weeklySummary).toBe(summaryRes.summary);
  });
});

import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURATED_OPPORTUNITIES } from '@careerpilot/shared';
import { AppError } from '../middleware/errorHandler.js';

process.env.NODE_ENV = 'test';
process.env.ALLOW_LOCAL_DEV_MODE = 'true';

const mockGenerateStructured = vi.fn();

vi.mock('../ai/geminiClient.js', async () => {
  const actual = await vi.importActual<typeof import('../ai/geminiClient.js')>(
    '../ai/geminiClient.js',
  );
  return {
    ...actual,
    geminiClient: {
      generateStructured: mockGenerateStructured,
    },
  };
});

let app: ReturnType<Awaited<typeof import('../app.js')>['createApp']>;

beforeAll(async () => {
  const mod = await import('../app.js');
  app = mod.createApp();
});

beforeEach(() => {
  mockGenerateStructured.mockReset();
  mockGenerateStructured.mockImplementation(async ({ agentName }) => {
    if (agentName === 'Career Discovery Agent') {
      return {
        recommendations: [
          {
            title: 'AI/ML Engineer',
            category: 'Technology',
            fitScore: 92,
            description: 'Builds production AI models and inference services.',
            reasoning: 'Strong match with Python and ML interest.',
            requiredSkills: ['Python', 'PyTorch', 'SQL'],
            recommendedQualifications: ['B.Tech CSE'],
            learningRequirements: ['Deep Learning'],
            careerOpportunities: ['ML Engineer'],
            suggestedProjects: ['RAG Study Assistant'],
            alternativePathways: ['Data Scientist'],
            relevantIndustries: ['SaaS'],
          },
          {
            title: 'Data Scientist',
            category: 'Technology',
            fitScore: 84,
            description: 'Analyzes experiments and predictive modeling.',
            reasoning: 'Matches analytical foundation.',
            requiredSkills: ['Python', 'Statistics'],
            recommendedQualifications: ['STEM'],
            learningRequirements: ['Experimentation'],
            careerOpportunities: ['Data Scientist'],
            suggestedProjects: ['Churn Predictor'],
            alternativePathways: ['Data Analyst'],
            relevantIndustries: ['FinTech'],
          },
          {
            title: 'Product Manager',
            category: 'Business',
            fitScore: 76,
            description: 'Leads product roadmap and metrics.',
            reasoning: 'Strong communication plus engineering context.',
            requiredSkills: ['Strategy', 'Analytics'],
            recommendedQualifications: ['Any Degree'],
            learningRequirements: ['PRDs'],
            careerOpportunities: ['APM'],
            suggestedProjects: ['Onboarding Teardown'],
            alternativePathways: ['Business Analyst'],
            relevantIndustries: ['EdTech'],
          },
        ],
      };
    }
    if (agentName === 'Skill Gap Analysis Agent') {
      return {
        readinessEstimate: 71,
        summary: 'Ready for intermediate projects; strengthen SQL and PyTorch.',
        missingSkills: [
          {
            skill: 'PyTorch',
            currentLevel: 'beginner',
            targetLevel: 'intermediate',
            priority: 'critical',
            gapScore: 60,
            recommendation: 'Train a baseline neural classifier.',
            estimatedHours: 24,
          },
          {
            skill: 'SQL',
            currentLevel: 'beginner',
            targetLevel: 'intermediate',
            priority: 'high',
            gapScore: 50,
            recommendation: 'Practice CTEs and window functions.',
            estimatedHours: 14,
          },
          {
            skill: 'Docker',
            currentLevel: 'none',
            targetLevel: 'beginner',
            priority: 'medium',
            gapScore: 45,
            recommendation: 'Containerize an Express REST API.',
            estimatedHours: 8,
          },
        ],
        recommendedLearningOrder: ['SQL', 'PyTorch', 'Docker'],
      };
    }
    if (agentName === 'Learning Roadmap Agent') {
      return {
        title: '30-Day Intensive Plan',
        overview: 'Structured sprint for guest judges.',
        weeklyMilestones: [
          { week: 1, title: 'Foundations', goal: 'SQL & Python', deliverable: 'Repo 1' },
          { week: 2, title: 'Modeling', goal: 'Scikit-learn', deliverable: 'Repo 2' },
          { week: 3, title: 'Deep Learning', goal: 'PyTorch', deliverable: 'Repo 3' },
          { week: 4, title: 'Production', goal: 'Docker deploy', deliverable: 'Live URL' },
        ],
        tasks: Array.from({ length: 30 }, (_, i) => ({
          day: i + 1,
          week: Math.min(4, Math.floor(i / 7) + 1),
          topic: `Topic ${i + 1}`,
          objective: `Complete milestone ${i + 1}`,
          description: `Study and build project increment for day ${i + 1}.`,
          resourceTitle: 'Official Docs',
          resourceUrl: 'https://docs.python.org/3/',
          estimatedMinutes: 45,
        })),
      };
    }
    if (agentName === 'Project Recommendation Agent') {
      return {
        projects: [
          {
            title: 'AI Study Copilot',
            difficulty: 'Intermediate',
            problemStatement: 'Students struggle to revise dense lecture notes quickly.',
            description: 'Document retrieval assistant with grounded citations.',
            requiredSkills: ['TypeScript', 'Gemini API'],
            techStack: ['React', 'Node.js', 'Gemini'],
            architectureOverview: 'Frontend SPA -> Express API -> Gemini Structured Output',
            implementationStages: [
              { id: 's1', title: 'Ingestion', description: 'Chunk lecture notes' },
              { id: 's2', title: 'Query API', description: 'Return grounded answers' },
              { id: 's3', title: 'Evaluation', description: 'Measure citation accuracy' },
            ],
            expectedOutcome: 'Deployed demo app with architecture README.',
            githubChecklist: ['Architecture README', 'Automated tests', '.env.example'],
            portfolioTips: ['Include sample evaluation metrics'],
          },
          {
            title: 'Placement Readiness Tracker',
            difficulty: 'Intermediate',
            problemStatement: 'Track internship skill gaps alongside weekly projects.',
            description: 'Full-stack analytics dashboard for students.',
            requiredSkills: ['SQL', 'React'],
            techStack: ['React', 'Express', 'Recharts'],
            architectureOverview: 'Client -> REST API -> Analytics Aggregator',
            implementationStages: [
              { id: 's1', title: 'Data Model', description: 'Design Zod schemas' },
              { id: 's2', title: 'Charts UI', description: 'Build accessible charts' },
              { id: 's3', title: 'QA Suite', description: 'Add Supertest API tests' },
            ],
            expectedOutcome: 'Interactive student tracker on Cloud Run.',
            githubChecklist: ['Clear README', 'Schema tests', 'CI scripts'],
            portfolioTips: ['Document API contract clearly'],
          },
        ],
      };
    }
    if (agentName === 'Opportunity Discovery Agent') {
      return {
        matches: CURATED_OPPORTUNITIES.slice(0, 2).map((opp, idx) => ({
          id: opp.id,
          matchScore: 92 - idx * 7,
          matchReason: `Aligned with student background for ${opp.title}.`,
        })),
      };
    }

    return {
      reply: 'Focus on SQL window functions today and test your RAG retrieval endpoint.',
      agentsConsulted: ['career_coach', 'skill_gap'],
      recommendedActions: ['Run Day 4 roadmap task', 'Practice SQL joins'],
      proposedAction: {
        type: 'add_skill',
        label: 'Add PyTorch skill',
        description: 'Record PyTorch as beginner in your skill inventory.',
        value: 'PyTorch',
        proficiency: 'beginner',
      },
    };
  });
});

describe('All 6 AI HTTP Endpoints in Login-Free Guest Mode', () => {
  it('executes all six AI agents + weekly summary + action confirmation using a Guest session token', async () => {
    const guestRes = await request(app).post('/api/guest/session');
    expect(guestRes.status).toBe(201);
    const authHeader = `Guest ${guestRes.body.token}`;

    // 1. Career Discovery
    const careersRes = await request(app)
      .post('/api/ai/career-discovery')
      .set('Authorization', authHeader)
      .send({ focusQuery: 'AI roles', categoryFilter: 'All' });
    expect(careersRes.status).toBe(200);
    expect(careersRes.body.recommendations.length).toBeGreaterThanOrEqual(3);

    // 2. Skill Gap Analysis
    const skillsRes = await request(app)
      .post('/api/ai/skill-analysis')
      .set('Authorization', authHeader)
      .send({ targetRole: 'AI/ML Engineer' });
    expect(skillsRes.status).toBe(200);
    expect(skillsRes.body.report.readinessEstimate).toBe(71);

    // 3. Learning Roadmap
    const roadmapRes = await request(app)
      .post('/api/ai/learning-roadmap')
      .set('Authorization', authHeader)
      .send({ targetRole: 'AI/ML Engineer', durationDays: 30 });
    expect(roadmapRes.status).toBe(200);
    expect(roadmapRes.body.tasks).toHaveLength(30);

    // 4. Project Recommendation
    const projRes = await request(app)
      .post('/api/ai/project-recommendation')
      .set('Authorization', authHeader)
      .send({ targetRole: 'AI/ML Engineer', difficulty: 'Intermediate' });
    expect(projRes.status).toBe(200);
    expect(projRes.body.projects.length).toBeGreaterThanOrEqual(2);

    // 5. Opportunity Matching
    const oppRes = await request(app)
      .post('/api/ai/opportunity-matching')
      .set('Authorization', authHeader)
      .send({ workMode: 'Remote' });
    expect(oppRes.status).toBe(200);
    expect(oppRes.body.opportunities.length).toBeGreaterThan(0);

    // 6. Personal Career Coach + Weekly Summary + Confirm Action
    const coachRes = await request(app)
      .post('/api/ai/career-coach')
      .set('Authorization', authHeader)
      .send({ message: 'Which skills am I missing for an AI internship?' });
    expect(coachRes.status).toBe(200);
    const session = coachRes.body.session;
    const assistantMsg = session.messages[session.messages.length - 1];
    expect(assistantMsg.proposedAction.status).toBe('pending_confirmation');

    const confirmRes = await request(app)
      .post('/api/ai/career-coach/confirm-action')
      .set('Authorization', authHeader)
      .send({
        sessionId: session.id,
        messageId: assistantMsg.id,
        decision: 'confirmed',
      });
    expect(confirmRes.status).toBe(200);

    const profRes = await request(app)
      .get('/api/profile')
      .set('Authorization', authHeader);
    expect(
      profRes.body.profile.existingSkills.some(
        (s: { name: string }) => s.name === 'PyTorch',
      ),
    ).toBe(true);

    const summaryRes = await request(app)
      .post('/api/ai/career-coach/weekly-summary')
      .set('Authorization', authHeader);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.summary).toContain('SQL');
  });

  it('validates invalid AI requests and propagates Gemini errors cleanly without crashing', async () => {
    const guestRes = await request(app).post('/api/guest/session');
    const authHeader = `Guest ${guestRes.body.token}`;

    // Empty message rejected by Zod
    const emptyCoach = await request(app)
      .post('/api/ai/career-coach')
      .set('Authorization', authHeader)
      .send({ message: '   ' });
    expect(emptyCoach.status).toBe(400);
    expect(emptyCoach.body.code).toBe('VALIDATION_ERROR');

    // Invalid project difficulty rejected
    const badDifficulty = await request(app)
      .post('/api/ai/project-recommendation')
      .set('Authorization', authHeader)
      .send({ targetRole: 'AI Engineer', difficulty: 'Impossible' });
    expect(badDifficulty.status).toBe(400);
    expect(badDifficulty.body.code).toBe('VALIDATION_ERROR');

    // Unauthenticated AI request returns 401
    const unauth = await request(app)
      .post('/api/ai/career-discovery')
      .send({ focusQuery: 'AI' });
    expect(unauth.status).toBe(401);

    // Propagates 429 quota exceeded cleanly
    mockGenerateStructured.mockRejectedValueOnce(
      new AppError('Gemini quota exceeded', 429, 'AI_QUOTA_EXCEEDED'),
    );
    const quotaFail = await request(app)
      .post('/api/ai/skill-analysis')
      .set('Authorization', authHeader)
      .send({ targetRole: 'Data Analyst' });
    expect(quotaFail.status).toBe(429);
    expect(quotaFail.body.code).toBe('AI_QUOTA_EXCEEDED');

    // Propagates 504 timeout cleanly
    mockGenerateStructured.mockRejectedValueOnce(
      new AppError('Agent timed out', 504, 'AI_TIMEOUT'),
    );
    const timeoutFail = await request(app)
      .post('/api/ai/career-discovery')
      .set('Authorization', authHeader)
      .send({ focusQuery: 'ML' });
    expect(timeoutFail.status).toBe(504);
    expect(timeoutFail.body.code).toBe('AI_TIMEOUT');
  });
});

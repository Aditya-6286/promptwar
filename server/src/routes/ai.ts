import { Router } from 'express';
import {
  careerCoachRequestSchema,
  careerDiscoveryRequestSchema,
  confirmCoachActionSchema,
  learningRoadmapRequestSchema,
  opportunityMatchingRequestSchema,
  projectRecommendationRequestSchema,
  skillAnalysisRequestSchema,
} from '@careerpilot/shared';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { orchestrator } from '../ai/orchestrator.js';
import { store } from '../services/store.js';

export const aiRouter = Router();

aiRouter.use(requireAuth);

aiRouter.post(
  '/career-discovery',
  validateBody(careerDiscoveryRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await orchestrator.discoverCareers(req.user!.uid, req.body);
      res.json({ recommendations: data });
    } catch (err) {
      next(err);
    }
  },
);

aiRouter.post(
  '/skill-analysis',
  validateBody(skillAnalysisRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const report = await orchestrator.analyzeSkillGap(req.user!.uid, req.body);
      res.json({ report });
    } catch (err) {
      next(err);
    }
  },
);

aiRouter.post(
  '/learning-roadmap',
  validateBody(learningRoadmapRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await orchestrator.generateLearningRoadmap(req.user!.uid, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

aiRouter.post(
  '/project-recommendation',
  validateBody(projectRecommendationRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const projects = await orchestrator.recommendProjects(req.user!.uid, req.body);
      res.json({ projects });
    } catch (err) {
      next(err);
    }
  },
);

aiRouter.post(
  '/opportunity-matching',
  validateBody(opportunityMatchingRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const opportunities = await orchestrator.matchOpportunities(req.user!.uid, req.body);
      res.json({ opportunities });
    } catch (err) {
      next(err);
    }
  },
);

aiRouter.post(
  '/career-coach',
  validateBody(careerCoachRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const session = await orchestrator.chatWithCoach(req.user!.uid, req.body);
      res.json({ session });
    } catch (err) {
      next(err);
    }
  },
);

aiRouter.get('/career-coach/sessions', async (req: AuthenticatedRequest, res, next) => {
  try {
    const sessions = await store.listChatSessions(req.user!.uid);
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
});

aiRouter.delete('/career-coach/sessions/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    await store.deleteChatSession(req.user!.uid, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/career-coach/weekly-summary', async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await orchestrator.generateWeeklySummary(req.user!.uid);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post(
  '/career-coach/confirm-action',
  validateBody(confirmCoachActionSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const session = await orchestrator.confirmCoachAction(req.user!.uid, req.body);
      res.json({ session });
    } catch (err) {
      next(err);
    }
  },
);

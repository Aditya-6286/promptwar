import { Router } from 'express';
import {
  applicationCreateSchema,
  applicationUpdateSchema,
  CAREER_CATALOG,
  profileUpsertSchema,
  projectCreateSchema,
  projectUpdateSchema,
  toggleTaskSchema,
  userPreferencesSchema,
} from '@careerpilot/shared';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { store } from '../services/store.js';

export const studentRouter = Router();

// Public catalog endpoint for career directory exploration
studentRouter.get('/careers/catalog', (_req, res) => {
  res.json({ careers: CAREER_CATALOG });
});

studentRouter.use(requireAuth);

studentRouter.get('/profile', async (req: AuthenticatedRequest, res, next) => {
  try {
    const [account, profile] = await Promise.all([
      store.getUserAccount(req.user!.uid),
      store.getProfile(req.user!.uid),
    ]);
    res.json({ account, profile });
  } catch (err) {
    next(err);
  }
});

studentRouter.put(
  '/profile',
  validateBody(profileUpsertSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const profile = await store.upsertProfile(req.user!.uid, req.body);
      await store.upsertUserAccount(req.user!.uid, profile.email, profile.name);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  },
);

studentRouter.put(
  '/settings/preferences',
  validateBody(userPreferencesSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const existing = await store.getUserAccount(req.user!.uid);
      const account = await store.upsertUserAccount(
        req.user!.uid,
        existing?.email || req.user!.email || '',
        existing?.displayName || 'Student',
        req.body,
      );
      res.json({ account });
    } catch (err) {
      next(err);
    }
  },
);

studentRouter.get('/dashboard', async (req: AuthenticatedRequest, res, next) => {
  try {
    const snapshot = await store.getDashboardSnapshot(req.user!.uid);
    res.json(snapshot);
  } catch (err) {
    next(err);
  }
});

studentRouter.get('/careers/saved', async (req: AuthenticatedRequest, res, next) => {
  try {
    const careers = await store.listCareerPaths(req.user!.uid);
    res.json({ careers });
  } catch (err) {
    next(err);
  }
});

studentRouter.get('/skills/assessments', async (req: AuthenticatedRequest, res, next) => {
  try {
    const assessments = await store.listSkillAssessments(req.user!.uid);
    res.json({ assessments });
  } catch (err) {
    next(err);
  }
});

studentRouter.get('/roadmap', async (req: AuthenticatedRequest, res, next) => {
  try {
    const bundle = await store.getLatestRoadmapAndTasks(req.user!.uid);
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

studentRouter.post(
  '/roadmap/tasks',
  validateBody(toggleTaskSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await store.toggleLearningTask(
        req.user!.uid,
        req.body.taskId,
        req.body.completed,
      );
      if (result.roadmap) {
        await store.updateAgentMemory(req.user!.uid, {
          completedTaskCount: result.roadmap.completedCount,
        });
      }
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

studentRouter.get('/projects', async (req: AuthenticatedRequest, res, next) => {
  try {
    const projects = await store.listProjects(req.user!.uid);
    res.json({ projects });
  } catch (err) {
    next(err);
  }
});

studentRouter.post(
  '/projects',
  validateBody(projectCreateSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const project = await store.createProject(req.user!.uid, req.body);
      const all = await store.listProjects(req.user!.uid);
      await store.updateAgentMemory(req.user!.uid, {
        activeProjectTitles: all.filter((p) => p.status !== 'completed').map((p) => p.title),
      });
      res.status(201).json({ project });
    } catch (err) {
      next(err);
    }
  },
);

studentRouter.patch(
  '/projects/:id',
  validateBody(projectUpdateSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const project = await store.updateProject(req.user!.uid, String(req.params.id), req.body);
      const all = await store.listProjects(req.user!.uid);
      await store.updateAgentMemory(req.user!.uid, {
        activeProjectTitles: all.filter((p) => p.status !== 'completed').map((p) => p.title),
      });
      res.json({ project });
    } catch (err) {
      next(err);
    }
  },
);

studentRouter.delete('/projects/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    await store.deleteProject(req.user!.uid, String(req.params.id));
    const all = await store.listProjects(req.user!.uid);
    await store.updateAgentMemory(req.user!.uid, {
      activeProjectTitles: all.filter((p) => p.status !== 'completed').map((p) => p.title),
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

studentRouter.get('/opportunities', async (req: AuthenticatedRequest, res, next) => {
  try {
    const [opportunities, applications] = await Promise.all([
      store.listOpportunities(),
      store.listApplications(req.user!.uid),
    ]);
    res.json({ opportunities, applications });
  } catch (err) {
    next(err);
  }
});

studentRouter.post(
  '/applications',
  validateBody(applicationCreateSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const application = await store.saveApplication(req.user!.uid, req.body);
      res.status(201).json({ application });
    } catch (err) {
      next(err);
    }
  },
);

studentRouter.patch(
  '/applications/:id',
  validateBody(applicationUpdateSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const application = await store.updateApplication(
        req.user!.uid,
        String(req.params.id),
        req.body,
      );
      res.json({ application });
    } catch (err) {
      next(err);
    }
  },
);

studentRouter.delete('/applications/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    await store.deleteApplication(req.user!.uid, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

studentRouter.get('/notifications', async (req: AuthenticatedRequest, res, next) => {
  try {
    const notifications = await store.listNotifications(req.user!.uid);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

studentRouter.post('/notifications/read-all', async (req: AuthenticatedRequest, res, next) => {
  try {
    await store.markAllNotificationsRead(req.user!.uid);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

studentRouter.post('/notifications/:id/read', async (req: AuthenticatedRequest, res, next) => {
  try {
    await store.markNotificationRead(req.user!.uid, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

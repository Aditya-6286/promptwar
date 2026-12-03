import { randomUUID } from 'node:crypto';
import type {
  AgentMemory,
  ApplicationStatus,
  CareerRecommendation,
  ChatSession,
  DashboardSnapshot,
  LearningRoadmap,
  LearningTask,
  NotificationItem,
  OpportunityApplication,
  OpportunityRecord,
  ProjectItem,
  SkillAssessmentReport,
  StudentProfile,
  UserAccount,
} from '@careerpilot/shared';
import { CURATED_OPPORTUNITIES } from '@careerpilot/shared';
import { env } from '../config/env.js';
import { getFirestoreDb } from '../config/firebase.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * In-memory store used strictly when running automated tests or explicit local dev mode
 * without Firebase Admin credentials. Production always requires Cloud Firestore.
 */
class MemoryStore {
  users = new Map<string, UserAccount>();
  profiles = new Map<string, StudentProfile>();
  careerPaths = new Map<string, CareerRecommendation & { uid: string }>();
  skillAssessments = new Map<string, SkillAssessmentReport>();
  roadmaps = new Map<string, LearningRoadmap>();
  learningTasks = new Map<string, LearningTask>();
  projects = new Map<string, ProjectItem>();
  opportunities = new Map<string, OpportunityRecord>();
  applications = new Map<string, OpportunityApplication>();
  agentMemory = new Map<string, AgentMemory>();
  chatHistory = new Map<string, ChatSession>();
  notifications = new Map<string, NotificationItem>();

  constructor() {
    for (const opp of CURATED_OPPORTUNITIES) {
      this.opportunities.set(opp.id, opp);
    }
  }
}

const memory = new MemoryStore();

function useMemoryFallback(): boolean {
  const db = getFirestoreDb();
  if (db) return false;
  if (env.allowLocalDevMode || process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') {
    return true;
  }
  throw new AppError(
    'Cloud Firestore is not configured. Provide Firebase credentials to persist student data.',
    503,
    'DATABASE_UNCONFIGURED',
  );
}

function nowIso(): string {
  return new Date().toISOString();
}

export const store = {
  // 1. users
  async upsertUserAccount(
    uid: string,
    email: string,
    displayName: string,
    preferences?: Partial<UserAccount['preferences']>,
  ): Promise<UserAccount> {
    const existing = await this.getUserAccount(uid);
    const next: UserAccount = {
      uid,
      email: email || existing?.email || '',
      displayName: displayName || existing?.displayName || 'Student',
      createdAt: existing?.createdAt || nowIso(),
      lastLoginAt: nowIso(),
      preferences: {
        emailDeadlineReminders: existing?.preferences.emailDeadlineReminders ?? true,
        weeklySummaryEnabled: existing?.preferences.weeklySummaryEnabled ?? true,
        aiPersonalizationEnabled: existing?.preferences.aiPersonalizationEnabled ?? true,
        compactDashboard: existing?.preferences.compactDashboard ?? false,
        ...preferences,
      },
    };

    if (useMemoryFallback()) {
      memory.users.set(uid, next);
      return next;
    }
    const db = getFirestoreDb()!;
    await db.collection('users').doc(uid).set(next, { merge: true });
    return next;
  },

  async getUserAccount(uid: string): Promise<UserAccount | null> {
    if (useMemoryFallback()) {
      return memory.users.get(uid) ?? null;
    }
    const db = getFirestoreDb()!;
    const snap = await db.collection('users').doc(uid).get();
    return snap.exists ? (snap.data() as UserAccount) : null;
  },

  // 2. profiles
  async getProfile(uid: string): Promise<StudentProfile | null> {
    if (useMemoryFallback()) {
      return memory.profiles.get(uid) ?? null;
    }
    const db = getFirestoreDb()!;
    const snap = await db.collection('profiles').doc(uid).get();
    return snap.exists ? (snap.data() as StudentProfile) : null;
  },

  async upsertProfile(
    uid: string,
    data: Omit<StudentProfile, 'uid' | 'createdAt' | 'updatedAt'>,
  ): Promise<StudentProfile> {
    const existing = await this.getProfile(uid);
    const profile: StudentProfile = {
      ...data,
      uid,
      createdAt: existing?.createdAt || nowIso(),
      updatedAt: nowIso(),
    };

    if (useMemoryFallback()) {
      memory.profiles.set(uid, profile);
    } else {
      const db = getFirestoreDb()!;
      await db.collection('profiles').doc(uid).set(profile, { merge: true });
    }

    await this.syncAgentMemoryFromProfile(uid, profile);
    return profile;
  },

  // 3. career_paths
  async saveCareerPaths(
    uid: string,
    recommendations: CareerRecommendation[],
  ): Promise<CareerRecommendation[]> {
    const createdAt = nowIso();
    const saved: CareerRecommendation[] = recommendations.map((rec) => ({
      ...rec,
      id: rec.id || randomUUID(),
      uid,
      createdAt,
    }));

    if (useMemoryFallback()) {
      for (const item of saved) {
        memory.careerPaths.set(item.id, { ...item, uid });
      }
      return saved;
    }

    const db = getFirestoreDb()!;
    const batch = db.batch();
    for (const item of saved) {
      batch.set(db.collection('career_paths').doc(item.id), item);
    }
    await batch.commit();
    return saved;
  },

  async listCareerPaths(uid: string): Promise<CareerRecommendation[]> {
    if (useMemoryFallback()) {
      return [...memory.careerPaths.values()]
        .filter((item) => item.uid === uid)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
    const db = getFirestoreDb()!;
    const snap = await db
      .collection('career_paths')
      .where('uid', '==', uid)
      .limit(100)
      .get();
    return snap.docs
      .map((d) => d.data() as CareerRecommendation)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 25);
  },

  // 4. skill_assessments
  async saveSkillAssessment(
    uid: string,
    report: Omit<SkillAssessmentReport, 'id' | 'uid' | 'createdAt'>,
  ): Promise<SkillAssessmentReport> {
    const full: SkillAssessmentReport = {
      ...report,
      id: randomUUID(),
      uid,
      createdAt: nowIso(),
    };

    if (useMemoryFallback()) {
      memory.skillAssessments.set(full.id, full);
      return full;
    }
    const db = getFirestoreDb()!;
    await db.collection('skill_assessments').doc(full.id).set(full);
    return full;
  },

  async listSkillAssessments(uid: string): Promise<SkillAssessmentReport[]> {
    if (useMemoryFallback()) {
      return [...memory.skillAssessments.values()]
        .filter((item) => item.uid === uid)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const db = getFirestoreDb()!;
    const snap = await db
      .collection('skill_assessments')
      .where('uid', '==', uid)
      .limit(50)
      .get();
    return snap.docs
      .map((d) => d.data() as SkillAssessmentReport)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10);
  },

  // 5 & 6. roadmaps + learning_tasks
  async saveRoadmapWithTasks(
    uid: string,
    roadmapData: Omit<
      LearningRoadmap,
      'id' | 'uid' | 'completedCount' | 'streakDays' | 'createdAt' | 'updatedAt'
    >,
    tasksData: Array<Omit<LearningTask, 'id' | 'uid' | 'roadmapId' | 'completed'>>,
  ): Promise<{ roadmap: LearningRoadmap; tasks: LearningTask[] }> {
    const roadmapId = randomUUID();
    const now = nowIso();
    const roadmap: LearningRoadmap = {
      ...roadmapData,
      id: roadmapId,
      uid,
      completedCount: 0,
      streakDays: 0,
      createdAt: now,
      updatedAt: now,
    };

    const tasks: LearningTask[] = tasksData.map((t) => ({
      ...t,
      id: randomUUID(),
      uid,
      roadmapId,
      completed: false,
    }));

    if (useMemoryFallback()) {
      memory.roadmaps.set(roadmap.id, roadmap);
      for (const task of tasks) {
        memory.learningTasks.set(task.id, task);
      }
      return { roadmap, tasks };
    }

    const db = getFirestoreDb()!;
    const batch = db.batch();
    batch.set(db.collection('roadmaps').doc(roadmap.id), roadmap);
    for (const task of tasks) {
      batch.set(db.collection('learning_tasks').doc(task.id), task);
    }
    await batch.commit();
    return { roadmap, tasks };
  },

  async getLatestRoadmapAndTasks(
    uid: string,
  ): Promise<{ roadmap: LearningRoadmap | null; tasks: LearningTask[] }> {
    if (useMemoryFallback()) {
      const roadmaps = [...memory.roadmaps.values()]
        .filter((r) => r.uid === uid)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      const latest = roadmaps[0] ?? null;
      if (!latest) return { roadmap: null, tasks: [] };
      const tasks = [...memory.learningTasks.values()]
        .filter((t) => t.uid === uid && t.roadmapId === latest.id)
        .sort((a, b) => a.day - b.day);
      return { roadmap: latest, tasks };
    }

    const db = getFirestoreDb()!;
    const rSnap = await db
      .collection('roadmaps')
      .where('uid', '==', uid)
      .limit(25)
      .get();
    if (rSnap.empty) return { roadmap: null, tasks: [] };
    const roadmaps = rSnap.docs
      .map((d) => d.data() as LearningRoadmap)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const roadmap = roadmaps[0];
    const tSnap = await db
      .collection('learning_tasks')
      .where('roadmapId', '==', roadmap.id)
      .limit(120)
      .get();
    const tasks = tSnap.docs
      .map((d) => d.data() as LearningTask)
      .filter((t) => t.uid === uid && t.roadmapId === roadmap.id)
      .sort((a, b) => a.day - b.day);
    return { roadmap, tasks };
  },

  async toggleLearningTask(
    uid: string,
    taskId: string,
    completed: boolean,
  ): Promise<{ task: LearningTask; roadmap: LearningRoadmap | null }> {
    const now = nowIso();
    if (useMemoryFallback()) {
      const existing = memory.learningTasks.get(taskId);
      if (!existing || existing.uid !== uid) {
        throw new AppError('Learning task not found', 404, 'NOT_FOUND');
      }
      const updatedTask: LearningTask = {
        ...existing,
        completed,
        completedAt: completed ? now : undefined,
      };
      memory.learningTasks.set(taskId, updatedTask);

      const roadmap = memory.roadmaps.get(existing.roadmapId) ?? null;
      if (roadmap && roadmap.uid === uid) {
        const allTasks = [...memory.learningTasks.values()].filter(
          (t) => t.uid === uid && t.roadmapId === roadmap.id,
        );
        const completedCount = allTasks.filter((t) => t.completed).length;
        const todayStr = now.slice(0, 10);
        const streakDays =
          completed && roadmap.lastActivityDate !== todayStr
            ? roadmap.streakDays + 1
            : roadmap.streakDays;
        const updatedRoadmap: LearningRoadmap = {
          ...roadmap,
          completedCount,
          streakDays,
          lastActivityDate: completed ? todayStr : roadmap.lastActivityDate,
          updatedAt: now,
        };
        memory.roadmaps.set(roadmap.id, updatedRoadmap);
        return { task: updatedTask, roadmap: updatedRoadmap };
      }
      return { task: updatedTask, roadmap: null };
    }

    const db = getFirestoreDb()!;
    const taskRef = db.collection('learning_tasks').doc(taskId);
    const taskSnap = await taskRef.get();
    if (!taskSnap.exists) {
      throw new AppError('Learning task not found', 404, 'NOT_FOUND');
    }
    const existing = taskSnap.data() as LearningTask;
    if (existing.uid !== uid) {
      throw new AppError('Learning task not found', 404, 'NOT_FOUND');
    }

    const updatedTask: LearningTask = {
      ...existing,
      completed,
      ...(completed ? { completedAt: now } : {}),
    };
    await taskRef.set(updatedTask);

    const roadmapRef = db.collection('roadmaps').doc(existing.roadmapId);
    const roadmapSnap = await roadmapRef.get();
    let updatedRoadmap: LearningRoadmap | null = null;
    if (roadmapSnap.exists && (roadmapSnap.data() as LearningRoadmap).uid === uid) {
      const roadmap = roadmapSnap.data() as LearningRoadmap;
      const tasksSnap = await db
        .collection('learning_tasks')
        .where('roadmapId', '==', roadmap.id)
        .limit(120)
        .get();
      const completedCount = tasksSnap.docs
        .map((d) => d.data() as LearningTask)
        .filter((t) => t.uid === uid && t.roadmapId === roadmap.id && t.completed).length;
      const todayStr = now.slice(0, 10);
      const streakDays =
        completed && roadmap.lastActivityDate !== todayStr
          ? roadmap.streakDays + 1
          : roadmap.streakDays;
      updatedRoadmap = {
        ...roadmap,
        completedCount,
        streakDays,
        ...(completed ? { lastActivityDate: todayStr } : {}),
        updatedAt: now,
      };
      await roadmapRef.set(updatedRoadmap, { merge: true });
    }

    return { task: updatedTask, roadmap: updatedRoadmap };
  },

  // 7. projects
  async listProjects(uid: string): Promise<ProjectItem[]> {
    if (useMemoryFallback()) {
      return [...memory.projects.values()]
        .filter((p) => p.uid === uid)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    const db = getFirestoreDb()!;
    const snap = await db
      .collection('projects')
      .where('uid', '==', uid)
      .limit(100)
      .get();
    return snap.docs
      .map((d) => d.data() as ProjectItem)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async createProject(
    uid: string,
    input: Omit<ProjectItem, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
  ): Promise<ProjectItem> {
    const now = nowIso();
    const project: ProjectItem = {
      ...input,
      id: randomUUID(),
      uid,
      createdAt: now,
      updatedAt: now,
    };
    if (useMemoryFallback()) {
      memory.projects.set(project.id, project);
      return project;
    }
    const db = getFirestoreDb()!;
    await db.collection('projects').doc(project.id).set(project);
    return project;
  },

  async updateProject(
    uid: string,
    projectId: string,
    updates: Partial<Pick<ProjectItem, 'status' | 'githubUrl' | 'implementationStages'>>,
  ): Promise<ProjectItem> {
    const now = nowIso();
    if (useMemoryFallback()) {
      const existing = memory.projects.get(projectId);
      if (!existing || existing.uid !== uid) {
        throw new AppError('Project not found', 404, 'NOT_FOUND');
      }
      const next: ProjectItem = { ...existing, ...updates, updatedAt: now };
      memory.projects.set(projectId, next);
      return next;
    }

    const db = getFirestoreDb()!;
    const ref = db.collection('projects').doc(projectId);
    const snap = await ref.get();
    if (!snap.exists) throw new AppError('Project not found', 404, 'NOT_FOUND');
    const existing = snap.data() as ProjectItem;
    if (existing.uid !== uid) throw new AppError('Project not found', 404, 'NOT_FOUND');
    const next: ProjectItem = { ...existing, ...updates, updatedAt: now };
    await ref.set(next, { merge: true });
    return next;
  },

  async deleteProject(uid: string, projectId: string): Promise<void> {
    if (useMemoryFallback()) {
      const existing = memory.projects.get(projectId);
      if (!existing || existing.uid !== uid) {
        throw new AppError('Project not found', 404, 'NOT_FOUND');
      }
      memory.projects.delete(projectId);
      return;
    }

    const db = getFirestoreDb()!;
    const ref = db.collection('projects').doc(projectId);
    const snap = await ref.get();
    if (!snap.exists) throw new AppError('Project not found', 404, 'NOT_FOUND');
    const existing = snap.data() as ProjectItem;
    if (existing.uid !== uid) throw new AppError('Project not found', 404, 'NOT_FOUND');
    await ref.delete();
  },

  // 8. opportunities
  async listOpportunities(): Promise<OpportunityRecord[]> {
    const inferWorkMode = (opp: OpportunityRecord): OpportunityRecord => {
      if (opp.workMode) return opp;
      const loc = (opp.location || '').toLowerCase();
      const workMode: OpportunityRecord['workMode'] = loc.includes('hybrid')
        ? 'Hybrid'
        : loc.includes('campus') || loc.includes('regional')
          ? 'Campus / On-site'
          : 'Remote';
      return { ...opp, workMode };
    };

    if (useMemoryFallback()) {
      return [...memory.opportunities.values()].map(inferWorkMode);
    }
    const db = getFirestoreDb()!;
    const snap = await db.collection('opportunities').get();
    if (snap.empty) {
      // Seed verified curated opportunities once
      const batch = db.batch();
      for (const opp of CURATED_OPPORTUNITIES) {
        batch.set(db.collection('opportunities').doc(opp.id), opp);
      }
      await batch.commit();
      return CURATED_OPPORTUNITIES;
    }
    return snap.docs.map((d) => inferWorkMode(d.data() as OpportunityRecord));
  },

  // 9. applications
  async listApplications(uid: string): Promise<OpportunityApplication[]> {
    if (useMemoryFallback()) {
      return [...memory.applications.values()]
        .filter((a) => a.uid === uid)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    const db = getFirestoreDb()!;
    const snap = await db
      .collection('applications')
      .where('uid', '==', uid)
      .limit(100)
      .get();
    return snap.docs
      .map((d) => d.data() as OpportunityApplication)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async saveApplication(
    uid: string,
    input: Omit<OpportunityApplication, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
  ): Promise<OpportunityApplication> {
    const existingList = await this.listApplications(uid);
    const existing = existingList.find((a) => a.opportunityId === input.opportunityId);
    const now = nowIso();
    const record: OpportunityApplication = {
      ...input,
      id: existing?.id || randomUUID(),
      uid,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    if (useMemoryFallback()) {
      memory.applications.set(record.id, record);
    } else {
      const db = getFirestoreDb()!;
      await db.collection('applications').doc(record.id).set(record, { merge: true });
    }

    if (input.reminderDate) {
      await this.createNotification(uid, {
        type: 'deadline',
        title: `Reminder set: ${input.opportunityTitle}`,
        message: `Application status: ${input.status}. Reminder scheduled for ${input.reminderDate}.`,
        actionUrl: '/opportunities',
      });
    }

    return record;
  },

  async updateApplication(
    uid: string,
    applicationId: string,
    updates: { status?: ApplicationStatus; reminderDate?: string; notes?: string },
  ): Promise<OpportunityApplication> {
    const now = nowIso();
    if (useMemoryFallback()) {
      const existing = memory.applications.get(applicationId);
      if (!existing || existing.uid !== uid) {
        throw new AppError('Application not found', 404, 'NOT_FOUND');
      }
      const next: OpportunityApplication = { ...existing, ...updates, updatedAt: now };
      memory.applications.set(applicationId, next);
      return next;
    }

    const db = getFirestoreDb()!;
    const ref = db.collection('applications').doc(applicationId);
    const snap = await ref.get();
    if (!snap.exists) throw new AppError('Application not found', 404, 'NOT_FOUND');
    const existing = snap.data() as OpportunityApplication;
    if (existing.uid !== uid) throw new AppError('Application not found', 404, 'NOT_FOUND');
    const next: OpportunityApplication = { ...existing, ...updates, updatedAt: now };
    await ref.set(next, { merge: true });
    return next;
  },

  async deleteApplication(uid: string, applicationId: string): Promise<void> {
    if (useMemoryFallback()) {
      const existing = memory.applications.get(applicationId);
      if (!existing || existing.uid !== uid) {
        throw new AppError('Application not found', 404, 'NOT_FOUND');
      }
      memory.applications.delete(applicationId);
      return;
    }

    const db = getFirestoreDb()!;
    const ref = db.collection('applications').doc(applicationId);
    const snap = await ref.get();
    if (!snap.exists) throw new AppError('Application not found', 404, 'NOT_FOUND');
    const existing = snap.data() as OpportunityApplication;
    if (existing.uid !== uid) throw new AppError('Application not found', 404, 'NOT_FOUND');
    await ref.delete();
  },

  // 10. agent_memory
  async getAgentMemory(uid: string): Promise<AgentMemory | null> {
    if (useMemoryFallback()) {
      return memory.agentMemory.get(uid) ?? null;
    }
    const db = getFirestoreDb()!;
    const snap = await db.collection('agent_memory').doc(uid).get();
    return snap.exists ? (snap.data() as AgentMemory) : null;
  },

  async updateAgentMemory(uid: string, patch: Partial<AgentMemory>): Promise<AgentMemory> {
    const existing = await this.getAgentMemory(uid);
    const next: AgentMemory = {
      uid,
      targetCareerRole: patch.targetCareerRole ?? existing?.targetCareerRole ?? '',
      readinessEstimate: patch.readinessEstimate ?? existing?.readinessEstimate ?? 0,
      topStrengths: patch.topStrengths ?? existing?.topStrengths ?? [],
      prioritySkillGaps: patch.prioritySkillGaps ?? existing?.prioritySkillGaps ?? [],
      completedTaskCount: patch.completedTaskCount ?? existing?.completedTaskCount ?? 0,
      activeProjectTitles: patch.activeProjectTitles ?? existing?.activeProjectTitles ?? [],
      recentRecommendations: (
        patch.recentRecommendations ??
        existing?.recentRecommendations ??
        []
      ).slice(0, 8),
      weeklySummary: patch.weeklySummary ?? existing?.weeklySummary,
      updatedAt: nowIso(),
    };

    if (useMemoryFallback()) {
      memory.agentMemory.set(uid, next);
      return next;
    }
    const db = getFirestoreDb()!;
    await db.collection('agent_memory').doc(uid).set(next, { merge: true });
    return next;
  },

  async syncAgentMemoryFromProfile(uid: string, profile: StudentProfile): Promise<void> {
    const strengths = profile.existingSkills
      .filter((s) => s.level === 'intermediate' || s.level === 'advanced' || s.level === 'expert')
      .map((s) => s.name)
      .slice(0, 8);
    await this.updateAgentMemory(uid, {
      targetCareerRole: profile.targetCareerRole || profile.preferredJobRoles[0] || '',
      topStrengths: strengths,
    });
  },

  // 11. chat_history
  async listChatSessions(uid: string): Promise<ChatSession[]> {
    if (useMemoryFallback()) {
      return [...memory.chatHistory.values()]
        .filter((c) => c.uid === uid)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    const db = getFirestoreDb()!;
    const snap = await db
      .collection('chat_history')
      .where('uid', '==', uid)
      .limit(50)
      .get();
    return snap.docs
      .map((d) => d.data() as ChatSession)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 15);
  },

  async getChatSession(uid: string, sessionId: string): Promise<ChatSession | null> {
    if (useMemoryFallback()) {
      const s = memory.chatHistory.get(sessionId);
      return s && s.uid === uid ? s : null;
    }
    const db = getFirestoreDb()!;
    const snap = await db.collection('chat_history').doc(sessionId).get();
    if (!snap.exists) return null;
    const data = snap.data() as ChatSession;
    return data.uid === uid ? data : null;
  },

  async saveChatSession(session: ChatSession): Promise<ChatSession> {
    if (useMemoryFallback()) {
      memory.chatHistory.set(session.id, session);
      return session;
    }
    const db = getFirestoreDb()!;
    await db.collection('chat_history').doc(session.id).set(session, { merge: true });
    return session;
  },

  async deleteChatSession(uid: string, sessionId: string): Promise<void> {
    if (useMemoryFallback()) {
      const existing = memory.chatHistory.get(sessionId);
      if (!existing || existing.uid !== uid) {
        throw new AppError('Chat session not found', 404, 'NOT_FOUND');
      }
      memory.chatHistory.delete(sessionId);
      return;
    }
    const db = getFirestoreDb()!;
    const ref = db.collection('chat_history').doc(sessionId);
    const snap = await ref.get();
    if (!snap.exists) throw new AppError('Chat session not found', 404, 'NOT_FOUND');
    const existing = snap.data() as ChatSession;
    if (existing.uid !== uid) throw new AppError('Chat session not found', 404, 'NOT_FOUND');
    await ref.delete();
  },

  // 12. notifications
  async listNotifications(uid: string): Promise<NotificationItem[]> {
    if (useMemoryFallback()) {
      return [...memory.notifications.values()]
        .filter((n) => n.uid === uid)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const db = getFirestoreDb()!;
    const snap = await db
      .collection('notifications')
      .where('uid', '==', uid)
      .limit(50)
      .get();
    return snap.docs
      .map((d) => d.data() as NotificationItem)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20);
  },

  async createNotification(
    uid: string,
    input: Omit<NotificationItem, 'id' | 'uid' | 'read' | 'createdAt'>,
  ): Promise<NotificationItem> {
    const item: NotificationItem = {
      ...input,
      id: randomUUID(),
      uid,
      read: false,
      createdAt: nowIso(),
    };
    if (useMemoryFallback()) {
      memory.notifications.set(item.id, item);
      return item;
    }
    const db = getFirestoreDb()!;
    await db.collection('notifications').doc(item.id).set(item);
    return item;
  },

  async markNotificationRead(uid: string, notificationId: string): Promise<void> {
    if (useMemoryFallback()) {
      const existing = memory.notifications.get(notificationId);
      if (existing && existing.uid === uid) {
        memory.notifications.set(notificationId, { ...existing, read: true });
      }
      return;
    }
    const db = getFirestoreDb()!;
    const ref = db.collection('notifications').doc(notificationId);
    const snap = await ref.get();
    if (snap.exists && (snap.data() as NotificationItem).uid === uid) {
      await ref.update({ read: true });
    }
  },

  async markAllNotificationsRead(uid: string): Promise<void> {
    if (useMemoryFallback()) {
      for (const [id, n] of memory.notifications.entries()) {
        if (n.uid === uid && !n.read) {
          memory.notifications.set(id, { ...n, read: true });
        }
      }
      return;
    }
    const db = getFirestoreDb()!;
    const snap = await db
      .collection('notifications')
      .where('uid', '==', uid)
      .limit(50)
      .get();
    const unreadDocs = snap.docs.filter((doc) => !(doc.data() as NotificationItem).read);
    if (unreadDocs.length === 0) return;
    const batch = db.batch();
    for (const doc of unreadDocs) {
      batch.update(doc.ref, { read: true });
    }
    await batch.commit();
  },

  // Aggregated dashboard view from real saved state
  async getDashboardSnapshot(uid: string): Promise<DashboardSnapshot> {
    const [
      profile,
      assessments,
      roadmapBundle,
      projects,
      savedCareerPaths,
      applications,
      opportunities,
      agentMemory,
      notifications,
    ] = await Promise.all([
      this.getProfile(uid),
      this.listSkillAssessments(uid),
      this.getLatestRoadmapAndTasks(uid),
      this.listProjects(uid),
      this.listCareerPaths(uid),
      this.listApplications(uid),
      this.listOpportunities(),
      this.getAgentMemory(uid),
      this.listNotifications(uid),
    ]);

    const latestAssessment = assessments[0] ?? null;
    const { roadmap, tasks } = roadmapBundle;
    const todayTasks = tasks.filter((t) => !t.completed).slice(0, 4);

    // Derive deterministic next action from real saved state
    let nextRecommendedAction = {
      title: 'Complete your Student Onboarding Profile',
      description:
        'Share your academic background, skills, and ambitions so CareerPilot AI agents can personalise your pathway.',
      route: '/onboarding',
      sourceLabel: 'Profile Readiness Check',
    };

    if (profile && profile.onboardingCompleted) {
      if (!latestAssessment) {
        nextRecommendedAction = {
          title: 'Run your Skill Gap Analysis',
          description: `Compare your current competencies against ${
            profile.targetCareerRole || 'your target role'
          } requirements.`,
          route: '/skills',
          sourceLabel: 'Skill Gap Agent',
        };
      } else if (!roadmap) {
        nextRecommendedAction = {
          title: 'Generate your 30-Day Learning Roadmap',
          description: 'Turn your priority skill gaps into structured daily tasks and weekly milestones.',
          route: '/roadmap',
          sourceLabel: 'Learning Roadmap Agent',
        };
      } else if (todayTasks.length > 0) {
        nextRecommendedAction = {
          title: `Complete Day ${todayTasks[0].day}: ${todayTasks[0].topic}`,
          description: todayTasks[0].objective,
          route: '/roadmap',
          sourceLabel: 'Active Learning Plan',
        };
      } else if (projects.length === 0) {
        nextRecommendedAction = {
          title: 'Start a Portfolio Project in Project Lab',
          description: 'Build a role-aligned project to convert theoretical skills into proof of work.',
          route: '/projects',
          sourceLabel: 'Project Recommendation Agent',
        };
      } else {
        nextRecommendedAction = {
          title: 'Review Matched Opportunities & Apply',
          description: 'Explore verified fellowships, internships, and competitions aligned with your profile.',
          route: '/opportunities',
          sourceLabel: 'Opportunity Discovery Agent',
        };
      }
    }

    // Score curated opportunities lightly based on profile skills/category
    const profileSkillSet = new Set(
      (profile?.existingSkills || []).map((s) => s.name.toLowerCase()),
    );
    const recommendedOpportunities = opportunities
      .map((opp) => {
        const overlap = opp.requiredSkills.filter((s) =>
          [...profileSkillSet].some((ps) => s.toLowerCase().includes(ps) || ps.includes(s.toLowerCase())),
        ).length;
        return {
          ...opp,
          matchScore: Math.min(95, 55 + overlap * 12),
        };
      })
      .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0))
      .slice(0, 4);

    return {
      profile,
      latestAssessment,
      roadmap,
      todayTasks,
      allTasks: tasks,
      projects,
      savedCareerPaths,
      applications,
      recommendedOpportunities,
      agentMemory,
      notifications,
      nextRecommendedAction,
    };
  },
};

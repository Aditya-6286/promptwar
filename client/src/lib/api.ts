import type {
  ApplicationStatus,
  CareerRecommendation,
  ChatSession,
  DashboardSnapshot,
  DifficultyLevel,
  GuestSession,
  LearningRoadmap,
  LearningTask,
  NotificationItem,
  OpportunityApplication,
  OpportunityRecord,
  ProjectItem,
  SkillAssessmentReport,
  SkillEntry,
  StudentProfile,
  UserAccount,
} from '@careerpilot/shared';
import { auth } from './firebase';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const DEV_SESSION_KEY = 'careerpilot_dev_user';
const GUEST_SESSION_KEY = 'careerpilot_guest_session';

export interface DevSessionUser {
  uid: string;
  email: string;
  displayName: string;
}

function safeStorageGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage unavailability (e.g., restricted cookies/incognito frames)
  }
}

export function getStoredDevUser(): DevSessionUser | null {
  if (!import.meta.env.DEV) return null;
  try {
    const raw = safeStorageGet(DEV_SESSION_KEY);
    return raw ? (JSON.parse(raw) as DevSessionUser) : null;
  } catch {
    return null;
  }
}

export function setStoredDevUser(user: DevSessionUser | null): void {
  if (!import.meta.env.DEV) return;
  safeStorageSet(DEV_SESSION_KEY, user ? JSON.stringify(user) : null);
}

export function getStoredGuestSession(): GuestSession | null {
  try {
    const raw = safeStorageGet(GUEST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSession;
    if (!parsed?.guestId || !parsed?.token || !parsed?.expiresAt) {
      return null;
    }
    if (Date.parse(parsed.expiresAt) <= Date.now()) {
      safeStorageSet(GUEST_SESSION_KEY, null);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredGuestSession(session: GuestSession | null): void {
  safeStorageSet(GUEST_SESSION_KEY, session ? JSON.stringify(session) : null);
}

export function clearStoredGuestSession(): void {
  setStoredGuestSession(null);
}

let inFlightGuestSession: Promise<GuestSession> | null = null;

export async function ensureGuestSession(): Promise<GuestSession> {
  const existing = getStoredGuestSession();
  if (existing) return existing;

  if (inFlightGuestSession) return inFlightGuestSession;
  inFlightGuestSession = (async () => {
    const res = await fetch(`${API_BASE}/api/guest/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(
        payload.error || 'Could not start guest demo session',
        res.status,
        payload.code,
      );
    }
    const session = payload as GuestSession;
    setStoredGuestSession(session);
    return session;
  })().finally(() => {
    inFlightGuestSession = null;
  });

  return inFlightGuestSession;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  if (auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }
  const devUser = getStoredDevUser();
  if (import.meta.env.DEV && devUser) {
    return {
      'x-dev-uid': devUser.uid,
      'x-dev-email': devUser.email,
    };
  }
  const guestSession = getStoredGuestSession();
  if (guestSession) {
    return { Authorization: `Guest ${guestSession.token}` };
  }
  return {};
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryGuestOnce = true,
): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {}),
    },
  });

  const contentType = res.headers.get('content-type') || '';
  if (res.ok && contentType.includes('text/html')) {
    throw new ApiError(
      'API returned HTML instead of JSON. Verify VITE_API_BASE_URL points to your deployed backend.',
      502,
      'INVALID_API_RESPONSE',
    );
  }

  // Automatically recover stale/expired guest tokens without disrupting judges
  if (
    res.status === 401 &&
    retryGuestOnce &&
    !auth?.currentUser &&
    !getStoredDevUser() &&
    getStoredGuestSession() &&
    !path.startsWith('/api/guest/')
  ) {
    clearStoredGuestSession();
    await ensureGuestSession();
    return request<T>(path, options, false);
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      payload.error || `Request failed (${res.status})`,
      res.status,
      payload.code,
    );
  }
  return payload as T;
}

export const api = {
  createGuestSession: () => ensureGuestSession(),

  resetGuestSession: () =>
    request<{ ok: boolean }>('/api/guest/reset', { method: 'POST' }),

  getHealth: () =>
    request<{
      status: string;
      environment: string;
      checks: { gemini: string; firebase: string };
    }>('/api/health'),

  getCareerCatalog: () =>
    request<{ careers: CareerRecommendation[] }>('/api/careers/catalog'),

  getProfile: () =>
    request<{ account: UserAccount | null; profile: StudentProfile | null }>('/api/profile'),

  upsertProfile: (profile: Omit<StudentProfile, 'uid' | 'createdAt' | 'updatedAt'>) =>
    request<{ profile: StudentProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),

  updatePreferences: (preferences: Partial<UserAccount['preferences']>) =>
    request<{ account: UserAccount }>('/api/settings/preferences', {
      method: 'PUT',
      body: JSON.stringify(preferences),
    }),

  getDashboard: () => request<DashboardSnapshot>('/api/dashboard'),

  getSavedCareers: () =>
    request<{ careers: CareerRecommendation[] }>('/api/careers/saved'),

  discoverCareers: (body: { focusQuery?: string; categoryFilter?: string }) =>
    request<{ recommendations: CareerRecommendation[] }>('/api/ai/career-discovery', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getSkillAssessments: () =>
    request<{ assessments: SkillAssessmentReport[] }>('/api/skills/assessments'),

  analyzeSkillGap: (body: { targetRole: string; skills?: SkillEntry[] }) =>
    request<{ report: SkillAssessmentReport }>('/api/ai/skill-analysis', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getRoadmap: () =>
    request<{ roadmap: LearningRoadmap | null; tasks: LearningTask[] }>('/api/roadmap'),

  generateRoadmap: (body: {
    targetRole: string;
    durationDays?: 30 | 90;
    focusAreas?: string[];
    regenerate?: boolean;
  }) =>
    request<{ roadmap: LearningRoadmap; tasks: LearningTask[] }>('/api/ai/learning-roadmap', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  toggleRoadmapTask: (taskId: string, completed: boolean) =>
    request<{ task: LearningTask; roadmap: LearningRoadmap | null }>('/api/roadmap/tasks', {
      method: 'POST',
      body: JSON.stringify({ taskId, completed }),
    }),

  getProjects: () => request<{ projects: ProjectItem[] }>('/api/projects'),

  recommendProjects: (body: {
    targetRole: string;
    difficulty: DifficultyLevel;
    preferredStack?: string[];
  }) =>
    request<{
      projects: Array<Omit<ProjectItem, 'id' | 'uid' | 'createdAt' | 'updatedAt'>>;
    }>('/api/ai/project-recommendation', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  saveProject: (
    project: Omit<ProjectItem, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
  ) =>
    request<{ project: ProjectItem }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(project),
    }),

  updateProject: (
    id: string,
    updates: Partial<Pick<ProjectItem, 'status' | 'githubUrl' | 'implementationStages'>>,
  ) =>
    request<{ project: ProjectItem }>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  deleteProject: (id: string) =>
    request<{ ok: boolean }>(`/api/projects/${id}`, { method: 'DELETE' }),

  getOpportunities: () =>
    request<{
      opportunities: OpportunityRecord[];
      applications: OpportunityApplication[];
    }>('/api/opportunities'),

  matchOpportunities: (body: {
    category?: string;
    careerCategory?: string;
    location?: string;
    workMode?: string;
    skills?: string[];
  }) =>
    request<{ opportunities: OpportunityRecord[] }>('/api/ai/opportunity-matching', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  saveApplication: (body: {
    opportunityId: string;
    opportunityTitle: string;
    organisation: string;
    deadline: string;
    applicationLink: string;
    status?: ApplicationStatus;
    reminderDate?: string;
    notes?: string;
  }) =>
    request<{ application: OpportunityApplication }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateApplication: (
    id: string,
    updates: { status?: ApplicationStatus; reminderDate?: string; notes?: string },
  ) =>
    request<{ application: OpportunityApplication }>(`/api/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  deleteApplication: (id: string) =>
    request<{ ok: boolean }>(`/api/applications/${id}`, { method: 'DELETE' }),

  getCoachSessions: () =>
    request<{ sessions: ChatSession[] }>('/api/ai/career-coach/sessions'),

  sendCoachMessage: (body: { sessionId?: string; message: string }) =>
    request<{ session: ChatSession }>('/api/ai/career-coach', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteCoachSession: (id: string) =>
    request<{ ok: boolean }>(`/api/ai/career-coach/sessions/${id}`, {
      method: 'DELETE',
    }),

  generateWeeklySummary: () =>
    request<{ summary: string; recommendedActions: string[] }>(
      '/api/ai/career-coach/weekly-summary',
      { method: 'POST' },
    ),

  confirmCoachAction: (body: {
    sessionId: string;
    messageId: string;
    decision: 'confirmed' | 'dismissed';
  }) =>
    request<{ session: ChatSession }>('/api/ai/career-coach/confirm-action', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getNotifications: () =>
    request<{ notifications: NotificationItem[] }>('/api/notifications'),

  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'POST' }),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
};

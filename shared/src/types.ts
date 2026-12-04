export type ProficiencyLevel = 'none' | 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type CareerCategory = 'Technology' | 'Business' | 'Other Fields';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type WorkMode = 'Remote' | 'Hybrid' | 'Campus / On-site';

export type ProjectStatus = 'saved' | 'in_progress' | 'completed';

export type OpportunityCategory =
  | 'Internships'
  | 'Hackathons'
  | 'Buildathons'
  | 'Coding Competitions'
  | 'Scholarships'
  | 'Fellowships'
  | 'Workshops'
  | 'Conferences'
  | 'Industry Programmes';

export type ApplicationStatus =
  | 'saved'
  | 'preparing'
  | 'applied'
  | 'interviewing'
  | 'accepted'
  | 'rejected';

export type AgentName =
  | 'career_discovery'
  | 'skill_gap'
  | 'learning_roadmap'
  | 'project_recommendation'
  | 'opportunity_discovery'
  | 'career_coach';

export interface SkillEntry {
  name: string;
  level: ProficiencyLevel;
  verified?: boolean;
  source?: 'self_reported' | 'assessment' | 'ai_estimated';
  updatedAt?: string;
}

export interface StudentProfile {
  uid: string;
  // Personal & Academic
  name: string;
  email: string;
  college: string;
  degree: string;
  department: string;
  academicYear: string;
  graduationYear: string;
  // Career
  careerInterests: string[];
  preferredJobRoles: string[];
  targetCareerRole: string;
  careerAmbitions: string;
  existingSkills: SkillEntry[];
  experienceLevel: 'student_no_exp' | 'some_projects' | 'internship_exp' | 'fresh_graduate';
  preferredIndustries: string[];
  // Learning
  learningPreferences: string[];
  availableStudyHoursPerWeek: number;
  preferredLearningResources: string[];
  existingCertifications: string[];
  previousProjects: string[];
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  createdAt: string;
  lastLoginAt: string;
  preferences: {
    emailDeadlineReminders: boolean;
    weeklySummaryEnabled: boolean;
    aiPersonalizationEnabled: boolean;
    compactDashboard: boolean;
  };
}

export interface CareerRecommendation {
  id: string;
  uid?: string;
  title: string;
  category: CareerCategory;
  fitScore: number;
  isAiEstimate: boolean;
  description: string;
  reasoning: string;
  requiredSkills: string[];
  recommendedQualifications: string[];
  learningRequirements: string[];
  careerOpportunities: string[];
  suggestedProjects: string[];
  alternativePathways: string[];
  relevantIndustries: string[];
  createdAt?: string;
}

export interface SkillGapItem {
  skill: string;
  currentLevel: ProficiencyLevel;
  targetLevel: ProficiencyLevel;
  priority: 'critical' | 'high' | 'medium' | 'nice_to_have';
  gapScore: number;
  recommendation: string;
  estimatedHours: number;
}

export interface SkillAssessmentReport {
  id: string;
  uid: string;
  targetRole: string;
  readinessEstimate: number;
  isAiEstimate: boolean;
  verificationLabel: 'AI-Estimated Gap Analysis' | 'Self-Assessed Baseline';
  summary: string;
  existingStrengths: SkillEntry[];
  missingSkills: SkillGapItem[];
  recommendedLearningOrder: string[];
  createdAt: string;
}

export interface LearningTask {
  id: string;
  uid: string;
  roadmapId: string;
  day: number;
  week: number;
  topic: string;
  objective: string;
  description: string;
  resourceTitle: string;
  resourceUrl: string;
  estimatedMinutes: number;
  completed: boolean;
  completedAt?: string;
}

export interface WeeklyMilestone {
  week: number;
  title: string;
  goal: string;
  deliverable: string;
}

export interface LearningRoadmap {
  id: string;
  uid: string;
  targetRole: string;
  title: string;
  overview: string;
  totalDays: number;
  completedCount: number;
  streakDays: number;
  lastActivityDate?: string;
  weeklyMilestones: WeeklyMilestone[];
  isAiGenerated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

export interface ProjectItem {
  id: string;
  uid: string;
  title: string;
  difficulty: DifficultyLevel;
  problemStatement: string;
  description: string;
  requiredSkills: string[];
  techStack: string[];
  architectureOverview: string;
  implementationStages: ProjectMilestone[];
  expectedOutcome: string;
  githubChecklist: string[];
  portfolioTips: string[];
  status: ProjectStatus;
  githubUrl?: string;
  isAiRecommended: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OpportunityRecord {
  id: string;
  title: string;
  organisation: string;
  category: OpportunityCategory;
  careerCategory: CareerCategory;
  workMode: WorkMode;
  description: string;
  eligibility: string;
  requiredSkills: string[];
  location: string;
  deadline: string;
  applicationLink: string;
  source: string;
  lastVerifiedDate: string;
  verificationStatus: 'verified_official' | 'sample_reference';
  matchScore?: number;
  matchReason?: string;
}

export interface OpportunityApplication {
  id: string;
  uid: string;
  opportunityId: string;
  opportunityTitle: string;
  organisation: string;
  deadline: string;
  applicationLink: string;
  status: ApplicationStatus;
  reminderDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProposedCoachAction {
  id: string;
  type: 'update_target_role' | 'add_skill' | 'save_application';
  label: string;
  description: string;
  payload: Record<string, unknown>;
  status: 'pending_confirmation' | 'confirmed' | 'dismissed';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentsConsulted?: AgentName[];
  recommendedActions?: string[];
  proposedAction?: ProposedCoachAction;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  uid: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AgentMemory {
  uid: string;
  targetCareerRole: string;
  readinessEstimate: number;
  topStrengths: string[];
  prioritySkillGaps: string[];
  completedTaskCount: number;
  activeProjectTitles: string[];
  recentRecommendations: Array<{
    agent: AgentName;
    summary: string;
    createdAt: string;
  }>;
  weeklySummary?: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  uid: string;
  type: 'deadline' | 'milestone' | 'ai_insight' | 'system';
  title: string;
  message: string;
  read: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface DashboardSnapshot {
  profile: StudentProfile | null;
  latestAssessment: SkillAssessmentReport | null;
  roadmap: LearningRoadmap | null;
  todayTasks: LearningTask[];
  allTasks: LearningTask[];
  projects: ProjectItem[];
  savedCareerPaths: CareerRecommendation[];
  applications: OpportunityApplication[];
  recommendedOpportunities: OpportunityRecord[];
  agentMemory: AgentMemory | null;
  notifications: NotificationItem[];
  nextRecommendedAction: {
    title: string;
    description: string;
    route: string;
    sourceLabel: string;
  };
}

export interface GuestSession {
  guestId: string;
  token: string;
  expiresAt: string;
}

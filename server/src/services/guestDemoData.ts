import { randomUUID } from 'node:crypto';
import type {
  AgentMemory,
  CareerRecommendation,
  ChatSession,
  LearningRoadmap,
  LearningTask,
  NotificationItem,
  OpportunityApplication,
  ProjectItem,
  SkillAssessmentReport,
  StudentProfile,
  UserAccount,
} from '@careerpilot/shared';

export interface GuestWorkspace {
  uid: string;
  lastAccessedAt: number;
  account: UserAccount;
  profile: StudentProfile | null;
  careerPaths: CareerRecommendation[];
  skillAssessments: SkillAssessmentReport[];
  roadmaps: LearningRoadmap[];
  learningTasks: LearningTask[];
  projects: ProjectItem[];
  applications: OpportunityApplication[];
  agentMemory: AgentMemory;
  chatSessions: ChatSession[];
  notifications: NotificationItem[];
}

const GUEST_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_GUEST_WORKSPACES = 250;

const ROADMAP_TOPICS: Array<{
  topic: string;
  objective: string;
  resourceTitle: string;
  resourceUrl: string;
}> = [
  {
    topic: 'Python Data Structures & Comprehensions',
    objective: 'Write clean modular Python pipelines for data preprocessing.',
    resourceTitle: 'Python Official Tutorial',
    resourceUrl: 'https://docs.python.org/3/tutorial/datastructures.html',
  },
  {
    topic: 'SQL Joins, CTEs & Window Functions',
    objective: 'Aggregate multi-table student and product datasets efficiently.',
    resourceTitle: 'PostgreSQL Window Functions Guide',
    resourceUrl: 'https://www.postgresql.org/docs/current/tutorial-window.html',
  },
  {
    topic: 'NumPy Vectorization & Broadcasting',
    objective: 'Replace slow Python loops with vectorized matrix operations.',
    resourceTitle: 'NumPy Quickstart',
    resourceUrl: 'https://numpy.org/doc/stable/user/quickstart.html',
  },
  {
    topic: 'Exploratory Data Analysis with Pandas',
    objective: 'Clean missing values, inspect distributions, and compute cohort metrics.',
    resourceTitle: 'Kaggle Pandas Micro-Course',
    resourceUrl: 'https://www.kaggle.com/learn/pandas',
  },
  {
    topic: 'Probability & Evaluation Metrics',
    objective: 'Interpret precision, recall, F1, ROC-AUC, and calibration errors.',
    resourceTitle: 'Google ML Crash Course',
    resourceUrl: 'https://developers.google.com/machine-learning/crash-course',
  },
  {
    topic: 'Supervised Learning: Regression & Trees',
    objective: 'Train baseline tabular models with scikit-learn and cross-validation.',
    resourceTitle: 'Scikit-Learn Getting Started',
    resourceUrl: 'https://scikit-learn.org/stable/getting_started.html',
  },
  {
    topic: 'Week 1 Checkpoint: Tabular Baseline',
    objective: 'Document feature engineering and baseline validation results on GitHub.',
    resourceTitle: 'Kaggle Learn Machine Learning',
    resourceUrl: 'https://www.kaggle.com/learn/intro-to-machine-learning',
  },
];

function createSeededWorkspace(uid: string): GuestWorkspace {
  const now = new Date().toISOString();
  const roadmapId = `guest-rm-${uid.slice(-8)}`;

  const existingSkills: StudentProfile['existingSkills'] = [
    { name: 'Python', level: 'intermediate', verified: false, source: 'self_reported', updatedAt: now },
    { name: 'TypeScript', level: 'intermediate', verified: false, source: 'self_reported', updatedAt: now },
    { name: 'SQL', level: 'beginner', verified: false, source: 'self_reported', updatedAt: now },
    { name: 'Git & GitHub', level: 'intermediate', verified: false, source: 'self_reported', updatedAt: now },
    { name: 'Data Structures', level: 'intermediate', verified: false, source: 'self_reported', updatedAt: now },
  ];

  const profile: StudentProfile = {
    uid,
    name: 'Ananya Verma (Demo)',
    email: 'guest-demo@careerpilot.ai',
    college: 'ACE Engineering College',
    degree: 'B.Tech / B.E.',
    department: 'Computer Science & Engineering',
    academicYear: '3rd Year',
    graduationYear: '2027',
    careerInterests: ['Applied AI & LLMs', 'Full Stack Systems', 'Developer Tooling'],
    preferredJobRoles: ['AI/ML Engineer', 'Full Stack Developer', 'Data Scientist'],
    targetCareerRole: 'AI/ML Engineer',
    careerAmbitions:
      'Build reliable applied AI products, compete in global hackathons, and land a summer AI engineering internship.',
    existingSkills,
    experienceLevel: 'some_projects',
    preferredIndustries: ['AI & SaaS', 'FinTech', 'Developer Platforms'],
    learningPreferences: ['Hands-on Projects', 'Official Docs', 'Structured Sprints'],
    availableStudyHoursPerWeek: 12,
    preferredLearningResources: ['Official Documentation', 'Kaggle Learn', 'GitHub Open Source'],
    existingCertifications: ['Google Cloud Computing Foundations'],
    previousProjects: ['Campus Notes Search App', 'Student Expense Tracker API'],
    onboardingCompleted: true,
    createdAt: now,
    updatedAt: now,
  };

  const account: UserAccount = {
    uid,
    email: profile.email,
    displayName: 'Guest Judge',
    createdAt: now,
    lastLoginAt: now,
    preferences: {
      emailDeadlineReminders: true,
      weeklySummaryEnabled: true,
      aiPersonalizationEnabled: true,
      compactDashboard: false,
    },
  };

  const careerPaths: CareerRecommendation[] = [
    {
      id: `guest-career-1-${uid.slice(-6)}`,
      uid,
      title: 'AI/ML Engineer',
      category: 'Technology',
      fitScore: 91,
      description:
        'Designs, evaluates, and ships production LLM, retrieval, and machine learning services integrated into web products.',
      reasoning:
        'Strong Python and TypeScript foundation paired with interest in Applied AI and prior full-stack project execution.',
      requiredSkills: ['Python', 'PyTorch', 'RAG & Embeddings', 'SQL', 'REST APIs'],
      recommendedQualifications: ['B.Tech / B.E. CSE or equivalent', 'Applied ML portfolio projects'],
      learningRequirements: ['Neural network fundamentals', 'LLM evaluation', 'Vector retrieval pipelines'],
      careerOpportunities: ['Applied AI Engineer', 'ML Software Engineer', 'AI Systems Intern'],
      suggestedProjects: ['Syllabus RAG Study Assistant', 'Automated Resume Evaluator'],
      alternativePathways: ['Data Scientist', 'Full Stack AI Developer'],
      relevantIndustries: ['AI & SaaS', 'Developer Tools', 'FinTech'],
      isAiEstimate: true,
      createdAt: now,
    },
    {
      id: `guest-career-2-${uid.slice(-6)}`,
      uid,
      title: 'Full Stack Developer',
      category: 'Technology',
      fitScore: 86,
      description:
        'Architects end-to-end TypeScript web applications spanning accessible React interfaces, API gateways, and cloud databases.',
      reasoning:
        'Intermediate TypeScript, Git, and API project history make you nearly internship-ready with SQL depth as the primary lever.',
      requiredSkills: ['TypeScript', 'React', 'Node.js', 'SQL', 'Cloud Run / Docker'],
      recommendedQualifications: ['B.Tech / B.E.', 'Deployed full-stack portfolio'],
      learningRequirements: ['Database indexing & query tuning', 'Automated E2E testing'],
      careerOpportunities: ['Software Development Engineer', 'Product Engineer'],
      suggestedProjects: ['Real-Time Placement Tracker', 'Multi-Tenant Notes API'],
      alternativePathways: ['Cloud Engineer', 'Product Manager'],
      relevantIndustries: ['SaaS', 'EdTech', 'E-Commerce'],
      isAiEstimate: true,
      createdAt: now,
    },
    {
      id: `guest-career-3-${uid.slice(-6)}`,
      uid,
      title: 'Product Manager',
      category: 'Business',
      fitScore: 76,
      description:
        'Bridges user research, technical architecture tradeoffs, and measurable product metrics to guide cross-functional launches.',
      reasoning:
        'Combines technical fluency with clear career goal framing and structured prioritization.',
      requiredSkills: ['Product Strategy', 'SQL Analytics', 'User Research', 'Experimentation'],
      recommendedQualifications: ['Engineering + Product teardowns', 'APM internship prep'],
      learningRequirements: ['PRDs & success metrics', 'A/B testing analysis'],
      careerOpportunities: ['Associate Product Manager', 'Technical Product Intern'],
      suggestedProjects: ['AI Study Copilot PRD & Prototype'],
      alternativePathways: ['Business Analyst', 'AI Solutions Architect'],
      relevantIndustries: ['SaaS', 'EdTech', 'Consumer AI'],
      isAiEstimate: true,
      createdAt: now,
    },
  ];

  const skillAssessments: SkillAssessmentReport[] = [
    {
      id: `guest-skill-1-${uid.slice(-6)}`,
      uid,
      targetRole: 'AI/ML Engineer',
      readinessEstimate: 68,
      isAiEstimate: true,
      verificationLabel: 'AI-Estimated Gap Analysis',
      summary:
        'Solid Python and TypeScript engineering foundation. Closing SQL analytics, PyTorch training, and model evaluation gaps will raise internship readiness.',
      existingStrengths: existingSkills,
      missingSkills: [
        {
          skill: 'PyTorch & Neural Nets',
          currentLevel: 'none',
          targetLevel: 'intermediate',
          priority: 'critical',
          gapScore: 78,
          recommendation: 'Implement a classification pipeline with training loops and validation metrics.',
          estimatedHours: 28,
        },
        {
          skill: 'SQL Window Functions',
          currentLevel: 'beginner',
          targetLevel: 'intermediate',
          priority: 'high',
          gapScore: 55,
          recommendation: 'Practice joins, CTEs, and ranking queries on real product datasets.',
          estimatedHours: 14,
        },
        {
          skill: 'RAG & LLM Evaluation',
          currentLevel: 'beginner',
          targetLevel: 'intermediate',
          priority: 'high',
          gapScore: 52,
          recommendation: 'Build structured prompt tests and retrieval quality benchmarks.',
          estimatedHours: 16,
        },
        {
          skill: 'Containerized API Deployment',
          currentLevel: 'beginner',
          targetLevel: 'intermediate',
          priority: 'medium',
          gapScore: 40,
          recommendation: 'Ship a multi-stage Docker API on Cloud Run with health probes.',
          estimatedHours: 10,
        },
      ],
      recommendedLearningOrder: [
        'SQL Window Functions',
        'PyTorch & Neural Nets',
        'RAG & LLM Evaluation',
        'Containerized API Deployment',
      ],
      createdAt: now,
    },
  ];

  const roadmap: LearningRoadmap = {
    id: roadmapId,
    uid,
    targetRole: 'AI/ML Engineer',
    title: '30-Day Applied AI/ML Readiness Sprint',
    overview:
      'Balanced 12 hr/week execution sprint covering Python & SQL data mastery, scikit-learn/PyTorch modeling, RAG systems, and Cloud Run deployment.',
    totalDays: 30,
    weeklyMilestones: [
      {
        week: 1,
        title: 'Data Foundations & SQL',
        goal: 'Master Python data workflows, CTEs, and Pandas EDA.',
        deliverable: 'Cleaned benchmark notebook + SQL analysis script',
      },
      {
        week: 2,
        title: 'Supervised ML & Evaluation',
        goal: 'Build cross-validated models with clear precision/recall metrics.',
        deliverable: 'Trained scikit-learn classifier with error analysis',
      },
      {
        week: 3,
        title: 'PyTorch & Applied RAG',
        goal: 'Implement neural training loops and grounded document retrieval.',
        deliverable: 'Working RAG prototype with source citations',
      },
      {
        week: 4,
        title: 'Deployment & Portfolio Polish',
        goal: 'Containerize API endpoints, add tests, and publish GitHub documentation.',
        deliverable: 'Live Cloud Run demo + architecture README',
      },
    ],
    completedCount: 3,
    streakDays: 3,
    lastActivityDate: now.slice(0, 10),
    isAiGenerated: true,
    createdAt: now,
    updatedAt: now,
  };

  const learningTasks: LearningTask[] = Array.from({ length: 30 }, (_, idx) => {
    const day = idx + 1;
    const week = Math.min(4, Math.floor(idx / 7) + 1);
    const seed = ROADMAP_TOPICS[idx % ROADMAP_TOPICS.length];
    const phaseLabel =
      week === 1
        ? seed.topic
        : week === 2
          ? `Applied ML · ${seed.topic}`
          : week === 3
            ? `Deep Learning & RAG · ${seed.topic}`
            : `Production & Interview Prep · ${seed.topic}`;
    const completed = day <= 3;

    return {
      id: `guest-task-${uid.slice(-6)}-${day}`,
      uid,
      roadmapId,
      day,
      week,
      topic: phaseLabel,
      objective: seed.objective,
      description: `Day ${day} focused session (~60 min): implement hands-on exercises and log concise notes in your repository.`,
      resourceTitle: seed.resourceTitle,
      resourceUrl: seed.resourceUrl,
      estimatedMinutes: 60,
      completed,
      ...(completed ? { completedAt: now } : {}),
    };
  });

  const projects: ProjectItem[] = [
    {
      id: `guest-proj-1-${uid.slice(-6)}`,
      uid,
      title: 'Campus Syllabus RAG Assistant',
      difficulty: 'Intermediate',
      problemStatement:
        'Students spend hours searching across multi-hundred-page lecture PDFs and past exam papers without verifiable citations.',
      description:
        'Full-stack retrieval-augmented study assistant indexing course handouts with Gemini structured synthesis and page-level source citations.',
      requiredSkills: ['Python', 'TypeScript', 'Vector Search', 'REST APIs'],
      techStack: ['React', 'TypeScript', 'Node.js', 'Gemini API'],
      architectureOverview:
        'PDF Chunker -> Embedding Index -> Top-K Retrieval -> Gemini Grounded Response with Citation Verification.',
      implementationStages: [
        {
          id: 'stage-1',
          title: 'PDF Chunking & Metadata Schema',
          description: 'Split syllabi into 500-token overlapping windows with course tags.',
          completed: true,
        },
        {
          id: 'stage-2',
          title: 'Grounded Retrieval Endpoint',
          description: 'Score cosine similarity and enforce Zod citation output schema.',
          completed: false,
        },
        {
          id: 'stage-3',
          title: 'Evaluation Suite & Cloud Run Deploy',
          description: 'Benchmark 20 student queries and deploy container health checks.',
          completed: false,
        },
      ],
      expectedOutcome: 'Live study tool with <1.5s median retrieval latency and documented accuracy eval.',
      githubChecklist: [
        'Architecture diagram in README.md',
        'Structured retrieval evaluation script',
        'Zero committed secrets (.env.example provided)',
      ],
      portfolioTips: ['Record a 60-second demo GIF showing source highlighting'],
      status: 'in_progress',
      githubUrl: 'https://github.com/Aditya-6286/promptwar',
      isAiRecommended: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const applications: OpportunityApplication[] = [
    {
      id: `guest-app-1-${uid.slice(-6)}`,
      uid,
      opportunityId: 'opp-gsoc',
      opportunityTitle: 'Google Summer of Code (GSoC)',
      organisation: 'Google Open Source',
      deadline: 'Annual cycle — check official timeline (typically Feb–Apr applications)',
      applicationLink: 'https://summerofcode.withgoogle.com/',
      status: 'preparing',
      reminderDate: '2027-02-15',
      notes: 'Shortlisting Python & Developer Tooling mentor organizations.',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const chatSessions: ChatSession[] = [
    {
      id: `guest-chat-1-${uid.slice(-6)}`,
      uid,
      title: 'Welcome Guest Judge — AI Career Coach',
      createdAt: now,
      updatedAt: now,
      messages: [
        {
          id: randomUUID(),
          role: 'assistant',
          content:
            'Welcome to CareerPilot AI Guest Demo Mode! I am synced with this sample student profile (Ananya Verma, B.Tech CSE, targeting AI/ML Engineer at 68% AI-estimated readiness with 3/30 roadmap days completed). Ask any career, skill gap, interview, or weekly planning question below to test live Gemini coaching.',
          agentsConsulted: ['career_coach', 'skill_gap', 'learning_roadmap'],
          recommendedActions: [
            'Ask: "Which skills should I prioritize this week for an AI internship?"',
            'Test any AI page (Career Discovery, Skill Gap, Roadmap, Project Lab, Opportunities) without logging in.',
          ],
          createdAt: now,
        },
      ],
    },
  ];

  const agentMemory: AgentMemory = {
    uid,
    targetCareerRole: 'AI/ML Engineer',
    readinessEstimate: 68,
    topStrengths: ['Python', 'TypeScript', 'Git & GitHub', 'Data Structures'],
    prioritySkillGaps: ['PyTorch & Neural Nets', 'SQL Window Functions', 'RAG & LLM Evaluation'],
    completedTaskCount: 3,
    activeProjectTitles: ['Campus Syllabus RAG Assistant'],
    recentRecommendations: [
      {
        agent: 'skill_gap',
        summary: 'AI/ML Engineer: 68% AI-estimated readiness',
        createdAt: now,
      },
      {
        agent: 'learning_roadmap',
        summary: 'Generated 30-day sprint for AI/ML Engineer (3/30 tasks done)',
        createdAt: now,
      },
    ],
    weeklySummary:
      'Strong start with 3 consecutive study days completed. Focus next on SQL window functions and Milestone 2 of your Campus Syllabus RAG Assistant.',
    updatedAt: now,
  };

  const notifications: NotificationItem[] = [
    {
      id: `guest-notif-1-${uid.slice(-6)}`,
      uid,
      type: 'ai_insight',
      title: 'Guest Demo Workspace Ready',
      message:
        'Explore all six Gemini AI agents immediately. Your session is isolated and private to your browser.',
      read: false,
      actionUrl: '/coach',
      createdAt: now,
    },
    {
      id: `guest-notif-2-${uid.slice(-6)}`,
      uid,
      type: 'deadline',
      title: 'Reminder set: Google Summer of Code (GSoC)',
      message: 'Application status: preparing. Reminder scheduled for 2027-02-15.',
      read: false,
      actionUrl: '/opportunities',
      createdAt: now,
    },
  ];

  return {
    uid,
    lastAccessedAt: Date.now(),
    account,
    profile,
    careerPaths,
    skillAssessments,
    roadmaps: [roadmap],
    learningTasks,
    projects,
    applications,
    agentMemory,
    chatSessions,
    notifications,
  };
}

class GuestWorkspaceManager {
  private readonly workspaces = new Map<string, GuestWorkspace>();

  private pruneExpiredAndOverflow(): void {
    const cutoff = Date.now() - GUEST_TTL_MS;
    for (const [id, ws] of this.workspaces.entries()) {
      if (ws.lastAccessedAt < cutoff) {
        this.workspaces.delete(id);
      }
    }
    while (this.workspaces.size > MAX_GUEST_WORKSPACES) {
      const oldestKey = this.workspaces.keys().next().value;
      if (!oldestKey) break;
      this.workspaces.delete(oldestKey);
    }
  }

  /**
   * Returns an existing isolated workspace for `uid` or deterministically seeds
   * a fresh demo workspace (e.g., on first login-free visit or cold Cloud Run instance).
   */
  getOrCreate(uid: string): GuestWorkspace {
    this.pruneExpiredAndOverflow();
    const existing = this.workspaces.get(uid);
    if (existing) {
      existing.lastAccessedAt = Date.now();
      // Refresh LRU position cleanly
      this.workspaces.delete(uid);
      this.workspaces.set(uid, existing);
      return existing;
    }
    const created = createSeededWorkspace(uid);
    this.workspaces.set(uid, created);
    return created;
  }

  reset(uid: string): GuestWorkspace {
    const fresh = createSeededWorkspace(uid);
    this.workspaces.delete(uid);
    this.workspaces.set(uid, fresh);
    return fresh;
  }

  clearAll(): void {
    this.workspaces.clear();
  }
}

export const guestWorkspaceStore = new GuestWorkspaceManager();

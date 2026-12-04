import type {
  AgentMemory,
  CareerRecommendation,
  DashboardSnapshot,
  LearningRoadmap,
  LearningTask,
  NotificationItem,
  OpportunityApplication,
  OpportunityRecord,
  ProjectItem,
  SkillAssessmentReport,
  StudentProfile,
} from '@careerpilot/shared';

interface DashboardInput {
  profile: StudentProfile | null;
  assessments: SkillAssessmentReport[];
  roadmapBundle: { roadmap: LearningRoadmap | null; tasks: LearningTask[] };
  projects: ProjectItem[];
  savedCareerPaths: CareerRecommendation[];
  applications: OpportunityApplication[];
  opportunities: OpportunityRecord[];
  agentMemory: AgentMemory | null;
  notifications: NotificationItem[];
}

/**
 * Derives deterministic next actions and lightweight opportunity relevance
 * purely from persisted student records without fabricating external state.
 */
export function buildDashboardSnapshot(input: DashboardInput): DashboardSnapshot {
  const {
    profile,
    assessments,
    roadmapBundle,
    projects,
    savedCareerPaths,
    applications,
    opportunities,
    agentMemory,
    notifications,
  } = input;

  const latestAssessment = assessments[0] ?? null;
  const { roadmap, tasks } = roadmapBundle;
  const todayTasks = tasks.filter((t) => !t.completed).slice(0, 4);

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
        description:
          'Turn your priority skill gaps into structured daily tasks and weekly milestones.',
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
        description:
          'Build a role-aligned project to convert theoretical skills into proof of work.',
        route: '/projects',
        sourceLabel: 'Project Recommendation Agent',
      };
    } else {
      nextRecommendedAction = {
        title: 'Review Matched Opportunities & Apply',
        description:
          'Explore verified fellowships, internships, and competitions aligned with your profile.',
        route: '/opportunities',
        sourceLabel: 'Opportunity Discovery Agent',
      };
    }
  }

  const profileSkillSet = new Set(
    (profile?.existingSkills || []).map((s) => s.name.toLowerCase()),
  );
  const recommendedOpportunities = opportunities
    .map((opp) => {
      const overlap = opp.requiredSkills.filter((reqSkill) =>
        [...profileSkillSet].some(
          (ps) =>
            reqSkill.toLowerCase().includes(ps) || ps.includes(reqSkill.toLowerCase()),
        ),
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
}

import type { DashboardSnapshot } from '@careerpilot/shared';

export interface CompactStudentContext {
  hasProfile: boolean;
  summaryText: string;
  targetRole: string;
  skillsSummary: string;
  readinessEstimate: number;
  completedTasks: number;
  totalTasks: number;
  activeProjects: string[];
  recentRecommendations: string[];
}

export function buildCompactStudentContext(snapshot: DashboardSnapshot): CompactStudentContext {
  const { profile, latestAssessment, roadmap, allTasks, projects, applications, agentMemory } =
    snapshot;

  if (!profile) {
    return {
      hasProfile: false,
      summaryText: 'Student profile is not completed yet.',
      targetRole: '',
      skillsSummary: 'None recorded',
      readinessEstimate: 0,
      completedTasks: 0,
      totalTasks: 0,
      activeProjects: [],
      recentRecommendations: [],
    };
  }

  const targetRole =
    profile.targetCareerRole ||
    profile.preferredJobRoles[0] ||
    agentMemory?.targetCareerRole ||
    'Undecided';

  const skillsSummary =
    profile.existingSkills.length > 0
      ? profile.existingSkills.map((s) => `${s.name}(${s.level})`).join(', ')
      : 'None listed';

  const completedTasks = allTasks.filter((t) => t.completed).length;
  const totalTasks = allTasks.length;
  const activeProjects = projects
    .filter((p) => p.status !== 'completed')
    .map((p) => `${p.title} [${p.status}]`)
    .slice(0, 5);

  const recentRecommendations = (agentMemory?.recentRecommendations || [])
    .slice(0, 4)
    .map((r) => `${r.agent}: ${r.summary}`);

  const lines = [
    `Student: ${profile.name} | ${profile.degree} (${profile.department}), Year: ${profile.academicYear}, Grad: ${profile.graduationYear}`,
    `Target Role: ${targetRole} | Experience: ${profile.experienceLevel} | Study hrs/wk: ${profile.availableStudyHoursPerWeek}`,
    `Interests: ${profile.careerInterests.join(', ') || 'General'} | Industries: ${profile.preferredIndustries.join(', ') || 'Any'}`,
    `Skills: ${skillsSummary}`,
    `Learning Prefs: ${profile.learningPreferences.join(', ') || 'Flexible'} | Certs: ${profile.existingCertifications.join(', ') || 'None'}`,
    latestAssessment
      ? `Latest Skill Gap (${latestAssessment.targetRole}): ${latestAssessment.readinessEstimate}% AI-estimated readiness; Missing: ${latestAssessment.missingSkills
          .slice(0, 5)
          .map((m) => `${m.skill}(${m.priority})`)
          .join(', ')}`
      : 'Skill Gap Report: Not run yet',
    roadmap
      ? `Roadmap (${roadmap.targetRole}): ${completedTasks}/${totalTasks} tasks done, streak ${roadmap.streakDays}d`
      : 'Roadmap: Not generated yet',
    `Projects (${projects.length}): ${activeProjects.join('; ') || 'None active'}`,
    `Tracked Applications: ${applications.length}`,
  ];

  return {
    hasProfile: true,
    summaryText: lines.join('\n'),
    targetRole,
    skillsSummary,
    readinessEstimate: latestAssessment?.readinessEstimate ?? agentMemory?.readinessEstimate ?? 0,
    completedTasks,
    totalTasks,
    activeProjects,
    recentRecommendations,
  };
}

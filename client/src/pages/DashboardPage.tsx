import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  Flame,
  FolderGit2,
  Sparkles,
  Target,
} from 'lucide-react';
import type { DashboardSnapshot } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Progress, Skeleton } from '@/components/ui/Progress';
import { ErrorState, PageHeader } from '@/components/ui/StateViews';
import {
  SkillGapBarChart,
  WeeklyProgressChart,
} from '@/components/charts/DashboardCharts';

export function DashboardPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const [data, setData] = React.useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const snap = await api.getDashboard();
      setData(snap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleToggleTask = async (taskId: string, completed: boolean) => {
    try {
      await api.toggleRoadmapTask(taskId, completed);
      pushToast({
        type: 'success',
        title: completed ? 'Task completed!' : 'Task marked pending',
      });
      load();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update task',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || 'Unable to fetch dashboard'} onRetry={load} />;
  }

  const {
    profile,
    latestAssessment,
    roadmap,
    todayTasks,
    allTasks,
    projects,
    recommendedOpportunities,
    agentMemory,
    nextRecommendedAction,
  } = data;

  const roadmapPercent =
    roadmap && roadmap.totalDays > 0
      ? Math.round((roadmap.completedCount / roadmap.totalDays) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${profile?.name || user?.displayName || 'Student'}`}
        subtitle={
          profile
            ? `${profile.degree} in ${profile.department} · ${profile.college} · Class of ${profile.graduationYear}`
            : 'Complete your onboarding profile to unlock personalized multi-agent guidance.'
        }
        actions={
          <>
            <Link to="/onboarding">
              <Button variant="outline" size="sm">
                {profile?.onboardingCompleted ? 'Edit Profile' : 'Start Onboarding'}
              </Button>
            </Link>
            <Link to="/coach">
              <Button size="sm">
                <Sparkles className="h-4 w-4" />
                Open AI Coach
              </Button>
            </Link>
          </>
        }
      />

      {/* Next Recommended Action Banner */}
      <Card className="border-violet-500/35 bg-gradient-to-r from-violet-950/60 via-[#0d142c] to-blue-950/50">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Badge variant="violet" className="mb-2">
              Next Recommended Action · {nextRecommendedAction.sourceLabel}
            </Badge>
            <h2 className="text-lg font-semibold text-white">
              {nextRecommendedAction.title}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {nextRecommendedAction.description}
            </p>
          </div>
          <Link to={nextRecommendedAction.route} className="shrink-0">
            <Button>
              Take Action
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Card>

      {/* Top KPI Cards (All sourced from real saved data) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Career Goal</span>
            <Compass className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 truncate text-lg font-bold text-white">
            {profile?.targetCareerRole || 'Not selected'}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {profile?.preferredIndustries.slice(0, 2).join(', ') || 'Set target role in Profile'}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Readiness Estimate</span>
            <Target className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {latestAssessment ? `${latestAssessment.readinessEstimate}%` : '—'}
            </span>
            {latestAssessment && (
              <Badge variant="blue" className="text-[10px]">
                AI Estimate
              </Badge>
            )}
          </div>
          <Progress
            value={latestAssessment?.readinessEstimate || 0}
            label="Readiness estimate"
            className="mt-2.5"
          />
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{roadmap?.totalDays || 30}-Day Roadmap</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{roadmapPercent}%</span>
            <span className="text-xs text-slate-400">
              {roadmap ? `${roadmap.completedCount}/${roadmap.totalDays} days` : 'Not started'}
            </span>
          </div>
          <div className="mt-2 text-xs text-amber-300">
            {roadmap ? `${roadmap.streakDays}-day learning streak` : 'Generate in Roadmap'}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Projects</span>
            <FolderGit2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{projects.length}</div>
          <div className="mt-2 text-xs text-slate-400">
            {projects.filter((p) => p.status === 'completed').length} completed ·{' '}
            {projects.filter((p) => p.status === 'in_progress').length} in progress
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Skill Gap Overview</CardTitle>
              <CardDescription>
                {latestAssessment
                  ? `${latestAssessment.verificationLabel} for ${latestAssessment.targetRole}`
                  : 'Self-reported skill baseline'}
              </CardDescription>
            </div>
            <Link to="/skills">
              <Button variant="ghost" size="sm">
                Analyze
              </Button>
            </Link>
          </CardHeader>
          <SkillGapBarChart
            assessment={latestAssessment}
            existingSkills={profile?.existingSkills || []}
          />
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Weekly Learning Velocity</CardTitle>
              <CardDescription>
                Completed vs remaining tasks across your {roadmap?.totalDays === 90 ? '12' : '4'}-week plan
              </CardDescription>
            </div>
            <Link to="/roadmap">
              <Button variant="ghost" size="sm">
                View Plan
              </Button>
            </Link>
          </CardHeader>
          <WeeklyProgressChart tasks={allTasks} />
        </Card>
      </div>

      {/* Daily Tasks & Weekly Milestones */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Upcoming Daily Tasks</CardTitle>
              <CardDescription>Check off tasks to update your streak and AI memory</CardDescription>
            </div>
            <Link to="/roadmap">
              <Button variant="outline" size="sm">
                All {roadmap?.totalDays || 30} Days
              </Button>
            </Link>
          </CardHeader>
          {todayTasks.length === 0 ? (
            <p className="text-sm text-slate-400">
              No pending tasks. Generate or regenerate a 30-day roadmap to begin.
            </p>
          ) : (
            <div className="space-y-2.5">
              {todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task.id, !task.completed)}
                    aria-pressed={task.completed}
                    className="mt-0.5 rounded text-slate-400 hover:text-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                    aria-label={`Mark Day ${task.day} (${task.topic}) as ${task.completed ? 'incomplete' : 'complete'}`}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white">
                        Day {task.day}: {task.topic}
                      </span>
                      <Badge>{task.estimatedMinutes} min</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{task.objective}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Weekly Milestones & Recent AI Insights</CardTitle>
              <CardDescription>Live summary from your central orchestrator memory</CardDescription>
            </div>
          </CardHeader>
          <div className="space-y-4">
            {roadmap?.weeklyMilestones?.length ? (
              <div className="space-y-2">
                {roadmap.weeklyMilestones.map((m) => (
                  <div
                    key={m.week}
                    className="rounded-xl border border-slate-800 bg-slate-900/50 p-3"
                  >
                    <div className="text-xs font-semibold text-blue-400">
                      Week {m.week}: {m.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-300">{m.deliverable}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Weekly milestones will appear once your 30-day roadmap is generated.
              </p>
            )}

            {agentMemory?.recentRecommendations?.length ? (
              <div className="border-t border-slate-800 pt-3">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recent AI Recommendations
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {agentMemory.recentRecommendations.slice(0, 3).map((rec, i) => (
                    <li key={`${rec.agent}-${i}`} className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                      <span>{rec.summary}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      {/* Recommended Opportunities */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Recommended Opportunities</CardTitle>
            <CardDescription>
              Curated official portals and labeled sample references matched to your skills
            </CardDescription>
          </div>
          <Link to="/opportunities">
            <Button variant="outline" size="sm">
              Explore Center
            </Button>
          </Link>
        </CardHeader>
        <div className="grid gap-4 md:grid-cols-2">
          {recommendedOpportunities.map((opp) => (
            <div
              key={opp.id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-white">{opp.title}</div>
                  <div className="text-xs text-slate-400">{opp.organisation}</div>
                </div>
                <Badge
                  variant={
                    opp.verificationStatus === 'verified_official' ? 'emerald' : 'amber'
                  }
                >
                  {opp.verificationStatus === 'verified_official'
                    ? 'Verified Portal'
                    : 'Sample Reference'}
                </Badge>
              </div>
              <p className="mt-2 line-clamp-2 text-xs text-slate-400">{opp.description}</p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-blue-300">Match ~{opp.matchScore ?? 60}%</span>
                <a
                  href={opp.applicationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-400 hover:underline"
                >
                  Official Link →
                </a>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

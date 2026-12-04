import * as React from 'react';
import type { DashboardSnapshot } from '@careerpilot/shared';
import { api } from '@/lib/api';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress, Skeleton } from '@/components/ui/Progress';
import { ErrorState, PageHeader } from '@/components/ui/StateViews';
import {
  ApplicationStatusChart,
  SkillGapBarChart,
  WeeklyProgressChart,
} from '@/components/charts/DashboardCharts';

export function AnalyticsPage() {
  const [data, setData] = React.useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const load = React.useCallback(() => {
    setLoading(true);
    setError('');
    api
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || 'Analytics unavailable'} onRetry={load} />;
  }

  const completedTasks = data.allTasks.filter((t) => t.completed).length;
  const totalTasks = data.allTasks.length;
  const completedProjects = data.projects.filter((p) => p.status === 'completed').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress & Analytics"
        subtitle="Real-time metrics computed directly from your Firestore learning tasks, projects, assessments, and applications."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="text-xs text-slate-400">Tasks Completed</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {completedTasks} / {totalTasks}
          </div>
          <Progress
            value={totalTasks ? (completedTasks / totalTasks) * 100 : 0}
            label="Task completion percentage"
            className="mt-3"
          />
        </Card>
        <Card>
          <div className="text-xs text-slate-400">Learning Streak</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {data.roadmap?.streakDays ?? 0} days
          </div>
        </Card>
        <Card>
          <div className="text-xs text-slate-400">Projects Completed</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {completedProjects} / {data.projects.length}
          </div>
        </Card>
        <Card>
          <div className="text-xs text-slate-400">Applications Tracked</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {data.applications.length}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Skill Benchmark vs Target</CardTitle>
              <CardDescription>
                {data.latestAssessment?.verificationLabel || 'Self-reported baseline'}
              </CardDescription>
            </div>
            {data.latestAssessment && (
              <Badge variant="violet">
                {data.latestAssessment.readinessEstimate}% AI Estimate
              </Badge>
            )}
          </CardHeader>
          <SkillGapBarChart
            assessment={data.latestAssessment}
            existingSkills={data.profile?.existingSkills || []}
          />
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Weekly Learning Completion</CardTitle>
              <CardDescription>Completed vs pending daily tasks by week</CardDescription>
            </div>
          </CardHeader>
          <WeeklyProgressChart tasks={data.allTasks} />
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Opportunity Application Funnel</CardTitle>
            <CardDescription>Breakdown of tracked internships, fellowships, and hackathons</CardDescription>
          </div>
        </CardHeader>
        <ApplicationStatusChart applications={data.applications} />
      </Card>
    </div>
  );
}

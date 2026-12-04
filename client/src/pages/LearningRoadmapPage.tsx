import * as React from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Flame,
  Map,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { LearningRoadmap, LearningTask } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Progress, Skeleton } from '@/components/ui/Progress';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/StateViews';

export function LearningRoadmapPage() {
  const { profile } = useAuth();
  const { pushToast } = useToast();

  const [roadmap, setRoadmap] = React.useState<LearningRoadmap | null>(null);
  const [tasks, setTasks] = React.useState<LearningTask[]>([]);
  const [targetRole, setTargetRole] = React.useState(
    profile?.targetCareerRole || 'Software Developer',
  );
  const [durationDays, setDurationDays] = React.useState<30 | 90>(30);
  const [weekFilter, setWeekFilter] = React.useState<number | 'all'>('all');
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [generating, setGenerating] = React.useState(false);

  React.useEffect(() => {
    if (profile?.targetCareerRole) setTargetRole(profile.targetCareerRole);
  }, [profile]);

  const loadRoadmap = React.useCallback(() => {
    setLoading(true);
    setLoadError('');
    api
      .getRoadmap()
      .then((res) => {
        setRoadmap(res.roadmap);
        setTasks(res.tasks);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load learning roadmap');
      })
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadRoadmap();
  }, [loadRoadmap]);

  const handleGenerate = async (regenerate = false) => {
    if (!targetRole.trim()) return;
    setGenerating(true);
    try {
      const res = await api.generateRoadmap({
        targetRole: targetRole.trim(),
        durationDays,
        regenerate,
      });
      setRoadmap(res.roadmap);
      setTasks(res.tasks);
      setWeekFilter('all');
      pushToast({
        type: 'success',
        title: `${durationDays}-Day Roadmap generated!`,
        description: `${res.tasks.length} daily learning tasks saved.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Roadmap generation failed',
        description: err instanceof Error ? err.message : 'Check Gemini API configuration.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = async (task: LearningTask) => {
    try {
      const res = await api.toggleRoadmapTask(task.id, !task.completed);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.task : t)));
      if (res.roadmap) setRoadmap(res.roadmap);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update task',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const percent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  const visibleTasks =
    weekFilter === 'all' ? tasks : tasks.filter((t) => t.week === weekFilter);
  const weekNumbers = roadmap
    ? roadmap.weeklyMilestones.map((m) => m.week)
    : [1, 2, 3, 4];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personalized Learning Roadmap"
        subtitle="30-day intensive or 90-day mastery study plans with daily objectives, public resources, weekly milestones, and streaks."
      />

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            aria-label="Target Career Role"
            placeholder="Target Career Role"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="flex-1"
          />
          <Select
            aria-label="Roadmap Duration"
            className="sm:w-44"
            value={String(durationDays)}
            onChange={(e) => setDurationDays(Number(e.target.value) === 90 ? 90 : 30)}
          >
            <option value="30">30-Day Sprint</option>
            <option value="90">90-Day Mastery</option>
          </Select>
          <Button onClick={() => handleGenerate(Boolean(roadmap))} loading={generating}>
            {roadmap ? (
              <>
                <RefreshCw className="h-4 w-4" />
                Regenerate ({durationDays}d)
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate {durationDays}-Day Plan
              </>
            )}
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={loadRoadmap} />
      ) : !roadmap ? (
        <EmptyState
          icon={<Map className="h-6 w-6" />}
          title="No Active Learning Roadmap"
          description="Generate a 30-day or 90-day adaptive study plan tailored to your weekly hours and priority skill gaps."
        />
      ) : roadmap ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="md:col-span-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge variant="violet">
                    AI-Generated {roadmap.totalDays}-Day Plan
                  </Badge>
                  <h2 className="mt-2 text-xl font-bold text-white">{roadmap.title}</h2>
                  <p className="mt-1 text-sm text-slate-400">{roadmap.overview}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{percent}%</div>
                  <div className="text-xs text-slate-400">
                    {completedCount} / {tasks.length} done
                  </div>
                </div>
              </div>
              <Progress value={percent} label={`Roadmap completion ${percent}%`} className="mt-4" />
            </Card>

            <Card className="flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Flame className="h-4 w-4 text-amber-400" />
                Learning Streak
              </div>
              <div className="mt-2 text-3xl font-bold text-white">
                {roadmap.streakDays} Days
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Complete at least one task daily to keep your streak alive.
              </p>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {roadmap.weeklyMilestones.map((m) => (
              <Card key={m.week}>
                <Badge variant="blue">Week {m.week}</Badge>
                <h3 className="mt-2 text-sm font-semibold text-white">{m.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{m.goal}</p>
                <div className="mt-3 border-t border-slate-800 pt-2 text-[11px] text-violet-300">
                  Deliverable: {m.deliverable}
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Daily Learning Tasks</CardTitle>
                <CardDescription>
                  Click any circle to save completion state in Firestore
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant={weekFilter === 'all' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setWeekFilter('all')}
                >
                  All ({tasks.length})
                </Button>
                {weekNumbers.map((w) => (
                  <Button
                    key={w}
                    variant={weekFilter === w ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setWeekFilter(w)}
                  >
                    W{w}
                  </Button>
                ))}
              </div>
            </CardHeader>

            <div className="space-y-2.5">
              {visibleTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(task)}
                    aria-pressed={task.completed}
                    className="mt-0.5 rounded text-slate-400 hover:text-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                    aria-label={`Mark day ${task.day} (${task.topic}) as ${task.completed ? 'incomplete' : 'complete'}`}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-medium text-white">
                        Day {task.day}: {task.topic}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge>Week {task.week}</Badge>
                        <Badge variant="blue">{task.estimatedMinutes} min</Badge>
                      </div>
                    </div>
                    <div className="mt-1 text-xs font-medium text-violet-300">
                      {task.objective}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{task.description}</p>
                    <a
                      href={task.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs text-blue-400 hover:underline"
                    >
                      {task.resourceTitle}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}

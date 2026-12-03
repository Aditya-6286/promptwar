import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  LearningTask,
  OpportunityApplication,
  SkillAssessmentReport,
  SkillEntry,
} from '@careerpilot/shared';
import { proficiencyToScore } from '@/lib/utils';

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0b1120',
  border: '1px solid rgba(148,163,184,0.22)',
  borderRadius: '12px',
  color: '#f1f5f9',
  fontSize: '12px',
};

export function SkillGapBarChart({
  assessment,
  existingSkills,
}: {
  assessment: SkillAssessmentReport | null;
  existingSkills: SkillEntry[];
}) {
  const data = assessment
    ? assessment.missingSkills.slice(0, 6).map((item) => ({
        skill: item.skill.length > 14 ? `${item.skill.slice(0, 12)}…` : item.skill,
        Current: proficiencyToScore(item.currentLevel),
        Target: proficiencyToScore(item.targetLevel),
      }))
    : existingSkills.slice(0, 6).map((s) => ({
        skill: s.name.length > 14 ? `${s.name.slice(0, 12)}…` : s.name,
        Current: proficiencyToScore(s.level),
        Target: 80,
      }));

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-500">
        Add skills or run a Skill Gap Analysis to visualize proficiency comparisons.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis dataKey="skill" stroke="#94a3b8" fontSize={11} />
          <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
          <Bar dataKey="Current" fill="#8b5cf6" radius={[6, 6, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="Target" fill="#38bdf8" radius={[6, 6, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyProgressChart({ tasks }: { tasks: LearningTask[] }) {
  if (tasks.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-500">
        Generate your 30-day Learning Roadmap to track weekly task velocity.
      </div>
    );
  }

  const maxWeek = Math.max(4, ...tasks.map((t) => t.week));
  const weeks = Array.from({ length: maxWeek }, (_, i) => i + 1).map((wk) => {
    const wkTasks = tasks.filter((t) => t.week === wk);
    const done = wkTasks.filter((t) => t.completed).length;
    return {
      week: `W${wk}`,
      Completed: done,
      Remaining: Math.max(0, wkTasks.length - done),
    };
  });

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={weeks} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.6} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.05} />
            </linearGradient>
            <linearGradient id="remainingGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis dataKey="week" stroke="#94a3b8" fontSize={11} />
          <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
          <Area
            type="monotone"
            dataKey="Completed"
            stroke="#a78bfa"
            fill="url(#completedGrad)"
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="Remaining"
            stroke="#38bdf8"
            fill="url(#remainingGrad)"
            strokeWidth={2}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const PIE_COLORS = ['#8b5cf6', '#3b82f6', '#38bdf8', '#10b981', '#f59e0b', '#f43f5e'];

export function ApplicationStatusChart({
  applications,
}: {
  applications: OpportunityApplication[];
}) {
  if (applications.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center text-sm text-slate-500">
        Save or track an opportunity to view your application pipeline.
      </div>
    );
  }

  const counts = applications.reduce<Record<string, number>>((acc, app) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  const data = Object.entries(counts).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={45}
            outerRadius={72}
            paddingAngle={4}
            isAnimationActive={false}
          >
            {data.map((entry, idx) => (
              <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

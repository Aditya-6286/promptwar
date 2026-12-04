import * as React from 'react';
import { Plus, Sparkles, Target, Trash2 } from 'lucide-react';
import type {
  ProficiencyLevel,
  SkillAssessmentReport,
  SkillEntry,
} from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select } from '@/components/ui/Input';
import { Progress } from '@/components/ui/Progress';
import { EmptyState, PageHeader } from '@/components/ui/StateViews';
import { SkillGapBarChart } from '@/components/charts/DashboardCharts';

export function SkillGapPage() {
  const { profile, setProfile } = useAuth();
  const { pushToast } = useToast();

  const [targetRole, setTargetRole] = React.useState(
    profile?.targetCareerRole || 'Software Developer',
  );
  const [skills, setSkills] = React.useState<SkillEntry[]>(profile?.existingSkills || []);
  const [newSkill, setNewSkill] = React.useState('');
  const [newLevel, setNewLevel] = React.useState<ProficiencyLevel>('beginner');
  const [assessments, setAssessments] = React.useState<SkillAssessmentReport[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = React.useState<string>('');
  const [analyzing, setAnalyzing] = React.useState(false);
  const [savingSkills, setSavingSkills] = React.useState(false);
  const [loadError, setLoadError] = React.useState('');

  React.useEffect(() => {
    if (profile) {
      setSkills(profile.existingSkills);
      if (profile.targetCareerRole) setTargetRole(profile.targetCareerRole);
    }
  }, [profile]);

  const loadAssessments = React.useCallback(() => {
    setLoadError('');
    api
      .getSkillAssessments()
      .then((res) => {
        setAssessments(res.assessments);
        if (res.assessments.length > 0) setSelectedAssessmentId(res.assessments[0].id);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to load skill assessments.');
      });
  }, []);

  React.useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const latest =
    assessments.find((a) => a.id === selectedAssessmentId) ?? assessments[0] ?? null;

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      pushToast({ type: 'info', title: 'Skill already listed' });
      return;
    }
    setSkills((prev) => [
      ...prev,
      {
        name: trimmed,
        level: newLevel,
        verified: false,
        source: 'self_reported',
        updatedAt: new Date().toISOString(),
      },
    ]);
    setNewSkill('');
  };

  const handleLevelChange = (idx: number, level: ProficiencyLevel) => {
    setSkills((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, level, updatedAt: new Date().toISOString() } : s)),
    );
  };

  const handleSaveSkills = async () => {
    if (!profile) {
      pushToast({ type: 'info', title: 'Complete onboarding first to persist skills.' });
      return;
    }
    setSavingSkills(true);
    try {
      const res = await api.upsertProfile({
        ...profile,
        targetCareerRole: targetRole,
        existingSkills: skills,
      });
      setProfile(res.profile);
      pushToast({ type: 'success', title: 'Self-assessed skills saved to Firestore' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Save failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSavingSkills(false);
    }
  };

  const handleRunGapAnalysis = async () => {
    if (!targetRole.trim()) return;
    setAnalyzing(true);
    try {
      const res = await api.analyzeSkillGap({ targetRole: targetRole.trim(), skills });
      setAssessments((prev) => [res.report, ...prev]);
      pushToast({
        type: 'success',
        title: 'Skill Gap Analysis complete',
        description: `AI-estimated readiness: ${res.report.readinessEstimate}%`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Skill Gap Analysis failed',
        description: err instanceof Error ? err.message : 'Check Gemini API configuration.',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Gap Analysis"
        subtitle="Manage your self-assessed competencies and benchmark them against target role standards."
        actions={
            <Button onClick={handleRunGapAnalysis} loading={analyzing}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Run AI Skill Gap Agent
            </Button>
          }
        />

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {loadError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Self-Assessed Skills Editor */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Your Competencies (Self-Reported)</CardTitle>
              <CardDescription>
                Clearly distinguished from AI-estimated gap scores
              </CardDescription>
            </div>
            <Badge variant="emerald">Self-Assessed Baseline</Badge>
          </CardHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="sg-target">Target Career Role</Label>
              <Input
                id="sg-target"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Data Analyst"
              />
            </div>

            <div className="flex gap-2">
              <Input
                aria-label="Add skill name"
                placeholder="Add skill (SQL, Figma, Excel...)"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
              />
              <Select
                aria-label="New skill level"
                className="w-36"
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as ProficiencyLevel)}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </Select>
              <Button
                type="button"
                variant="secondary"
                aria-label="Add skill"
                onClick={handleAddSkill}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {skills.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-400">
                  No skills recorded yet. Add your first skill above.
                </p>
              ) : (
                skills.map((s, idx) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2"
                >
                  <span className="truncate text-sm font-medium text-white">{s.name}</span>
                  <div className="flex items-center gap-2">
                    <Select
                      aria-label={`Proficiency for ${s.name}`}
                      className="h-8 w-32 py-1 text-xs"
                      value={s.level}
                      onChange={(e) =>
                        handleLevelChange(idx, e.target.value as ProficiencyLevel)
                      }
                    >
                      <option value="none">None</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                      <option value="expert">Expert</option>
                    </Select>
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                      aria-label={`Remove ${s.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                ))
              )}
            </div>

            <Button
              variant="outline"
              className="w-full"
              loading={savingSkills}
              onClick={handleSaveSkills}
            >
              Save Skill Inventory
            </Button>
          </div>
        </Card>

        {/* Right: Chart + Gap Report */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Skill Comparison Chart</CardTitle>
                <CardDescription>Current proficiency vs target benchmark</CardDescription>
              </div>
              {latest && <Badge variant="violet">{latest.verificationLabel}</Badge>}
            </CardHeader>
            <SkillGapBarChart assessment={latest} existingSkills={skills} />
          </Card>

          {!latest ? (
            <EmptyState
              icon={<Target className="h-6 w-6" />}
              title="No AI Skill Gap Report Yet"
              description="Click 'Run AI Skill Gap Agent' to compare your current competencies against target industry requirements."
            />
          ) : (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>{latest.targetRole} — Gap Report</CardTitle>
                  <CardDescription>{latest.summary}</CardDescription>
                  {assessments.length > 1 && (
                    <div className="mt-2">
                      <Select
                        aria-label="Select historical assessment"
                        className="h-8 w-64 py-1 text-xs"
                        value={latest.id}
                        onChange={(e) => setSelectedAssessmentId(e.target.value)}
                      >
                        {assessments.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.targetRole} ({a.readinessEstimate}%) ·{' '}
                            {new Date(a.createdAt).toLocaleDateString()}
                          </option>
                        ))}
                      </Select>
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">
                    {latest.readinessEstimate}%
                  </div>
                  <Badge variant="violet">AI-Estimated Readiness</Badge>
                </div>
              </CardHeader>
              <Progress
                value={latest.readinessEstimate}
                label={`Readiness estimate ${latest.readinessEstimate}%`}
                className="mb-5"
              />

              <div className="mb-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recommended Learning Order
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {latest.recommendedLearningOrder.map((skill, idx) => (
                    <Badge key={skill} variant="blue">
                      {idx + 1}. {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {latest.missingSkills.map((gap) => (
                  <div
                    key={gap.skill}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-white">{gap.skill}</div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            gap.priority === 'critical'
                              ? 'rose'
                              : gap.priority === 'high'
                                ? 'amber'
                                : 'default'
                          }
                        >
                          {gap.priority}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {gap.currentLevel} → {gap.targetLevel} (~{gap.estimatedHours}h)
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">{gap.recommendation}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

import * as React from 'react';
import { FolderGit2, Plus, Sparkles } from 'lucide-react';
import type { DifficultyLevel, ProjectItem, ProjectStatus } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { isSafeHttpUrl } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Progress';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/StateViews';
import { SavedProjectCard } from '@/components/projects/SavedProjectCard';

type ProjectDraft = Omit<ProjectItem, 'id' | 'uid' | 'createdAt' | 'updatedAt'>;

export function ProjectLabPage() {
  const { profile } = useAuth();
  const { pushToast } = useToast();

  const [savedProjects, setSavedProjects] = React.useState<ProjectItem[]>([]);
  const [recommended, setRecommended] = React.useState<ProjectDraft[]>([]);
  const [targetRole, setTargetRole] = React.useState(
    profile?.targetCareerRole || 'Full Stack Developer',
  );
  const [difficulty, setDifficulty] = React.useState<DifficultyLevel>('Intermediate');
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [generating, setGenerating] = React.useState(false);
  const [repoInputs, setRepoInputs] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (profile?.targetCareerRole) setTargetRole(profile.targetCareerRole);
  }, [profile]);

  const loadProjects = React.useCallback(() => {
    setLoading(true);
    setLoadError('');
    api
      .getProjects()
      .then((res) => {
        setSavedProjects(res.projects);
        const urls: Record<string, string> = {};
        for (const p of res.projects) {
          if (p.githubUrl) urls[p.id] = p.githubUrl;
        }
        setRepoInputs(urls);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load projects');
      })
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.recommendProjects({
        targetRole: targetRole.trim() || 'Software Developer',
        difficulty,
      });
      setRecommended(res.projects);
      pushToast({
        type: 'success',
        title: `Generated ${res.projects.length} ${difficulty} projects`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Project recommendation failed',
        description: err instanceof Error ? err.message : 'Check Gemini API configuration.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDraft = async (draft: ProjectDraft) => {
    try {
      const res = await api.saveProject(draft);
      setSavedProjects((prev) => [res.project, ...prev]);
      setRecommended((prev) => prev.filter((d) => d.title !== draft.title));
      pushToast({ type: 'success', title: `Saved "${draft.title}" to Project Lab` });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not save project',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleUpdateStatus = async (project: ProjectItem, status: ProjectStatus) => {
    try {
      const res = await api.updateProject(project.id, { status });
      setSavedProjects((prev) => prev.map((p) => (p.id === project.id ? res.project : p)));
      pushToast({ type: 'success', title: `Project marked ${status.replace('_', ' ')}` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', description: String(err) });
    }
  };

  const handleSaveRepo = async (project: ProjectItem) => {
    const rawUrl = (repoInputs[project.id] || '').trim();
    if (rawUrl && !isSafeHttpUrl(rawUrl)) {
      pushToast({
        type: 'error',
        title: 'Invalid repository URL',
        description: 'Enter a valid http:// or https:// URL (e.g., https://github.com/user/repo).',
      });
      return;
    }
    try {
      const res = await api.updateProject(project.id, { githubUrl: rawUrl });
      setSavedProjects((prev) => prev.map((p) => (p.id === project.id ? res.project : p)));
      pushToast({
        type: 'success',
        title: rawUrl ? 'Repository URL saved' : 'Repository URL cleared',
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to save link', description: String(err) });
    }
  };

  const handleToggleStage = async (project: ProjectItem, stageId: string) => {
    const updatedStages = project.implementationStages.map((s) =>
      s.id === stageId ? { ...s, completed: !s.completed } : s,
    );
    try {
      const res = await api.updateProject(project.id, {
        implementationStages: updatedStages,
      });
      setSavedProjects((prev) => prev.map((p) => (p.id === project.id ? res.project : p)));
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to update milestone', description: String(err) });
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await api.deleteProject(projectId);
      setSavedProjects((prev) => prev.filter((p) => p.id !== projectId));
      pushToast({ type: 'info', title: 'Project removed from workspace' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: String(err) });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Project Lab"
        subtitle="Generate architecture-backed portfolio projects, track milestones, and link GitHub repositories."
      />

      <Card>
        <form onSubmit={handleRecommend} className="flex flex-col gap-3 md:flex-row">
          <Input
            aria-label="Target role for project recommendations"
            placeholder="Target Role (e.g., AI/ML Engineer, Product Manager, Data Analyst)"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="flex-1"
          />
          <Select
            aria-label="Project difficulty level"
            className="md:w-44"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </Select>
          <Button type="submit" loading={generating}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Recommend Projects
          </Button>
        </form>
      </Card>

      {recommended.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            AI-Recommended Projects ({difficulty})
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {recommended.map((proj) => (
              <Card key={proj.title} className="flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="violet">{proj.difficulty}</Badge>
                      <h3 className="mt-2 text-lg font-bold text-white">{proj.title}</h3>
                    </div>
                    <Button size="sm" onClick={() => handleSaveDraft(proj)}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Save Project
                    </Button>
                  </div>
                  <p className="text-xs text-slate-300">
                    <strong className="text-white">Problem:</strong> {proj.problemStatement}
                  </p>
                  <p className="text-xs text-slate-400">{proj.description}</p>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
                    <strong className="text-blue-300">Architecture:</strong>{' '}
                    {proj.architectureOverview}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {proj.techStack.map((tech) => (
                      <Badge key={tech} variant="blue">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Your Project Workspace</h2>
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={loadProjects} />
        ) : savedProjects.length === 0 ? (
          <EmptyState
            icon={<FolderGit2 className="h-6 w-6" />}
            title="No Saved Projects Yet"
            description="Run the Project Recommendation Agent above and save a project to start tracking milestones and your GitHub repo."
          />
        ) : (
          <div className="space-y-4">
            {savedProjects.map((project) => (
              <SavedProjectCard
                key={project.id}
                project={project}
                repoValue={repoInputs[project.id] || ''}
                onRepoChange={(id, url) =>
                  setRepoInputs((prev) => ({ ...prev, [id]: url }))
                }
                onSaveRepo={handleSaveRepo}
                onUpdateStatus={handleUpdateStatus}
                onToggleStage={handleToggleStage}
                onDelete={handleDeleteProject}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

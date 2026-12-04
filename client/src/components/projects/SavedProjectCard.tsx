import { CheckCircle2, Circle, ExternalLink, Trash2 } from 'lucide-react';
import type { ProjectItem, ProjectStatus } from '@careerpilot/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Select } from '@/components/ui/Input';

interface SavedProjectCardProps {
  project: ProjectItem;
  repoValue: string;
  onRepoChange: (projectId: string, url: string) => void;
  onSaveRepo: (project: ProjectItem) => void;
  onUpdateStatus: (project: ProjectItem, status: ProjectStatus) => void;
  onToggleStage: (project: ProjectItem, stageId: string) => void;
  onDelete: (projectId: string) => void;
}

export function SavedProjectCard({
  project,
  repoValue,
  onRepoChange,
  onSaveRepo,
  onUpdateStatus,
  onToggleStage,
  onDelete,
}: SavedProjectCardProps) {
  const repoInputId = `project-repo-${project.id}`;

  return (
    <Card>
      <CardHeader>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="violet">{project.difficulty}</Badge>
            <Badge
              variant={
                project.status === 'completed'
                  ? 'emerald'
                  : project.status === 'in_progress'
                    ? 'blue'
                    : 'default'
              }
            >
              {project.status.replace('_', ' ')}
            </Badge>
          </div>
          <CardTitle className="mt-2 text-lg">{project.title}</CardTitle>
          <CardDescription className="mt-1">{project.problemStatement}</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label={`Status for ${project.title}`}
            className="w-40"
            value={project.status}
            onChange={(e) => onUpdateStatus(project, e.target.value as ProjectStatus)}
          >
            <option value="saved">Saved</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </Select>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete ${project.title}`}
            onClick={() => onDelete(project.id)}
          >
            <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-400" aria-hidden="true" />
          </Button>
        </div>
      </CardHeader>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
            <strong className="text-white">Architecture & Approach:</strong>{' '}
            {project.architectureOverview}
          </div>
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Implementation Milestones
            </div>
            <div className="space-y-2">
              {project.implementationStages.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  aria-pressed={stage.completed}
                  onClick={() => onToggleStage(project, stage.id)}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/40 p-2.5 text-left hover:border-violet-500/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                >
                  {stage.completed ? (
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                    />
                  ) : (
                    <Circle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-white">{stage.title}</div>
                    <div className="text-[11px] text-slate-400">{stage.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {project.expectedOutcome && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-slate-300">
              <strong className="text-emerald-300">Expected Outcome:</strong>{' '}
              {project.expectedOutcome}
            </div>
          )}
          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              GitHub Documentation Checklist
            </div>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
              {project.githubChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          {project.portfolioTips?.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Portfolio Presentation Ideas
              </div>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
                {project.portfolioTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-slate-800 pt-3">
            <Label htmlFor={repoInputId}>GitHub Repository Link</Label>
            <div className="flex gap-2">
              <Input
                id={repoInputId}
                placeholder="https://github.com/username/project"
                value={repoValue}
                onChange={(e) => onRepoChange(project.id, e.target.value)}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => onSaveRepo(project)}
              >
                Save
              </Button>
            </div>
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 rounded text-xs text-blue-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                Open Repository
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

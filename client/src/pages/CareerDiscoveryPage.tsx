import * as React from 'react';
import { Compass, Search, Sparkles } from 'lucide-react';
import type { CareerRecommendation } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Progress';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/StateViews';

export function CareerDiscoveryPage() {
  const { profile, refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [catalog, setCatalog] = React.useState<CareerRecommendation[]>([]);
  const [aiRecs, setAiRecs] = React.useState<CareerRecommendation[]>([]);
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState('All');
  const [focusQuery, setFocusQuery] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [generating, setGenerating] = React.useState(false);
  const [selectedCareer, setSelectedCareer] = React.useState<CareerRecommendation | null>(null);

  const loadCareers = React.useCallback(() => {
    setLoading(true);
    setLoadError('');
    Promise.all([api.getCareerCatalog(), api.getSavedCareers()])
      .then(([catRes, savedRes]) => {
        setCatalog(catRes.careers);
        setAiRecs(savedRes.careers);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load career tracks');
      })
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadCareers();
  }, [loadCareers]);

  const handleRunAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.discoverCareers({
        focusQuery: focusQuery.trim() || undefined,
        categoryFilter: category,
      });
      setAiRecs(res.recommendations);
      pushToast({
        type: 'success',
        title: 'Career Discovery Agent completed',
        description: `Generated ${res.recommendations.length} personalized recommendations.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI Career Discovery failed',
        description:
          err instanceof Error
            ? err.message
            : 'AI Career Discovery is temporarily unavailable. Please try again shortly.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSetTargetRole = async (roleTitle: string) => {
    if (!profile) {
      pushToast({
        type: 'info',
        title: 'Complete onboarding first',
        description: 'Save your profile before setting a target career role.',
      });
      return;
    }
    try {
      await api.upsertProfile({
        ...profile,
        targetCareerRole: roleTitle,
        preferredJobRoles: Array.from(new Set([roleTitle, ...profile.preferredJobRoles])),
      });
      await refreshProfile();
      pushToast({ type: 'success', title: `Target role updated to ${roleTitle}` });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not update target role',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const filterCareer = (c: CareerRecommendation) => {
    const matchesCat = category === 'All' || c.category === category;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.requiredSkills.some((s) => s.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career Discovery"
        subtitle="Explore Technology, Business, Research, Design, Entrepreneurship, Education, and Emerging tracks."
      />

      {/* AI Discovery Prompt Bar */}
      <Card>
        <form onSubmit={handleRunAgent} className="flex flex-col gap-3 md:flex-row">
          <Input
            aria-label="Career discovery focus query"
            placeholder="Ask Career Discovery Agent (e.g., 'Roles combining Economics, Python, and strategy')"
            value={focusQuery}
            onChange={(e) => setFocusQuery(e.target.value)}
            className="flex-1"
          />
          <Select
            aria-label="Filter career category"
            className="md:w-44"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Technology">Technology</option>
            <option value="Business">Business</option>
            <option value="Other Fields">Other Fields</option>
          </Select>
          <Button type="submit" loading={generating}>
            <Sparkles className="h-4 w-4" />
            Recommend Paths
          </Button>
        </form>
      </Card>

      {/* AI Personalized Recommendations */}
      {aiRecs.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-white">
              AI-Recommended Pathways for You
            </h2>
            <Badge variant="violet">AI Estimate & Reasoning</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {aiRecs.filter(filterCareer).map((rec) => (
              <Card key={rec.id} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge
                        variant={
                          rec.category === 'Technology'
                            ? 'violet'
                            : rec.category === 'Business'
                              ? 'blue'
                              : 'emerald'
                        }
                      >
                        {rec.category}
                      </Badge>
                      <h3 className="mt-2 text-lg font-bold text-white">{rec.title}</h3>
                    </div>
                    <Badge variant="blue">
                      {Math.round(rec.fitScore > 0 && rec.fitScore <= 1 ? rec.fitScore * 100 : rec.fitScore)}% fit
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{rec.description}</p>
                  <div className="mt-3 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 text-xs text-slate-300">
                    <strong className="text-violet-300">AI Reasoning:</strong> {rec.reasoning}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  <Button variant="ghost" size="sm" onClick={() => setSelectedCareer(rec)}>
                    Full Details
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSetTargetRole(rec.title)}
                  >
                    Set as Target Role
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Searchable Curated Directory */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold text-white">Curated Career Directory</h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <Input
              aria-label="Search curated career directory"
              placeholder="Search roles or skills..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={loadCareers} />
        ) : catalog.filter(filterCareer).length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="No matching career tracks"
            description="Try clearing your search query or switching back to All Categories."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {catalog.filter(filterCareer).map((career) => (
            <Card key={career.id} hover className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      career.category === 'Technology'
                        ? 'violet'
                        : career.category === 'Business'
                          ? 'blue'
                          : 'emerald'
                    }
                  >
                    {career.category}
                  </Badge>
                  <Compass className="h-4 w-4 text-slate-500" />
                </div>
                <h3 className="mt-2.5 text-base font-bold text-white">{career.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {career.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {career.requiredSkills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[11px] text-slate-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                <Button variant="ghost" size="sm" onClick={() => setSelectedCareer(career)}>
                  Inspect Role
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleSetTargetRole(career.title)}
                >
                  Select Target
                </Button>
              </div>
            </Card>
          ))}
        </div>
        )}
      </div>

      {/* Career Detail Modal */}
      <Modal
        open={Boolean(selectedCareer)}
        onOpenChange={(open) => !open && setSelectedCareer(null)}
        title={selectedCareer?.title || ''}
        description={selectedCareer?.category}
      >
        {selectedCareer && (
          <div className="space-y-4 text-sm text-slate-300">
            <p>{selectedCareer.description}</p>
            {selectedCareer.isAiEstimate && (
              <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-xs">
                <strong className="text-violet-300">Why AI recommended this:</strong>{' '}
                {selectedCareer.reasoning}
              </div>
            )}
            <div>
              <h4 className="mb-1.5 font-semibold text-white">Required Skills</h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedCareer.requiredSkills.map((s) => (
                  <Badge key={s} variant="blue">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <h4 className="mb-1 font-semibold text-white">Recommended Qualifications</h4>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
                {selectedCareer.recommendedQualifications.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-1 font-semibold text-white">Learning Requirements</h4>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
                {selectedCareer.learningRequirements.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h4 className="mb-1 font-semibold text-white">Suggested Projects</h4>
                <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
                  {selectedCareer.suggestedProjects.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-1 font-semibold text-white">Alternative Pathways</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCareer.alternativePathways.map((alt) => (
                    <Badge key={alt}>{alt}</Badge>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button
                onClick={() => {
                  handleSetTargetRole(selectedCareer.title);
                  setSelectedCareer(null);
                }}
              >
                Set as My Target Career
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

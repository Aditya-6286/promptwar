import * as React from 'react';
import {
  Bell,
  BookmarkCheck,
  Briefcase,
  ExternalLink,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ApplicationStatus,
  OpportunityApplication,
  OpportunityCategory,
  OpportunityRecord,
} from '@careerpilot/shared';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Progress';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/StateViews';

const OPPORTUNITY_CATEGORIES: Array<'All' | OpportunityCategory> = [
  'All',
  'Internships',
  'Hackathons',
  'Buildathons',
  'Coding Competitions',
  'Scholarships',
  'Fellowships',
  'Workshops',
  'Conferences',
  'Industry Programmes',
];

export function OpportunityCenterPage() {
  const { pushToast } = useToast();

  const [opportunities, setOpportunities] = React.useState<OpportunityRecord[]>([]);
  const [applications, setApplications] = React.useState<OpportunityApplication[]>([]);
  const [categoryFilter, setCategoryFilter] = React.useState('All');
  const [careerFilter, setCareerFilter] = React.useState('All');
  const [locationFilter, setLocationFilter] = React.useState('All');
  const [workModeFilter, setWorkModeFilter] = React.useState('All');
  const [skillFilter, setSkillFilter] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [matching, setMatching] = React.useState(false);
  const [reminderMap, setReminderMap] = React.useState<Record<string, string>>({});

  const loadOpportunities = React.useCallback(() => {
    setLoading(true);
    setLoadError('');
    api
      .getOpportunities()
      .then((res) => {
        setOpportunities(res.opportunities);
        setApplications(res.applications);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load opportunities');
      })
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  const handleAiMatch = async () => {
    setMatching(true);
    const parsedSkills = skillFilter
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await api.matchOpportunities({
        category: categoryFilter,
        careerCategory: careerFilter,
        location: locationFilter === 'All' ? undefined : locationFilter,
        workMode: workModeFilter === 'All' ? undefined : workModeFilter,
        skills: parsedSkills.length > 0 ? parsedSkills : undefined,
      });
      setOpportunities(res.opportunities);
      pushToast({
        type: 'success',
        title: 'Opportunities ranked for your profile',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI matching failed',
        description: err instanceof Error ? err.message : 'Check Gemini API configuration.',
      });
    } finally {
      setMatching(false);
    }
  };

  const handleSaveApplication = async (opp: OpportunityRecord) => {
    try {
      const res = await api.saveApplication({
        opportunityId: opp.id,
        opportunityTitle: opp.title,
        organisation: opp.organisation,
        deadline: opp.deadline,
        applicationLink: opp.applicationLink,
        status: 'saved',
        reminderDate: reminderMap[opp.id] || undefined,
      });
      setApplications((prev) => {
        const filtered = prev.filter((a) => a.id !== res.application.id);
        return [res.application, ...filtered];
      });
      pushToast({
        type: 'success',
        title: `Saved "${opp.title}" to tracker`,
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not save', description: String(err) });
    }
  };

  const handleUpdateApplication = async (
    appId: string,
    updates: { status?: ApplicationStatus; reminderDate?: string },
  ) => {
    try {
      const res = await api.updateApplication(appId, updates);
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? res.application : a)),
      );
      pushToast({ type: 'success', title: 'Application tracker updated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', description: String(err) });
    }
  };

  const handleDeleteApplication = async (appId: string) => {
    try {
      await api.deleteApplication(appId);
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      pushToast({ type: 'info', title: 'Application removed from tracker' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: String(err) });
    }
  };

  const parsedSkillTokens = skillFilter
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const filtered = opportunities.filter((o) => {
    if (categoryFilter !== 'All' && o.category !== categoryFilter) return false;
    if (careerFilter !== 'All' && o.careerCategory !== careerFilter) return false;
    if (workModeFilter !== 'All' && o.workMode !== workModeFilter) return false;
    if (
      locationFilter !== 'All' &&
      !o.location.toLowerCase().includes(locationFilter.toLowerCase())
    ) {
      return false;
    }
    if (parsedSkillTokens.length > 0) {
      const haystack = `${o.title} ${o.description} ${o.requiredSkills.join(' ')}`.toLowerCase();
      if (!parsedSkillTokens.some((sk) => haystack.includes(sk))) return false;
    }
    const q = search.trim().toLowerCase();
    if (
      q &&
      !o.title.toLowerCase().includes(q) &&
      !o.organisation.toLowerCase().includes(q) &&
      !o.requiredSkills.some((s) => s.toLowerCase().includes(q)) &&
      !o.location.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const clearFilters = () => {
    setSearch('');
    setSkillFilter('');
    setCategoryFilter('All');
    setCareerFilter('All');
    setLocationFilter('All');
    setWorkModeFilter('All');
  };

  const savedIds = new Set(applications.map((a) => a.opportunityId));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Opportunity Center"
        subtitle="Verified official portals & clearly labeled sample references. We never fabricate active opportunities."
        actions={
          <Button onClick={handleAiMatch} loading={matching}>
            <Sparkles className="h-4 w-4" />
            AI Match My Profile
          </Button>
        }
      />

      {/* Filters */}
      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <Input
              aria-label="Search opportunities"
              placeholder="Search title, org..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Input
            aria-label="Filter by skills"
            placeholder="Filter skills (e.g., Python, SQL)"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
          />
          <Select
            aria-label="Filter by opportunity type"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {OPPORTUNITY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Opportunity Types' : c}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by career category"
            value={careerFilter}
            onChange={(e) => setCareerFilter(e.target.value)}
          >
            <option value="All">All Career Categories</option>
            <option value="Technology">Technology</option>
            <option value="Business">Business</option>
            <option value="Other Fields">Other Fields</option>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Select
              aria-label="Filter by location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            >
              <option value="All">All Locations</option>
              <option value="Remote">Remote</option>
              <option value="Global">Global</option>
              <option value="Hybrid">Hybrid</option>
            </Select>
            <Select
              aria-label="Filter by work mode"
              value={workModeFilter}
              onChange={(e) => setWorkModeFilter(e.target.value)}
            >
              <option value="All">All Modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Campus / On-site">On-site</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Opportunity List */}
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={loadOpportunities} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No opportunities match these filters"
          description="Try clearing your search or widening category, skill, location, and work mode filters."
          action={
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((opp) => (
          <Card key={opp.id} hover className="flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="violet">{opp.category}</Badge>
                    <Badge>{opp.workMode}</Badge>
                    <Badge
                      variant={
                        opp.verificationStatus === 'verified_official'
                          ? 'emerald'
                          : 'amber'
                      }
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {opp.verificationStatus === 'verified_official'
                        ? 'Verified Official Portal'
                        : 'Sample Reference'}
                    </Badge>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-white">{opp.title}</h3>
                  <div className="text-xs text-slate-400">
                    {opp.organisation} · {opp.location}
                  </div>
                </div>
                {typeof opp.matchScore === 'number' && (
                  <Badge variant="blue">{opp.matchScore}% match</Badge>
                )}
              </div>

              <p className="text-xs leading-relaxed text-slate-300">{opp.description}</p>
              {opp.matchReason && (
                <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-2 text-xs text-blue-200">
                  {opp.matchReason}
                </div>
              )}

              <div className="text-xs text-slate-400">
                <strong className="text-slate-200">Eligibility:</strong> {opp.eligibility}
              </div>
              <div className="text-xs text-slate-400">
                <strong className="text-slate-200">Timeline / Deadline:</strong>{' '}
                {opp.deadline}
              </div>
              <div className="text-[11px] text-slate-500">
                Source: {opp.source} · Last verified {opp.lastVerifiedDate}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {opp.requiredSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[11px] text-slate-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  aria-label={`Reminder date for ${opp.title}`}
                  value={reminderMap[opp.id] || ''}
                  onChange={(e) =>
                    setReminderMap((prev) => ({ ...prev, [opp.id]: e.target.value }))
                  }
                  className="h-8 w-36 px-2 text-xs"
                />
                <Button
                  size="sm"
                  variant={savedIds.has(opp.id) ? 'secondary' : 'outline'}
                  onClick={() => handleSaveApplication(opp)}
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  {savedIds.has(opp.id) ? 'Tracked' : 'Track'}
                </Button>
              </div>
              <a
                href={opp.applicationLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
              >
                Apply on Official Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </Card>
        ))}
      </div>
      )}

      {/* Application Tracker */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-violet-400" />
              Application & Deadline Tracker
            </CardTitle>
            <CardDescription>
              Update statuses and schedule reminder dates saved in Firestore
            </CardDescription>
          </div>
        </CardHeader>

        {applications.length === 0 ? (
          <p className="text-sm text-slate-400">
            No opportunities tracked yet. Click &ldquo;Track&rdquo; on any listing above.
          </p>
        ) : (
          <div className="space-y-2.5">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="font-semibold text-white">{app.opportunityTitle}</div>
                  <div className="text-xs text-slate-400">
                    {app.organisation} · {app.deadline}
                  </div>
                  {app.reminderDate && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-300">
                      <Bell className="h-3 w-3" />
                      Reminder: {app.reminderDate}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    className="h-9 w-36 py-1 text-xs"
                    value={app.status}
                    onChange={(e) =>
                      handleUpdateApplication(app.id, {
                        status: e.target.value as ApplicationStatus,
                      })
                    }
                  >
                    <option value="saved">Saved</option>
                    <option value="preparing">Preparing</option>
                    <option value="applied">Applied</option>
                    <option value="interviewing">Interviewing</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                  </Select>
                  <a
                    href={app.applicationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-white"
                    aria-label="Open application link"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteApplication(app.id)}
                    className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-400 cursor-pointer"
                    aria-label={`Remove ${app.opportunityTitle}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

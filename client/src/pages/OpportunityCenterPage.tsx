import * as React from 'react';
import { Briefcase, Search, Sparkles } from 'lucide-react';
import type {
  ApplicationStatus,
  OpportunityApplication,
  OpportunityCategory,
  OpportunityRecord,
} from '@careerpilot/shared';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { parseCommaSeparatedList } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Progress';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/StateViews';
import {
  ApplicationTrackerCard,
  OpportunityCard,
} from '@/components/opportunities/OpportunityTracker';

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
    const parsedSkills = parseCommaSeparatedList(skillFilter);
    try {
      const res = await api.matchOpportunities({
        category: categoryFilter,
        careerCategory: careerFilter,
        location: locationFilter === 'All' ? undefined : locationFilter,
        workMode: workModeFilter === 'All' ? undefined : workModeFilter,
        skills: parsedSkills.length > 0 ? parsedSkills : undefined,
      });
      setOpportunities(res.opportunities);
      pushToast({ type: 'success', title: 'Opportunities ranked for your profile' });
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
      setApplications((prev) => [
        res.application,
        ...prev.filter((a) => a.id !== res.application.id),
      ]);
      pushToast({ type: 'success', title: `Saved "${opp.title}" to tracker` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not save', description: String(err) });
    }
  };

  const handleUpdateApplication = async (appId: string, status: ApplicationStatus) => {
    try {
      const res = await api.updateApplication(appId, { status });
      setApplications((prev) => prev.map((a) => (a.id === appId ? res.application : a)));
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

  const parsedSkillTokens = parseCommaSeparatedList(skillFilter).map((s) => s.toLowerCase());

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
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            AI Match My Profile
          </Button>
        }
      />

      <Card>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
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
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              isTracked={savedIds.has(opp.id)}
              reminderDate={reminderMap[opp.id] || ''}
              onReminderChange={(id, date) =>
                setReminderMap((prev) => ({ ...prev, [id]: date }))
              }
              onTrack={handleSaveApplication}
            />
          ))}
        </div>
      )}

      <ApplicationTrackerCard
        applications={applications}
        onUpdateStatus={handleUpdateApplication}
        onDelete={handleDeleteApplication}
      />
    </div>
  );
}

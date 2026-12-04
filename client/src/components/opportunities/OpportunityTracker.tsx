import { Bell, BookmarkCheck, ExternalLink, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  ApplicationStatus,
  OpportunityApplication,
  OpportunityRecord,
} from '@careerpilot/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';

interface OpportunityCardProps {
  opportunity: OpportunityRecord;
  isTracked: boolean;
  reminderDate: string;
  onReminderChange: (id: string, date: string) => void;
  onTrack: (opp: OpportunityRecord) => void;
}

export function OpportunityCard({
  opportunity,
  isTracked,
  reminderDate,
  onReminderChange,
  onTrack,
}: OpportunityCardProps) {
  return (
    <Card hover className="flex flex-col justify-between">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{opportunity.category}</Badge>
              <Badge>{opportunity.workMode}</Badge>
              <Badge
                variant={
                  opportunity.verificationStatus === 'verified_official' ? 'emerald' : 'amber'
                }
              >
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {opportunity.verificationStatus === 'verified_official'
                  ? 'Verified Official Portal'
                  : 'Sample Reference'}
              </Badge>
            </div>
            <h2 className="mt-2 text-base font-bold text-white">{opportunity.title}</h2>
            <div className="text-xs text-slate-400">
              {opportunity.organisation} · {opportunity.location}
            </div>
          </div>
          {typeof opportunity.matchScore === 'number' && (
            <Badge variant="blue">{opportunity.matchScore}% match</Badge>
          )}
        </div>

        <p className="text-xs leading-relaxed text-slate-300">{opportunity.description}</p>
        {opportunity.matchReason && (
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-2 text-xs text-blue-200">
            {opportunity.matchReason}
          </div>
        )}

        <div className="text-xs text-slate-400">
          <strong className="text-slate-200">Eligibility:</strong> {opportunity.eligibility}
        </div>
        <div className="text-xs text-slate-400">
          <strong className="text-slate-200">Timeline / Deadline:</strong> {opportunity.deadline}
        </div>
        <div className="text-[11px] text-slate-400">
          Source: {opportunity.source} · Last verified {opportunity.lastVerifiedDate}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {opportunity.requiredSkills.map((s) => (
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
            aria-label={`Reminder date for ${opportunity.title}`}
            value={reminderDate}
            onChange={(e) => onReminderChange(opportunity.id, e.target.value)}
            className="h-8 w-36 px-2 text-xs"
          />
          <Button
            size="sm"
            variant={isTracked ? 'secondary' : 'outline'}
            onClick={() => onTrack(opportunity)}
          >
            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {isTracked ? 'Tracked' : 'Track'}
          </Button>
        </div>
        <a
          href={opportunity.applicationLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded text-xs font-medium text-violet-300 hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          Apply on Official Portal
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </Card>
  );
}

interface ApplicationTrackerCardProps {
  applications: OpportunityApplication[];
  onUpdateStatus: (appId: string, status: ApplicationStatus) => void;
  onDelete: (appId: string) => void;
}

export function ApplicationTrackerCard({
  applications,
  onUpdateStatus,
  onDelete,
}: ApplicationTrackerCardProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Application & Deadline Tracker</CardTitle>
          <CardDescription>
            Update statuses and manage reminder dates in your workspace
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
                    <Bell className="h-3 w-3" aria-hidden="true" />
                    Reminder: {app.reminderDate}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Select
                  aria-label={`Application status for ${app.opportunityTitle}`}
                  className="h-9 w-36 py-1 text-xs"
                  value={app.status}
                  onChange={(e) => onUpdateStatus(app.id, e.target.value as ApplicationStatus)}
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
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  aria-label={`Open application portal for ${app.opportunityTitle}`}
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => onDelete(app.id)}
                  className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                  aria-label={`Remove ${app.opportunityTitle}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

import * as React from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/StateViews';

export function SettingsPage() {
  const { user, account, firebaseConfigured, resetPassword, refreshProfile, resetGuestWorkspace } = useAuth();
  const { pushToast } = useToast();
  const [healthError, setHealthError] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);

  const [emailDeadlineReminders, setEmailDeadlineReminders] = React.useState(
    account?.preferences.emailDeadlineReminders ?? true,
  );
  const [weeklySummaryEnabled, setWeeklySummaryEnabled] = React.useState(
    account?.preferences.weeklySummaryEnabled ?? true,
  );
  const [aiPersonalizationEnabled, setAiPersonalizationEnabled] = React.useState(
    account?.preferences.aiPersonalizationEnabled ?? true,
  );
  const [compactDashboard, setCompactDashboard] = React.useState(
    account?.preferences.compactDashboard ?? false,
  );
  const [saving, setSaving] = React.useState(false);
  const [health, setHealth] = React.useState<{
    status: string;
    environment: string;
    checks: { gemini: string; firebase: string };
  } | null>(null);

  React.useEffect(() => {
    api
      .getHealth()
      .then((res) => {
        setHealthError(false);
        setHealth(res);
      })
      .catch(() => {
        setHealthError(true);
      });
  }, []);

  React.useEffect(() => {
    if (!account) return;
    setEmailDeadlineReminders(account.preferences.emailDeadlineReminders);
    setWeeklySummaryEnabled(account.preferences.weeklySummaryEnabled);
    setAiPersonalizationEnabled(account.preferences.aiPersonalizationEnabled);
    setCompactDashboard(account.preferences.compactDashboard);
  }, [account]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updatePreferences({
        emailDeadlineReminders,
        weeklySummaryEnabled,
        aiPersonalizationEnabled,
        compactDashboard,
      });
      await refreshProfile();
      pushToast({ type: 'success', title: 'Preferences saved' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not save preferences',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    try {
      await resetPassword(user.email);
      pushToast({
        type: 'success',
        title: 'Password reset link sent',
        description: `Check ${user.email}`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not send reset email',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetGuestWorkspace();
      pushToast({ type: 'success', title: 'Guest demo workspace reset' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not reset demo',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage account security, notifications, and AI personalization controls."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Notification & AI Preferences</CardTitle>
              <CardDescription>Persisted to your account record</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-4 text-sm">
            {[
              {
                label: 'Opportunity Deadline Reminders',
                desc: 'Create in-app alerts when reminder dates are set in Opportunity Center.',
                checked: emailDeadlineReminders,
                set: setEmailDeadlineReminders,
              },
              {
                label: 'Weekly Career Coach Summary',
                desc: 'Enable weekly study and milestone summaries in your AI memory.',
                checked: weeklySummaryEnabled,
                set: setWeeklySummaryEnabled,
              },
              {
                label: 'Personalized Multi-Agent Context',
                desc: 'Allow orchestrator to share compact profile context across the 6 agents.',
                checked: aiPersonalizationEnabled,
                set: setAiPersonalizationEnabled,
              },
              {
                label: 'Compact Dashboard Cards',
                desc: 'Use denser spacing on dashboard widgets.',
                checked: compactDashboard,
                set: setCompactDashboard,
              },
            ].map((item) => (
              <label
                key={item.label}
                className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5"
              >
                <div>
                  <div className="font-medium text-white">{item.label}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.set(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-violet-500"
                />
              </label>
            ))}

            <Button onClick={handleSave} loading={saving}>
              <Save className="h-4 w-4" />
              Save Preferences
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Account & Security</CardTitle>
              <CardDescription>
                {user?.isGuest
                  ? 'Isolated ephemeral Guest Demo workspace (private user records stay locked)'
                  : 'Firebase Authentication & Firestore data isolation'}
              </CardDescription>
            </div>
            <Badge variant={user?.isGuest ? 'violet' : firebaseConfigured ? 'emerald' : 'amber'}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {user?.isGuest
                ? 'Guest Demo Mode'
                : firebaseConfigured
                  ? 'Firebase Auth Active'
                  : 'Local Dev Mode'}
            </Badge>
          </CardHeader>

          <div className="space-y-4 text-sm text-slate-300">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <div className="text-xs text-slate-400">
                {user?.isGuest ? 'Active Session Type' : 'Signed-in Email'}
              </div>
              <div className="mt-1 font-medium text-white">
                {user?.isGuest ? 'Anonymous Guest Judge Session (Isolated)' : user?.email || '—'}
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">
                UID: {user?.uid}
              </div>
            </div>

            {user?.isGuest ? (
              <div className="flex flex-wrap gap-2.5">
                <Button variant="outline" loading={resetting} onClick={handleResetDemo}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset Guest Demo Workspace
                </Button>
                <Link to="/signup">
                  <Button variant="secondary">Create Permanent Account</Button>
                </Link>
              </div>
            ) : (
              <Button
                variant="outline"
                onClick={handlePasswordReset}
                disabled={!firebaseConfigured}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Send Password Reset Email
              </Button>
            )}

            <div className="border-t border-slate-800 pt-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Backend Connectivity Status
              </div>
              {health ? (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-slate-400">Gemini API</div>
                    <div className="mt-0.5 font-medium text-white">
                      {health.checks.gemini}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-slate-400">Firebase Admin</div>
                    <div className="mt-0.5 font-medium text-white">
                      {health.checks.firebase}
                    </div>
                  </div>
                </div>
              ) : healthError ? (
                <div role="alert" className="text-xs text-rose-300">
                  Unable to reach backend health endpoint right now.
                </div>
              ) : (
                <div className="text-xs text-slate-400">Checking API status…</div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

import * as React from 'react';
import { Bot, CalendarCheck, MessageSquarePlus, Send, X } from 'lucide-react';
import type { ChatSession } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/StateViews';
import { CoachMessageBubble } from '@/components/coach/CoachMessageBubble';
import { CoachSessionSidebar } from '@/components/coach/CoachSessionSidebar';

export function CareerCoachPage() {
  const { refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [sessions, setSessions] = React.useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = React.useState<ChatSession | null>(null);
  const [message, setMessage] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [summarizing, setSummarizing] = React.useState(false);
  const [weeklySummary, setWeeklySummary] = React.useState('');
  const [coachError, setCoachError] = React.useState('');
  const [sessionsError, setSessionsError] = React.useState('');

  React.useEffect(() => {
    api
      .getCoachSessions()
      .then((res) => {
        setSessionsError('');
        setSessions(res.sessions);
        if (res.sessions.length > 0) setActiveSession(res.sessions[0]);
      })
      .catch((err) => {
        setSessionsError(err instanceof Error ? err.message : 'Unable to load chat history.');
      });
  }, []);

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? message).trim();
    if (!text || sending) return;
    setCoachError('');
    setSending(true);
    if (!promptText) setMessage('');

    try {
      const res = await api.sendCoachMessage({
        sessionId: activeSession?.id,
        message: text,
      });
      setActiveSession(res.session);
      setSessions((prev) => [res.session, ...prev.filter((s) => s.id !== res.session.id)]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'AI Career Coach is temporarily unavailable. Please try again shortly.';
      setCoachError(msg);
      pushToast({
        type: 'error',
        title: 'AI Career Coach unavailable',
        description: msg,
      });
    } finally {
      setSending(false);
    }
  };

  const handleWeeklySummary = async () => {
    setSummarizing(true);
    try {
      const res = await api.generateWeeklySummary();
      setWeeklySummary(res.summary);
      pushToast({ type: 'success', title: 'Weekly summary generated and saved' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Weekly summary failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSummarizing(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await api.deleteCoachSession(sessionId);
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== sessionId);
        if (activeSession?.id === sessionId) {
          setActiveSession(next[0] ?? null);
        }
        return next;
      });
      pushToast({ type: 'info', title: 'Conversation deleted' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: String(err) });
    }
  };

  const handleConfirmAction = async (
    messageId: string,
    decision: 'confirmed' | 'dismissed',
  ) => {
    if (!activeSession) return;
    try {
      const res = await api.confirmCoachAction({
        sessionId: activeSession.id,
        messageId,
        decision,
      });
      setActiveSession(res.session);
      setSessions((prev) =>
        prev.map((s) => (s.id === res.session.id ? res.session : s)),
      );
      if (decision === 'confirmed') {
        await refreshProfile();
        pushToast({ type: 'success', title: 'Profile updated with your confirmation' });
      } else {
        pushToast({ type: 'info', title: 'Suggested change dismissed' });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not apply action',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Career Coach"
        subtitle="Context-aware guidance backed by your saved profile, roadmap progress, and specialized agents."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              loading={summarizing}
              onClick={handleWeeklySummary}
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              Weekly Summary
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveSession(null)}
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              New Session
            </Button>
          </>
        }
      />

      {weeklySummary && (
        <Card className="border-violet-500/35 bg-violet-950/30">
          <div className="mb-1 flex items-center justify-between">
            <Badge variant="violet">Weekly Career Summary</Badge>
            <button
              type="button"
              onClick={() => setWeeklySummary('')}
              className="rounded text-xs text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
              aria-label="Close weekly summary"
            >
              Dismiss
            </button>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-200">{weeklySummary}</p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <CoachSessionSidebar
          sessions={sessions}
          activeSessionId={activeSession?.id}
          sending={sending}
          loadError={sessionsError}
          onSelectSession={setActiveSession}
          onDeleteSession={handleDeleteSession}
          onSelectPrompt={(q) => handleSend(q)}
        />

        <Card className="flex min-h-[540px] flex-col justify-between lg:col-span-8 xl:col-span-9">
          <div
            role="log"
            aria-label="Career coach conversation"
            aria-live="polite"
            className="flex-1 space-y-4 overflow-y-auto pr-1"
          >
            {!activeSession || activeSession.messages.length === 0 ? (
              <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center">
                <div
                  aria-hidden="true"
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-500/15 text-violet-300"
                >
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="text-base font-semibold text-white">
                  Ask your Personal Career Coach
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-400">
                  I read your saved profile, skill gap assessment, 30-day roadmap, and
                  projects—and ask for confirmation before modifying any records.
                </p>
              </div>
            ) : (
              activeSession.messages.map((msg) => (
                <CoachMessageBubble
                  key={msg.id}
                  message={msg}
                  onConfirmAction={handleConfirmAction}
                />
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="mt-4 space-y-2 border-t border-slate-800 pt-4"
          >
            {coachError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
              >
                <span>{coachError}</span>
                <button
                  type="button"
                  onClick={() => setCoachError('')}
                  className="rounded p-0.5 text-rose-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                  aria-label="Dismiss coach error"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <Input
                aria-label="Ask your career coach a question"
                placeholder="Ask your career coach anything based on your profile..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={sending}
              />
              <Button type="submit" loading={sending}>
                <Send className="h-4 w-4" aria-hidden="true" />
                Send
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

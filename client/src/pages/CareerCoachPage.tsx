import * as React from 'react';
import {
  Bot,
  CalendarCheck,
  Check,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { ChatSession } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/StateViews';

const SUGGESTED_QUESTIONS = [
  'What should I learn today?',
  'Which skills am I missing?',
  'Which career is suitable for me?',
  'Am I ready for an internship?',
  'Recommend a project for my skill level.',
  'How can I prepare for interviews in my target role?',
  'How should I improve my resume right now?',
  'Create my weekly study plan.',
];

export function CareerCoachPage() {
  const { refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [sessions, setSessions] = React.useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = React.useState<ChatSession | null>(null);
  const [message, setMessage] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [summarizing, setSummarizing] = React.useState(false);
  const [weeklySummary, setWeeklySummary] = React.useState<string>('');
  const [coachError, setCoachError] = React.useState<string>('');

  React.useEffect(() => {
    api
      .getCoachSessions()
      .then((res) => {
        setSessions(res.sessions);
        if (res.sessions.length > 0) setActiveSession(res.sessions[0]);
      })
      .catch(() => {});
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
      setSessions((prev) => {
        const rest = prev.filter((s) => s.id !== res.session.id);
        return [res.session, ...rest];
      });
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
              <CalendarCheck className="h-4 w-4" />
              Weekly Summary
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveSession(null)}
            >
              <MessageSquarePlus className="h-4 w-4" />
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
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close weekly summary"
            >
              Dismiss
            </button>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-200">{weeklySummary}</p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Session History Sidebar */}
        <Card className="lg:col-span-4 xl:col-span-3">
          <h2 className="mb-3 text-sm font-semibold text-white">Conversation History</h2>
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-400">
              Start asking a question to save persistent coaching sessions.
            </p>
          ) : (
            <div className="space-y-1.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                    activeSession?.id === s.id
                      ? 'border-violet-500/40 bg-violet-500/15 text-white'
                      : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSession(s)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="truncate font-medium">{s.title}</div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      {s.messages.length} messages
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSession(s.id)}
                    aria-label={`Delete session ${s.title}`}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 border-t border-slate-800 pt-4">
            <div className="mb-2 text-xs font-semibold text-slate-300">
              Suggested Prompts
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  disabled={sending}
                  className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-left text-[11px] text-slate-300 hover:border-violet-500/40 hover:text-white cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Chat Area */}
        <Card className="flex min-h-[540px] flex-col justify-between lg:col-span-8 xl:col-span-9">
          <div className="flex-1 space-y-4 overflow-y-auto pr-1">
            {!activeSession || activeSession.messages.length === 0 ? (
              <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
                  <Bot className="h-6 w-6" />
                </div>
                <h3 className="text-base font-semibold text-white">
                  Ask your Personal Career Coach
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-400">
                  I read your saved profile, skill gap assessment, 30-day roadmap, and
                  projects—and ask for confirmation before modifying any records.
                </p>
              </div>
            ) : (
              activeSession.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600/25 text-violet-300">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-2xl space-y-2.5 rounded-2xl p-3.5 text-sm ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                        : 'border border-slate-800 bg-slate-900/75 text-slate-200'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                    {msg.agentsConsulted && msg.agentsConsulted.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.agentsConsulted.map((agent) => (
                          <Badge key={agent} variant="blue" className="text-[10px]">
                            {agent.replace('_', ' ')}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {msg.recommendedActions && msg.recommendedActions.length > 0 && (
                      <div className="rounded-xl border border-slate-800 bg-[#070b1a] p-2.5 text-xs">
                        <div className="mb-1 flex items-center gap-1 font-semibold text-violet-300">
                          <Sparkles className="h-3 w-3" />
                          Recommended Next Actions
                        </div>
                        <ul className="list-disc space-y-1 pl-4 text-slate-300">
                          {msg.recommendedActions.map((act) => (
                            <li key={act}>{act}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.proposedAction && (
                      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                          <ShieldAlert className="h-4 w-4" />
                          Confirmation Required: {msg.proposedAction.label}
                        </div>
                        <p className="mt-1 text-slate-300">
                          {msg.proposedAction.description}
                        </p>
                        {msg.proposedAction.status === 'pending_confirmation' ? (
                          <div className="mt-2.5 flex gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                handleConfirmAction(msg.id, 'confirmed')
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              Confirm Change
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleConfirmAction(msg.id, 'dismissed')
                              }
                            >
                              <X className="h-3.5 w-3.5" />
                              Dismiss
                            </Button>
                          </div>
                        ) : (
                          <Badge
                            variant={
                              msg.proposedAction.status === 'confirmed'
                                ? 'emerald'
                                : 'default'
                            }
                            className="mt-2"
                          >
                            {msg.proposedAction.status === 'confirmed'
                              ? 'Confirmed & Applied'
                              : 'Dismissed'}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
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
                  className="text-rose-300 hover:text-white cursor-pointer"
                  aria-label="Dismiss error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <Input
                placeholder="Ask your career coach anything based on your profile..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={sending}
              />
              <Button type="submit" loading={sending}>
                <Send className="h-4 w-4" />
                Send
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

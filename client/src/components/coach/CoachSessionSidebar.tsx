import { Trash2 } from 'lucide-react';
import type { ChatSession } from '@careerpilot/shared';
import { Card } from '@/components/ui/Card';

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

interface CoachSessionSidebarProps {
  sessions: ChatSession[];
  activeSessionId?: string;
  sending: boolean;
  loadError?: string;
  onSelectSession: (session: ChatSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onSelectPrompt: (prompt: string) => void;
}

export function CoachSessionSidebar({
  sessions,
  activeSessionId,
  sending,
  loadError,
  onSelectSession,
  onDeleteSession,
  onSelectPrompt,
}: CoachSessionSidebarProps) {
  return (
    <Card className="lg:col-span-4 xl:col-span-3">
      <h2 className="mb-3 text-sm font-semibold text-white">Conversation History</h2>
      {loadError ? (
        <p role="alert" className="text-xs text-rose-300">
          {loadError}
        </p>
      ) : sessions.length === 0 ? (
        <p className="text-xs text-slate-400">
          Start asking a question to save persistent coaching sessions.
        </p>
      ) : (
        <div className="space-y-1.5">
          {sessions.map((s) => (
            <div
              key={s.id}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                activeSessionId === s.id
                  ? 'border-violet-500/40 bg-violet-500/15 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:bg-slate-800/70'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectSession(s)}
                aria-current={activeSessionId === s.id ? 'true' : undefined}
                className="min-w-0 flex-1 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
              >
                <div className="truncate font-medium">{s.title}</div>
                <div className="mt-0.5 text-[10px] text-slate-400">
                  {s.messages.length} messages
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteSession(s.id)}
                aria-label={`Delete session ${s.title}`}
                className="rounded p-1 text-slate-400 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 border-t border-slate-800 pt-4">
        <div className="mb-2 text-xs font-semibold text-slate-300">Suggested Prompts</div>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSelectPrompt(q)}
              disabled={sending}
              className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-left text-[11px] text-slate-300 hover:border-violet-500/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-50 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}

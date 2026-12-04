import { Bot, Check, ShieldAlert, Sparkles, User, X } from 'lucide-react';
import type { ChatMessage } from '@careerpilot/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface CoachMessageBubbleProps {
  message: ChatMessage;
  onConfirmAction: (messageId: string, decision: 'confirmed' | 'dismissed') => void;
}

export function CoachMessageBubble({
  message,
  onConfirmAction,
}: CoachMessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600/25 text-violet-300"
        >
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-2xl space-y-2.5 rounded-2xl p-3.5 text-sm ${
          isUser
            ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
            : 'border border-slate-800 bg-slate-900/75 text-slate-200'
        }`}
      >
        <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>

        {message.agentsConsulted && message.agentsConsulted.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {message.agentsConsulted.map((agent) => (
              <Badge key={agent} variant="blue" className="text-[10px]">
                {agent.replace('_', ' ')}
              </Badge>
            ))}
          </div>
        )}

        {message.recommendedActions && message.recommendedActions.length > 0 && (
          <div className="rounded-xl border border-slate-800 bg-[#070b1a] p-2.5 text-xs">
            <div className="mb-1 flex items-center gap-1 font-semibold text-violet-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Recommended Next Actions
            </div>
            <ul className="list-disc space-y-1 pl-4 text-slate-300">
              {message.recommendedActions.map((act) => (
                <li key={act}>{act}</li>
              ))}
            </ul>
          </div>
        )}

        {message.proposedAction && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-amber-200">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Confirmation Required: {message.proposedAction.label}
            </div>
            <p className="mt-1 text-slate-300">{message.proposedAction.description}</p>
            {message.proposedAction.status === 'pending_confirmation' ? (
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => onConfirmAction(message.id, 'confirmed')}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirm Change
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onConfirmAction(message.id, 'dismissed')}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Dismiss
                </Button>
              </div>
            ) : (
              <Badge
                variant={
                  message.proposedAction.status === 'confirmed' ? 'emerald' : 'default'
                }
                className="mt-2"
              >
                {message.proposedAction.status === 'confirmed'
                  ? 'Confirmed & Applied'
                  : 'Dismissed'}
              </Badge>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
        >
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}

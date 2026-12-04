import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import type { NotificationItem } from '@careerpilot/shared';
import { cn, formatShortDate } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface NotificationsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  error?: string;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationsModal({
  open,
  onOpenChange,
  notifications,
  unreadCount,
  error,
  onMarkRead,
  onMarkAllRead,
}: NotificationsModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Notifications & Reminders"
      description="Deadline reminders, roadmap milestones, and AI coaching updates"
    >
      <div className="space-y-3">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            {error}
          </div>
        )}
        {unreadCount > 0 && (
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={onMarkAllRead}>
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark All Read
            </Button>
          </div>
        )}
        {notifications.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No notifications yet. Generate a roadmap or set an opportunity reminder to see alerts here.
          </p>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                'rounded-xl border p-3 text-sm',
                n.read
                  ? 'border-slate-800 bg-slate-900/40 text-slate-300'
                  : 'border-violet-500/35 bg-violet-500/10 text-slate-100',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-white">{n.title}</div>
                <span className="text-[11px] text-slate-400">
                  {formatShortDate(n.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">{n.message}</p>
              <div className="mt-2 flex items-center gap-3">
                {n.actionUrl && (
                  <Link
                    to={n.actionUrl}
                    onClick={() => onOpenChange(false)}
                    className="rounded text-xs text-violet-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    Open →
                  </Link>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="rounded text-xs text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}

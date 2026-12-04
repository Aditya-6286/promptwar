import * as React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  UserCircle,
  X,
} from 'lucide-react';
import type { NotificationItem } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { NotificationsModal } from './NotificationsModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/careers', label: 'Career Discovery', icon: Compass },
  { to: '/skills', label: 'Skill Gap Analysis', icon: Target },
  { to: '/roadmap', label: 'Learning Roadmap', icon: Map },
  { to: '/projects', label: 'Project Lab', icon: FolderGit2 },
  { to: '/opportunities', label: 'Opportunity Center', icon: Briefcase },
  { to: '/coach', label: 'AI Career Coach', icon: Bot },
  { to: '/analytics', label: 'Progress & Analytics', icon: BarChart3 },
  { to: '/profile', label: 'Professional Profile', icon: UserCircle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, profile, logout, resetGuestWorkspace } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [notifError, setNotifError] = React.useState('');
  const [resettingDemo, setResettingDemo] = React.useState(false);
  const openDrawerBtnRef = React.useRef<HTMLButtonElement>(null);

  const loadNotifications = React.useCallback(() => {
    setNotifError('');
    api
      .getNotifications()
      .then((res) => setNotifications(res.notifications))
      .catch((err) => {
        setNotifError(
          err instanceof Error ? err.message : 'Unable to refresh notifications right now.',
        );
      });
  }, []);

  React.useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        openDrawerBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      pushToast({ type: 'error', title: 'Could not mark notification read' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      pushToast({ type: 'error', title: 'Could not mark notifications read' });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleResetDemo = async () => {
    setResettingDemo(true);
    try {
      await resetGuestWorkspace();
      loadNotifications();
      pushToast({
        type: 'success',
        title: 'Guest demo workspace reset',
        description: 'Fresh sample profile, roadmap, project, and AI coach context restored.',
      });
      navigate('/dashboard');
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Reset failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setResettingDemo(false);
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          to="/dashboard"
          className="mb-6 flex items-center gap-2.5 rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 text-white shadow-lg shadow-violet-950/50">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">CareerPilot AI</div>
            <div className="text-[11px] text-slate-400">Agentic Career OS</div>
          </div>
        </Link>

        <nav aria-label="Main Navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
                    isActive
                      ? 'border border-violet-500/30 bg-gradient-to-r from-violet-600/25 to-blue-600/15 text-white'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-2.5 border-t border-slate-800/80 pt-4">
        {user?.isGuest && (
          <Badge variant="violet" className="w-full justify-center py-1">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Guest Demo Session
          </Badge>
        )}
        {user?.isDevMode && (
          <Badge variant="amber" className="w-full justify-center py-1">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Local Dev Mode
          </Badge>
        )}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="truncate text-xs font-semibold text-white">
            {profile?.name || user?.displayName}
          </div>
          <div className="truncate text-[11px] text-slate-400">
            {profile?.targetCareerRole || 'Target role not set'}
          </div>
        </div>
        {user?.isGuest ? (
          <div className="space-y-1.5">
            <button
              type="button"
              disabled={resettingDemo}
              onClick={handleResetDemo}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {resettingDemo ? 'Resetting demo...' : 'Reset Demo Data'}
            </button>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-violet-300 transition-colors hover:bg-violet-500/10 hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Sign In / Save Account
            </Link>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-rose-500/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#060918]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-violet-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#080e20]/90 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id="mobile-sidebar-nav"
            className="relative z-10 w-72 overflow-y-auto border-r border-slate-800 bg-[#080e20]"
          >
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openDrawerBtnRef.current?.focus();
              }}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#060918]/85 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              ref={openDrawerBtnRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 lg:hidden cursor-pointer"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="mobile-sidebar-nav"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-xs uppercase tracking-wider text-slate-400">
                Active Target
              </span>
              <Badge variant="violet">
                {profile?.targetCareerRole || 'Complete Onboarding'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.isGuest && (
              <span className="hidden rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 md:inline-flex">
                Instant Guest Access · All 6 AI Agents Unlocked
              </span>
            )}
            {!profile?.onboardingCompleted && (
              <Link
                to="/onboarding"
                className="rounded-lg border border-blue-500/40 bg-blue-500/15 px-3 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                Finish Onboarding
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                loadNotifications();
                setNotifOpen(true);
              }}
              aria-label={
                unreadCount > 0
                  ? `Open notifications (${unreadCount} unread)`
                  : 'Open notifications'
              }
              className="relative rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-300 hover:border-violet-500/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <Link
              to="/coach"
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-600/20 px-3 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-600/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              Ask Coach
            </Link>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 p-4 focus:outline-none sm:p-6 lg:p-8"
        >
          {children}
        </main>
      </div>

      <NotificationsModal
        open={notifOpen}
        onOpenChange={setNotifOpen}
        notifications={notifications}
        unreadCount={unreadCount}
        error={notifError}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
      />
    </div>
  );
}

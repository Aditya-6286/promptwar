import * as React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';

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
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          to="/dashboard"
          className="mb-6 flex items-center gap-2.5 px-2"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 text-white shadow-lg shadow-violet-950/50">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">
              CareerPilot AI
            </div>
            <div className="text-[11px] text-slate-400">Agentic Career OS</div>
          </div>
        </Link>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-gradient-to-r from-violet-600/25 to-blue-600/15 text-white border border-violet-500/30'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-3 border-t border-slate-800/80 pt-4">
        {user?.isDevMode && (
          <Badge variant="amber" className="w-full justify-center py-1">
            <ShieldCheck className="h-3.5 w-3.5" />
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
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#060918]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#080e20]/90 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 border-r border-slate-800 bg-[#080e20]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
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
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-xs uppercase tracking-wider text-slate-500">
                Active Target
              </span>
              <Badge variant="violet">
                {profile?.targetCareerRole || 'Complete Onboarding'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!profile?.onboardingCompleted && (
              <Link
                to="/onboarding"
                className="rounded-lg border border-blue-500/40 bg-blue-500/15 px-3 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-500/25"
              >
                Finish Onboarding
              </Link>
            )}
            <Link
              to="/coach"
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600/20 px-3 py-1.5 text-xs font-medium text-violet-200 border border-violet-500/35 hover:bg-violet-600/30"
            >
              <Bot className="h-3.5 w-3.5" />
              Ask Coach
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

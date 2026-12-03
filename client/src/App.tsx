import * as React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Skeleton } from '@/components/ui/Progress';

// Route-level code splitting for fast initial Landing Page load
const LandingPage = React.lazy(() =>
  import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const SignUpPage = React.lazy(() =>
  import('@/pages/SignUpPage').then((m) => ({ default: m.SignUpPage })),
);
const LoginPage = React.lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const ResetPasswordPage = React.lazy(() =>
  import('@/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const OnboardingPage = React.lazy(() =>
  import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const DashboardPage = React.lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const CareerDiscoveryPage = React.lazy(() =>
  import('@/pages/CareerDiscoveryPage').then((m) => ({ default: m.CareerDiscoveryPage })),
);
const SkillGapPage = React.lazy(() =>
  import('@/pages/SkillGapPage').then((m) => ({ default: m.SkillGapPage })),
);
const LearningRoadmapPage = React.lazy(() =>
  import('@/pages/LearningRoadmapPage').then((m) => ({ default: m.LearningRoadmapPage })),
);
const ProjectLabPage = React.lazy(() =>
  import('@/pages/ProjectLabPage').then((m) => ({ default: m.ProjectLabPage })),
);
const OpportunityCenterPage = React.lazy(() =>
  import('@/pages/OpportunityCenterPage').then((m) => ({
    default: m.OpportunityCenterPage,
  })),
);
const CareerCoachPage = React.lazy(() =>
  import('@/pages/CareerCoachPage').then((m) => ({ default: m.CareerCoachPage })),
);
const ProfilePage = React.lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const AnalyticsPage = React.lazy(() =>
  import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const SettingsPage = React.lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-36 w-full" />
    </div>
  );
}

function ProtectedAppPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>
        <React.Suspense fallback={<RouteFallback />}>{children}</React.Suspense>
      </AppShell>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <React.Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/signup" element={<SignUpPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/forgot-password" element={<Navigate to="/reset-password" replace />} />

                {/* Onboarding */}
                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute>
                      <OnboardingPage />
                    </ProtectedRoute>
                  }
                />

                {/* Protected Application Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedAppPage>
                      <DashboardPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/careers"
                  element={
                    <ProtectedAppPage>
                      <CareerDiscoveryPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/skills"
                  element={
                    <ProtectedAppPage>
                      <SkillGapPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/roadmap"
                  element={
                    <ProtectedAppPage>
                      <LearningRoadmapPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/projects"
                  element={
                    <ProtectedAppPage>
                      <ProjectLabPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/opportunities"
                  element={
                    <ProtectedAppPage>
                      <OpportunityCenterPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/coach"
                  element={
                    <ProtectedAppPage>
                      <CareerCoachPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedAppPage>
                      <ProfilePage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <ProtectedAppPage>
                      <AnalyticsPage />
                    </ProtectedAppPage>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedAppPage>
                      <SettingsPage />
                    </ProtectedAppPage>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </React.Suspense>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { SignUpPage } from '@/pages/SignUpPage';
import { LoginPage } from '@/pages/LoginPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CareerDiscoveryPage } from '@/pages/CareerDiscoveryPage';
import { SkillGapPage } from '@/pages/SkillGapPage';
import { LearningRoadmapPage } from '@/pages/LearningRoadmapPage';
import { ProjectLabPage } from '@/pages/ProjectLabPage';
import { OpportunityCenterPage } from '@/pages/OpportunityCenterPage';
import { CareerCoachPage } from '@/pages/CareerCoachPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { SettingsPage } from '@/pages/SettingsPage';

function ProtectedAppPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/login" element={<LoginPage />} />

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
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;

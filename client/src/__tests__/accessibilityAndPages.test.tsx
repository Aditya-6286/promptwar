import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Progress } from '@/components/ui/Progress';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/Input';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'guest_0123456789abcdef01234567',
      email: 'guest-demo@careerpilot.ai',
      displayName: 'Guest Judge',
      isDevMode: false,
      isGuest: true,
    },
    profile: {
      uid: 'guest_0123456789abcdef01234567',
      name: 'Ananya Verma (Demo)',
      email: 'guest-demo@careerpilot.ai',
      college: 'ACE Engineering College',
      degree: 'B.Tech / B.E.',
      department: 'Computer Science & Engineering',
      academicYear: '3rd Year',
      graduationYear: '2027',
      careerInterests: ['Applied AI & LLMs'],
      preferredJobRoles: ['AI/ML Engineer'],
      targetCareerRole: 'AI/ML Engineer',
      careerAmbitions: 'Build applied AI systems',
      existingSkills: [{ name: 'Python', level: 'intermediate', source: 'self_reported' }],
      experienceLevel: 'some_projects',
      preferredIndustries: ['AI & SaaS'],
      learningPreferences: ['Hands-on Projects'],
      availableStudyHoursPerWeek: 12,
      preferredLearningResources: ['Official Docs'],
      existingCertifications: [],
      previousProjects: [],
      onboardingCompleted: true,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    account: null,
    loading: false,
    firebaseConfigured: true,
    signUp: vi.fn(),
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    loginDevSandbox: vi.fn(),
    enterGuestMode: vi.fn(),
    resetGuestWorkspace: vi.fn(),
    logout: vi.fn(),
    resetPassword: vi.fn(),
    refreshProfile: vi.fn(),
    setProfile: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { ToastProvider } from '@/contexts/ToastContext';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { SignUpPage } from '@/pages/SignUpPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { CareerCoachPage } from '@/pages/CareerCoachPage';
import { SkillGapPage } from '@/pages/SkillGapPage';

function renderPage(ui: React.ReactElement, route = '/'): string {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>,
  );
}

describe('Accessibility, Semantic Landmarks & Login-Free Judge UI', () => {
  it('renders ARIA attributes cleanly on UI primitives', () => {
    const progressHtml = renderToStaticMarkup(
      <Progress value={68} label="Readiness estimate" />,
    );
    expect(progressHtml).toContain('role="progressbar"');
    expect(progressHtml).toContain('aria-valuenow="68"');
    expect(progressHtml).toContain('aria-valuemin="0"');
    expect(progressHtml).toContain('aria-valuemax="100"');
    expect(progressHtml).toContain('aria-label="Readiness estimate"');

    const errorHtml = renderToStaticMarkup(
      <ErrorState message="Network disconnected" onRetry={() => {}} />,
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Retry');

    const emptyHtml = renderToStaticMarkup(
      <EmptyState icon={<span>*</span>} title="No records" description="Add item" />,
    );
    expect(emptyHtml).toContain('role="status"');

    const formHtml = renderToStaticMarkup(
      <div>
        <Label htmlFor="sample-field">Skill</Label>
        <Input id="sample-field" placeholder="Python" />
        <Button type="button">Save</Button>
      </div>,
    );
    expect(formHtml).toContain('for="sample-field"');
    expect(formHtml).toContain('id="sample-field"');
  });

  it('opens LandingPage, LoginPage, SignUpPage, and ProtectedRoute directly without mandatory login walls', () => {
    const landingHtml = renderPage(<LandingPage />, '/');
    expect(landingHtml).toContain('Skip to main content');
    expect(landingHtml).toContain('<main id="main-content"');
    expect(landingHtml).toContain('Launch Live Career OS (No Login)');
    expect(landingHtml).toContain('Career Discovery Agent');

    const protectedHtml = renderPage(
      <ProtectedRoute>
        <AppShell>
          <div>Live Guest Workspace</div>
        </AppShell>
      </ProtectedRoute>,
      '/dashboard',
    );
    expect(protectedHtml).toContain('Live Guest Workspace');
    expect(protectedHtml).toContain('Skip to main content');
    expect(protectedHtml).toContain('aria-label="Main Navigation"');
    expect(protectedHtml).toContain('Guest Demo Session');
    expect(protectedHtml).toContain('Reset Demo Data');
    expect(protectedHtml).toContain('aria-label="Open notifications"');

    const loginHtml = renderPage(<LoginPage />, '/login');
    expect(loginHtml).toContain('Continue as Guest Judge (No Login Required)');
    expect(loginHtml).toContain('for="login-email"');

    const signupHtml = renderPage(<SignUpPage />, '/signup');
    expect(signupHtml).toContain('Explore Instantly as Guest Judge (No Signup Required)');
    expect(signupHtml).toContain('for="signup-email"');

    const resetHtml = renderPage(<ResetPasswordPage />, '/reset-password');
    expect(resetHtml).toContain('for="reset-page-email"');
  });

  it('renders OnboardingPage, SkillGapPage, CareerCoachPage, and SettingsPage with accessible form controls', () => {
    const onboardingHtml = renderPage(<OnboardingPage />, '/onboarding');
    expect(onboardingHtml).toContain('role="progressbar"');
    expect(onboardingHtml).toContain('for="ob-name"');
    expect(onboardingHtml).toContain('for="ob-college"');

    const skillsHtml = renderPage(<SkillGapPage />, '/skills');
    expect(skillsHtml).toContain('for="sg-target"');
    expect(skillsHtml).toContain('aria-label="Add skill name"');
    expect(skillsHtml).toContain('aria-label="Add skill"');

    const coachHtml = renderPage(<CareerCoachPage />, '/coach');
    expect(coachHtml).toContain('role="log"');
    expect(coachHtml).toContain('aria-label="Ask your career coach a question"');

    const settingsHtml = renderPage(<SettingsPage />, '/settings');
    expect(settingsHtml).toContain('Guest Demo Mode');
    expect(settingsHtml).toContain('Reset Guest Demo Workspace');
  });
});

import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/Input';

export function LoginPage() {
  const { login, loginWithGoogle, resetPassword, loginDevSandbox, enterGuestMode, firebaseConfigured } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [resetMode, setResetMode] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');
  const [resetSent, setResetSent] = React.useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      pushToast({ type: 'success', title: 'Welcome back to CareerPilot AI' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
      pushToast({ type: 'success', title: 'Signed in with Google' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await resetPassword(email);
      setResetSent(true);
      pushToast({ type: 'success', title: 'Password reset email sent' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginDevSandbox('Alex Student', email || 'student@local.dev');
      pushToast({ type: 'info', title: 'Signed in via Local Dev Sandbox' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Local dev login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestContinue = async () => {
    setError('');
    setSubmitting(true);
    try {
      await enterGuestMode();
      pushToast({
        type: 'success',
        title: 'Entered Guest Demo Workspace',
        description: 'All six Gemini AI agents are unlocked without signup.',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not enter guest mode.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#060918] px-4 py-12">
      <main className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 text-white">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-xl font-bold text-white">CareerPilot AI</span>
        </Link>

        <Card className="p-6 sm:p-8">
          <Button
            type="button"
            className="mb-5 w-full"
            disabled={submitting}
            onClick={handleGuestContinue}
          >
            Continue as Guest Judge (No Login Required)
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          <h1 className="text-2xl font-bold text-white">
            {resetMode ? 'Reset your password' : 'Welcome back'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {resetMode
              ? 'Enter your registered email to receive a Firebase password reset link.'
              : 'Optional: sign in with Firebase to persist your profile across devices.'}
          </p>

          {!firebaseConfigured && (
            <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
              Firebase Web SDK keys are not configured in <code className="font-mono">.env</code>.
              {' Use Guest Judge access above to explore the full workspace without login.'}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {resetSent && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Password reset email dispatched. Check your inbox.</span>
            </div>
          )}

          {resetMode ? (
            <form onSubmit={handleReset} className="mt-5 space-y-4">
              <div>
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  required
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" loading={submitting} disabled={!firebaseConfigured}>
                Send Reset Link
              </Button>
              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setResetSent(false);
                  setError('');
                }}
                className="w-full text-center text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Back to login
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  required
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <Label htmlFor="login-password" className="mb-0">
                    Password
                  </Label>
                  <Link
                    to="/reset-password"
                    className="text-xs text-violet-400 hover:text-violet-300"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full" loading={submitting} disabled={!firebaseConfigured}>
                Sign In
                <ArrowRight className="h-4 w-4" />
              </Button>

              {firebaseConfigured && (
                <>
                  <div className="relative my-1 flex items-center justify-center text-[11px] uppercase tracking-wider text-slate-400">
                    <span className="h-px flex-1 bg-slate-800" />
                    <span className="px-2">or</span>
                    <span className="h-px flex-1 bg-slate-800" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={submitting}
                    onClick={handleGoogleLogin}
                  >
                    Continue with Google
                  </Button>
                </>
              )}
            </form>
          )}

          {!firebaseConfigured && import.meta.env.DEV && !resetMode && (
            <Button
              type="button"
              variant="secondary"
              className="mt-3 w-full"
              loading={submitting}
              onClick={handleDevLogin}
            >
              Sign In with Local Dev Sandbox
            </Button>
          )}

          <p className="mt-6 text-center text-xs text-slate-400">
            New to CareerPilot AI?{' '}
            <Link to="/signup" className="font-medium text-violet-400 hover:text-violet-300">
              Create an account
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}

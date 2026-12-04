import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/Input';

export function SignUpPage() {
  const { signUp, loginWithGoogle, loginDevSandbox, enterGuestMode, firebaseConfigured } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await signUp(name, email, password);
      pushToast({ type: 'success', title: 'Account created', description: 'Let us set up your student profile.' });
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
      pushToast({ type: 'success', title: 'Signed in with Google', description: 'Complete your student profile to personalize your workspace.' });
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevStart = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginDevSandbox(name || 'Alex Student', email || 'student@local.dev');
      pushToast({ type: 'info', title: 'Local Dev Sandbox active' });
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start local dev session');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestStart = async () => {
    setError('');
    setSubmitting(true);
    try {
      await enterGuestMode();
      pushToast({
        type: 'success',
        title: 'Entered Guest Demo Workspace',
        description: 'Exploring full CareerPilot OS without account registration.',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start guest demo session');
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
            onClick={handleGuestStart}
          >
            Explore Instantly as Guest Judge (No Signup Required)
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          <h1 className="text-2xl font-bold text-white">Create your student account</h1>
          <p className="mt-1 text-sm text-slate-400">
            Optional: register with Firebase to persist your career roadmap permanently.
          </p>

          {!firebaseConfigured && (
            <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
              Firebase Web SDK keys are not configured in <code className="font-mono">.env</code>.
              {import.meta.env.DEV &&
                ' You can still test locally using the Dev Sandbox button below when ALLOW_LOCAL_DEV_MODE=true.'}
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

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="signup-name">Full Name</Label>
              <Input
                id="signup-name"
                required
                placeholder="e.g., Ananya Verma"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="signup-email">College or Personal Email</Label>
              <Input
                id="signup-email"
                type="email"
                required
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="signup-password">Password</Label>
              <Input
                id="signup-password"
                type="password"
                required
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="signup-confirm">Confirm Password</Label>
              <Input
                id="signup-confirm"
                type="password"
                required
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" loading={submitting} disabled={!firebaseConfigured}>
              Create Account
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
                  onClick={handleGoogleSignUp}
                >
                  Continue with Google
                </Button>
              </>
            )}
          </form>

          {!firebaseConfigured && import.meta.env.DEV && (
            <Button
              type="button"
              variant="secondary"
              className="mt-3 w-full"
              loading={submitting}
              onClick={handleDevStart}
            >
              Continue in Local Dev Sandbox
            </Button>
          )}

          <p className="mt-6 text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-violet-400 hover:text-violet-300">
              Log in
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}

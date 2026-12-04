import * as React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/Input';

export function ResetPasswordPage() {
  const { resetPassword, firebaseConfigured } = useAuth();
  const { pushToast } = useToast();

  const [email, setEmail] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');
  const [sent, setSent] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSent(false);
    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
      pushToast({
        type: 'success',
        title: 'Password reset link sent',
        description: `Check ${email.trim()} for instructions.`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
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
          <h1 className="text-2xl font-bold text-white">Reset your password</h1>
          <p className="mt-1 text-sm text-slate-400">
            Enter your registered email address and Firebase Authentication will send you a secure reset link.
          </p>

          {!firebaseConfigured && (
            <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
              Firebase Web SDK keys are not configured in <code className="font-mono">.env</code>. Password reset requires Firebase Auth.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {sent && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Password reset email dispatched. Check your inbox and spam folder.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="reset-page-email">Registered Email</Label>
              <Input
                id="reset-page-email"
                type="email"
                required
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              loading={submitting}
              disabled={!firebaseConfigured}
            >
              <Mail className="h-4 w-4" />
              Send Reset Link
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between text-xs text-slate-400">
            <Link to="/login" className="inline-flex items-center gap-1 hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to login
            </Link>
            <Link to="/signup" className="font-medium text-violet-400 hover:text-violet-300">
              Create account
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}

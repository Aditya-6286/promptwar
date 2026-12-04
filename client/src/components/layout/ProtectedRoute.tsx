import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/Progress';
import { ErrorState } from '@/components/ui/StateViews';

/**
 * Ensures every judge-facing and student workspace route always resolves
 * to an active session (Firebase user or isolated Guest Demo session) without
 * forcing a mandatory redirect to /login or /signup.
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, enterGuestMode } = useAuth();
  const [retrying, setRetrying] = React.useState(false);

  const retryGuest = React.useCallback(() => {
    setRetrying(true);
    enterGuestMode()
      .catch(() => {})
      .finally(() => setRetrying(false));
  }, [enterGuestMode]);

  if (loading || retrying) {
    return (
      <div
        role="status"
        aria-label="Preparing your CareerPilot workspace"
        className="flex min-h-screen items-center justify-center bg-[#060918] p-6"
      >
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060918] p-6">
        <div className="w-full max-w-md">
          <ErrorState
            title="Could not initialize workspace session"
            message="Please check that the API server is running and retry opening your guest demo session."
            onRetry={retryGuest}
          />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

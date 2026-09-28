import { useEffect } from 'react';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';
import { LoginPage } from '@/components/auth/LoginPage';
import { SetupWizard } from '@/components/setup/SetupWizard';
import { Logo } from '@/components/brand/Logo';

/**
 * Authentication + first-time-setup gate (spec Sections 2–3).
 * Unauthenticated users see the login screen; first-time users then see the
 * setup wizard; everyone else gets the app.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const status = useAuth((s) => s.status);
  const init = useAuth((s) => s.init);
  const settingsLoaded = useSettings((s) => s.loaded);
  const setupCompleted = useSettings((s) => s.settings?.setupCompleted);
  const loadSettings = useSettings((s) => s.load);

  useEffect(() => {
    init();
    loadSettings();
  }, [init, loadSettings]);

  if (status === 'loading' || !settingsLoaded) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading">
          <Logo size={40} />
          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Opening your prep workspace…</p>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') return <LoginPage />;
  if (!setupCompleted) return <SetupWizard />;
  return <>{children}</>;
}

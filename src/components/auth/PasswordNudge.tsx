import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';

/**
 * Gentle one-time nudge to change the default password (spec Section 2).
 * Shows only while the seeded default password is still in use and the user
 * hasn't dismissed it. Dismissing never asks again.
 */
export function PasswordNudge() {
  const record = useAuth((s) => s.record);
  const dismissPasswordNudge = useAuth((s) => s.dismissPasswordNudge);

  if (!record || record.passwordChangedAt !== null || record.passwordNudgeDismissed) {
    return null;
  }

  return (
    <Alert
      className="mb-4 border-[var(--warning-border)] bg-[var(--warning-bg)]"
      role="status"
    >
      <KeyRound className="size-4 text-[var(--warning)]" aria-hidden />
      <AlertTitle className="text-[var(--warning)]">You&apos;re using the default password</AlertTitle>
      <AlertDescription className="text-foreground/80">
        <p className="mb-3">
          This device&apos;s privacy lock is still <span className="font-mono text-xs">kian / kian</span>.
          Pick something only you know — it takes ten seconds.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/settings" className={buttonVariants({ size: 'sm' })}>
            Change it now
          </Link>
          <Button size="sm" variant="ghost" onClick={() => dismissPasswordNudge()}>
            Dismiss
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

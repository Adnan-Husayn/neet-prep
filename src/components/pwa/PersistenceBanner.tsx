import { useNavigate } from 'react-router-dom';
import { ShieldAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/store/auth';
import { usePersistence } from '@/store/persistence';

/**
 * Shown once signed in when the browser has not agreed to keep this app's data
 * (persistent storage denied). Non-blocking; points at backups.
 */
export function PersistenceBanner() {
  const navigate = useNavigate();
  const signedIn = useAuth((s) => s.status === 'ready');
  const { status, noticeDismissed, request, dismissNotice } = usePersistence();
  if (!signedIn || status !== 'denied' || noticeDismissed) return null;
  return (
    <div
      role="status"
      aria-label="Storage protection"
      className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md flex-col gap-2 rounded-lg border border-amber-500/50 bg-card p-3 text-sm text-card-foreground shadow-lg sm:bottom-4 sm:left-auto sm:right-4 sm:mx-0"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
        <p className="flex-1">
          Your browser hasn&apos;t agreed to keep this app&apos;s data. If the device runs low on space it
          could be cleared, so export a backup now and then.
        </p>
        <Button size="icon" variant="ghost" onClick={dismissNotice} aria-label="Dismiss storage notice">
          <X className="size-4" aria-hidden />
        </Button>
      </div>
      <div className="flex gap-2 pl-7">
        <Button size="sm" variant="outline" onClick={() => navigate('/settings')}>
          Open backups
        </Button>
        <Button size="sm" variant="ghost" onClick={() => void request()}>
          Ask again
        </Button>
      </div>
    </div>
  );
}

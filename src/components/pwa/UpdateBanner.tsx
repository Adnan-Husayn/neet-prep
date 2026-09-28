import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePwaUpdate } from '@/store/pwaUpdate';

/** Small, non-blocking "new version" prompt. Reload only on explicit click. */
export function UpdateBanner() {
  const { needRefresh, applyUpdate, dismiss } = usePwaUpdate();
  if (!needRefresh) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-lg border bg-card p-3 text-sm text-card-foreground shadow-lg"
    >
      <RefreshCw className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="flex-1">New version available. Reload when you&apos;re ready — your data is safe.</p>
      <Button size="sm" onClick={applyUpdate}>
        Reload
      </Button>
      <Button size="icon" variant="ghost" onClick={dismiss} aria-label="Dismiss update notice">
        <X className="size-4" aria-hidden />
      </Button>
    </div>
  );
}

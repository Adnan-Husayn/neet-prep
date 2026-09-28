import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutGrid, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isNavImplemented } from '@/lib/navigation';
import { useUiStore } from '@/store/ui';

const PRIMARY = NAV_ITEMS.filter((i) => i.bottomNav);
const REST = NAV_ITEMS.filter((i) => !i.bottomNav);

/**
 * Mobile bottom navigation (Section 27): Home, Practice, PYQs, Tests + More.
 * "More" opens a sheet with every remaining section.
 */
export default function BottomNav() {
  const location = useLocation();
  const moreSheetOpen = useUiStore((s) => s.moreSheetOpen);
  const setMoreSheetOpen = useUiStore((s) => s.setMoreSheetOpen);

  // Lock body scroll while the sheet is open; close on Escape.
  useEffect(() => {
    if (!moreSheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreSheetOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [moreSheetOpen, setMoreSheetOpen]);

  // Close the sheet whenever the route changes.
  useEffect(() => {
    setMoreSheetOpen(false);
  }, [location.pathname, setMoreSheetOpen]);

  return (
    <>
      <nav
        aria-label="Primary navigation (mobile)"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="grid grid-cols-5">
          {PRIMARY.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                    active ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.label === 'Mock Tests' ? 'Tests' : item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreSheetOpen(true)}
              aria-expanded={moreSheetOpen}
              className={cn(
                'flex w-full flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                moreSheetOpen ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
              More
            </button>
          </li>
        </ul>
      </nav>

      {moreSheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="All sections">
          <button
            type="button"
            aria-label="Close sections sheet"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMoreSheetOpen(false)}
          />
          <div className="pop-elevated absolute inset-x-0 bottom-0 max-h-[75dvh] overflow-y-auto rounded-t-2xl border-t border-border bg-card p-4 pb-8">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold tracking-tight">All sections</p>
              <Button variant="ghost" size="icon" onClick={() => setMoreSheetOpen(false)} aria-label="Close">
                <X aria-hidden="true" />
              </Button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {REST.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path;
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border border-border bg-background p-3 text-sm font-medium',
                        active && 'border-primary/40 bg-primary/5 text-primary',
                      )}
                    >
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {!isNavImplemented(item) && (
                        <Badge variant="muted" className="px-1.5 py-0 text-[10px]">
                          P{item.phase}
                        </Badge>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

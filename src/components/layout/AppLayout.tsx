import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { PasswordNudge } from '@/components/auth/PasswordNudge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/ui';
import { useTheme } from '@/hooks/useTheme';
import Header from './Header';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import ErrorBoundary from './ErrorBoundary';
import AchievementToasts from '@/components/analytics/AchievementToasts';
import { CommandPalette } from '@/components/CommandPalette';

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6" aria-label="Loading section">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}

/**
 * App shell (Section 27):
 * - Desktop (lg+): persistent left sidebar, collapsible to an icon rail.
 * - Tablet (<lg): sidebar becomes a slide-over drawer.
 * - Mobile (<lg): bottom navigation with Home / Practice / PYQs / Tests / More.
 */
export default function AppLayout() {
  useTheme(); // applies .dark to <html>
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      {/* Persistent sidebar — desktop */}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-border lg:block',
          collapsed ? 'w-[68px]' : 'w-64',
        )}
      >
        <Sidebar />
      </div>

      {/* Slide-over drawer — tablet & mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 pop-elevated">
            <Sidebar drawer onCloseDrawer={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      <div className={cn('flex min-h-dvh flex-col', collapsed ? 'lg:pl-[68px]' : 'lg:pl-64')}>
        <Header onOpenDrawer={() => setDrawerOpen(true)} />

        <main id="main-content" className="flex-1 pb-24 lg:pb-10" tabIndex={-1}>
          <ErrorBoundary>
            <Suspense fallback={<PageSkeleton />}>
              <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
                <PasswordNudge />
              </div>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>

        <footer className="hidden border-t border-border lg:block">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 text-[11px] text-muted-foreground">
            <span>NEET Prep · your personal command center</span>
            <span>Phase 2 build · local-first, your data never leaves this device</span>
          </div>
        </footer>
      </div>

      <BottomNav />
      <AchievementToasts />
      <CommandPalette />
    </div>
  );
}

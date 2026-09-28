import { NavLink } from 'react-router-dom';
import { GraduationCap, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isNavImplemented, type NavItem } from '@/lib/navigation';
import { useUiStore } from '@/store/ui';

function NavRow({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const implemented = isNavImplemented(item);
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
          'hover:bg-sidebar-active focus-visible:outline-2',
          isActive
            ? 'bg-sidebar-active text-foreground shadow-card'
            : 'text-muted-foreground hover:text-foreground',
          collapsed && 'justify-center px-2',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            aria-hidden="true"
            className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')}
          />
          {!collapsed && (
            <>
              <span className="flex-1 truncate">{item.label}</span>
              {!implemented && (
                <Badge variant="muted" className="px-1.5 py-0 text-[10px]" title={`Arrives in Phase ${item.phase}`}>
                  P{item.phase}
                </Badge>
              )}
            </>
          )}
        </>
      )}
    </NavLink>
  );
}

interface SidebarProps {
  /** Rendered as a slide-over drawer on <lg screens. */
  drawer?: boolean;
  onCloseDrawer?: () => void;
}

export default function Sidebar({ drawer = false, onCloseDrawer }: SidebarProps) {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  return (
    <aside
      className={cn(
        'flex h-full flex-col bg-sidebar text-sidebar-foreground',
        drawer ? 'w-72' : collapsed ? 'w-[68px]' : 'w-64',
      )}
      aria-label="Primary navigation"
    >
      {/* Brand */}
      <div className={cn('flex h-16 items-center gap-2.5 border-b border-border px-4', collapsed && !drawer && 'justify-center px-2')}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </span>
        {(!collapsed || drawer) && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold tracking-tight">NEET Prep</p>
            <p className="truncate text-[11px] text-muted-foreground">Command Center</p>
          </div>
        )}
        {drawer ? (
          <Button variant="ghost" size="icon" onClick={onCloseDrawer} aria-label="Close navigation">
            <X aria-hidden="true" />
          </Button>
        ) : (
          !collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-label="Collapse sidebar"
              className="hidden lg:inline-flex"
            >
              <PanelLeftClose aria-hidden="true" />
            </Button>
          )
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3" aria-label="Sections">
        <ul className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.path}>
              <NavRow item={item} collapsed={collapsed && !drawer} onNavigate={onCloseDrawer} />
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-3">
        {(!collapsed || drawer) ? (
          <div className="px-1">
            <p className="text-[11px] font-medium text-muted-foreground">Local-first · Offline-ready</p>
            <p className="text-[11px] text-muted-foreground">Your data never leaves this device.</p>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            className="hidden w-full lg:inline-flex"
          >
            <PanelLeftOpen aria-hidden="true" />
          </Button>
        )}
        <Separator className="my-2 lg:hidden" />
        <p className="px-1 text-[10px] text-muted-foreground lg:hidden">v0.1.0 · Phase 1</p>
      </div>
    </aside>
  );
}

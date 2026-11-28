import {
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

export interface NavProps {
  items: NavItem[];
  brand?: ReactNode;
  title?: string;
  subtitle?: ReactNode;
  user?: string | null;
  onLogout?: () => void;
  storageKey?: string;
}

export function Nav({
  items,
  brand,
  title = 'App',
  subtitle,
  user,
  onLogout,
  storageKey = 'ui-components:sidebar-collapsed',
}: NavProps) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, collapsed ? '1' : '0');
    } catch {
      // storage disabled
    }
  }, [collapsed, storageKey]);

  const isActive = (path: string) => location.pathname === path;
  const linkClass = (path: string) =>
    [
      'flex items-center gap-3 rounded-md px-3 py-2 transition-colors duration-fast',
      'text-fg-muted hover:bg-bg-muted hover:text-fg',
      isActive(path) && 'bg-accent-50 text-accent-700',
      'focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:outline-none',
    ]
      .filter(Boolean)
      .join(' ');

  const sidebarContent = (
    <>
      <div className="flex items-center gap-2 p-4" title={collapsed ? title : undefined}>
        {brand ? <span className="shrink-0">{brand}</span> : null}
        {!collapsed ? (
          <div className="flex flex-col leading-tight">
            <span className="font-bold text-accent-700">{title}</span>
            {subtitle ? <span className="text-xs text-fg-subtle">{subtitle}</span> : null}
          </div>
        ) : null}
      </div>

      <nav className="flex flex-col gap-1 px-2" aria-label="Main navigation">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={linkClass(item.path)}
              title={collapsed ? item.label : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {!collapsed ? (
                <span>{item.label}</span>
              ) : (
                <span className="sr-only">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex-1" />

      {user && onLogout ? (
        <div className="px-2 pb-2">
          {collapsed ? (
            <button
              onClick={onLogout}
              className="flex w-full items-center justify-center rounded-md p-2 text-fg-subtle transition-colors duration-fast hover:bg-bg-muted"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-md bg-bg-muted px-3 py-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-100 text-xs font-medium text-accent-700">
                {user.charAt(0).toUpperCase()}
              </div>
              <span className="flex-1 truncate text-sm text-fg-muted" title={user}>
                {user}
              </span>
              <button
                onClick={onLogout}
                className="rounded p-1 text-fg-subtle transition-colors duration-fast hover:bg-bg-surface hover:text-fg"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="m-2 self-start rounded-md p-2 text-fg-subtle transition-colors duration-fast hover:bg-bg-muted"
      >
        {collapsed ? (
          <PanelLeftOpen className="h-4 w-4" aria-hidden />
        ) : (
          <PanelLeftClose className="h-4 w-4" aria-hidden />
        )}
      </button>
    </>
  );

  return (
    <>
      <button
        className="fixed left-3 top-3 z-50 rounded-lg bg-bg-surface p-2 text-fg-muted shadow-sm focus:outline-none focus:ring-2 focus:ring-border-focus sm:hidden"
        onClick={() => setMobileOpen((open) => !open)}
        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 sm:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <nav
            className="relative flex h-full w-60 flex-col border-r border-border bg-bg-surface"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-1 flex-col pt-14">{sidebarContent}</div>
          </nav>
        </div>
      ) : null}

      <aside
        className={`hidden shrink-0 flex-col border-r border-border bg-bg-surface transition-all duration-base sm:flex ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}

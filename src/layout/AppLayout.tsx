import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CommandPalette, type PaletteItem } from '../ui/CommandPalette';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Nav, type NavFooterLink, type NavItem } from './Nav';

export interface AppLayoutProps {
  items: NavItem[];
  brand?: ReactNode;
  title?: string;
  subtitle?: ReactNode;
  user?: string | null;
  userAvatar?: string;
  onLogout?: () => void;
  footerLinks?: NavFooterLink[];
  hideNavOn?: string[];
  storageKey?: string;
  paletteItems?: PaletteItem[];
  toaster?: ReactNode;
  children?: ReactNode;
}

export function AppLayout({
  items,
  brand,
  title,
  subtitle,
  user,
  userAvatar,
  onLogout,
  footerLinks,
  hideNavOn,
  storageKey,
  paletteItems,
  toaster,
  children,
}: AppLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      e.preventDefault();
      setPaletteOpen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleNavigate = useCallback(
    (to: string) => {
      navigate(to);
    },
    [navigate],
  );

  const commandItems: PaletteItem[] =
    paletteItems ??
    items.flatMap((item) =>
      item.sub
        ? item.sub.map((sub) => ({
            to: sub.path,
            label: sub.label,
            icon: sub.icon ?? ChevronRight,
            parentLabel: item.label,
          }))
        : [{ to: item.path, label: item.label, icon: item.icon }],
    );

  const hideNav = hideNavOn?.includes(location.pathname) ?? false;

  return (
    <div className="flex h-screen bg-bg-app">
      {hideNav ? null : (
        <Nav
          items={items}
          brand={brand}
          title={title}
          subtitle={subtitle}
          user={user}
          userAvatar={userAvatar}
          onLogout={onLogout}
          footerLinks={footerLinks}
          storageKey={storageKey}
        />
      )}
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <ErrorBoundary>{children ?? <Outlet />}</ErrorBoundary>
      </main>
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={commandItems}
        onNavigate={handleNavigate}
      />
      {toaster}
    </div>
  );
}

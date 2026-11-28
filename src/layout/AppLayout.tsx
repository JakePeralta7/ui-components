import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { CommandPalette, type PaletteItem } from '../ui/CommandPalette';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Nav, type NavItem } from './Nav';

export interface AppLayoutProps {
  items: NavItem[];
  brand?: ReactNode;
  title?: string;
  subtitle?: ReactNode;
  user?: string | null;
  onLogout?: () => void;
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
  onLogout,
  storageKey,
  paletteItems,
  toaster,
  children,
}: AppLayoutProps) {
  const navigate = useNavigate();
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

  const commandItems =
    paletteItems ??
    items.map((item) => ({
      to: item.path,
      label: item.label,
      icon: item.icon,
    }));

  return (
    <div className="flex h-screen bg-bg-app">
      <Nav
        items={items}
        brand={brand}
        title={title}
        subtitle={subtitle}
        user={user}
        onLogout={onLogout}
        storageKey={storageKey}
      />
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

import { ChevronRight } from 'lucide-react';
import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useUiNavigate, useUiPathname, useUiRouter } from '../router';
import { CommandPalette, CommandPaletteTrigger, type PaletteItem } from '../ui/CommandPalette';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Nav, type NavFooterLink, type NavGroup, type NavItem } from './Nav';

function EmptyKonamiBomb(): ReactNode {
  return null;
}

/**
 * Lazily load the Konami listener/trigger chunk so every host main bundle
 * avoids its event-listener machinery until AppLayout mounts. The lazy
 * component is only rendered when `konamiBomb` is enabled, so opting out also
 * skips loading the chunk entirely. A failed import degrades to a no-op and
 * replaces the cached lazy component so a later render retries safely instead
 * of throwing through AppLayout.
 */
function createLazyKonamiBomb(): LazyExoticComponent<ComponentType> {
  return lazy<ComponentType>(() =>
    import('../ui/KonamiBomb')
      .then((module) => ({ default: module.KonamiBomb }))
      .catch(() => {
        LazyKonamiBomb = createLazyKonamiBomb();
        return { default: EmptyKonamiBomb };
      }),
  );
}

let LazyKonamiBomb = createLazyKonamiBomb();

export interface AppLayoutProps {
  items?: NavItem[];
  /** Collapsible nav sections; when provided, takes precedence over flat `items`. */
  groups?: NavGroup[];
  /** localStorage key for expanded group ids. */
  groupStorageKey?: string;
  /** False while role-dependent groups load; defers pruning/persisting group state. */
  groupExpansionReady?: boolean;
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
  /**
   * Render a custom command palette while AppLayout still owns the header
   * trigger and Ctrl/Cmd+K shortcut. Use this for palettes that search live
   * server data; when omitted, the built-in `CommandPalette` renders from
   * `paletteItems` (or derived nav items).
   */
  renderPalette?: (state: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onClose: () => void;
  }) => ReactNode;
  /**
   * Render a visible command-palette trigger (with the ⌘K shortcut hint) in
   * the unified header. Default: `false` — the palette then opens only via
   * the keyboard shortcut.
   */
  showCommandPaletteTrigger?: boolean;
  toaster?: ReactNode;
  children?: ReactNode;
  /** Overrides the pathname supplied by the router adapter (useful for non-router apps). */
  currentPath?: string;
  /** Overrides the navigation function supplied by the router adapter. */
  onNavigate?: (to: string) => void;
  /**
   * Optional content rendered in the unified header row (to the start side of
   * the command-palette trigger), above the routed page content. With
   * `showCommandPaletteTrigger` off, this renders alone in that row.
   */
  header?: ReactNode;
  /** Scroll the `<main>` container to the top when the pathname changes. Default: true. */
  resetScrollOnNavigate?: boolean;
  /**
   * Mount the shared Konami-code bomb easter egg (↑↑↓↓←→←→BA) automatically.
   * Default: `true`. Set to `false` to opt a host or test out of the easter egg.
   */
  konamiBomb?: boolean;
}

function derivePaletteItems(navItems: NavItem[], parentLabel?: string): PaletteItem[] {
  return navItems.flatMap((item) =>
    item.sub
      ? item.sub.map((sub) => ({
          to: sub.path,
          label: sub.label,
          icon: sub.icon ?? ChevronRight,
          parentLabel: item.label,
        }))
      : [
          {
            to: item.path,
            label: item.label,
            icon: item.icon,
            ...(parentLabel ? { parentLabel } : {}),
          },
        ],
  );
}

export function AppLayout({
  items = [],
  groups,
  groupStorageKey,
  groupExpansionReady,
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
  renderPalette,
  showCommandPaletteTrigger = false,
  toaster,
  children,
  currentPath,
  onNavigate,
  header,
  resetScrollOnNavigate = true,
  konamiBomb = true,
}: AppLayoutProps) {
  const router = useUiRouter();
  const adapterPathname = useUiPathname();
  const adapterNavigate = useUiNavigate();
  // Both hooks above are always called; the props only override their values.
  const pathname = currentPath ?? adapterPathname;
  const navigate = onNavigate ?? adapterNavigate;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const previousPathRef = useRef(pathname);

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

  useEffect(() => {
    if (!resetScrollOnNavigate || previousPathRef.current === pathname) return;
    previousPathRef.current = pathname;
    const main = mainRef.current;
    if (!main) return;
    if (typeof main.scrollTo === 'function') main.scrollTo({ top: 0, left: 0 });
    main.scrollTop = 0;
    main.scrollLeft = 0;
  }, [pathname, resetScrollOnNavigate]);

  const handleNavigate = useCallback(
    (to: string) => {
      navigate(to);
    },
    [navigate],
  );

  const closePalette = useCallback(() => setPaletteOpen(false), []);

  const commandItems: PaletteItem[] =
    paletteItems ??
    (groups !== undefined
      ? groups.flatMap((group) => derivePaletteItems(group.items, group.label))
      : derivePaletteItems(items));

  const hideNav = hideNavOn?.includes(pathname) ?? false;
  const hasHeaderRow = Boolean(header) || showCommandPaletteTrigger;

  return (
    <div className="flex h-dvh bg-bg-app">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <div key={pathname} role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        Navigated to {pathname}
      </div>
      {hideNav ? null : (
        <Nav
          items={items}
          {...(groups !== undefined ? { groups } : {})}
          {...(groupStorageKey !== undefined ? { groupStorageKey } : {})}
          {...(groupExpansionReady !== undefined ? { groupExpansionReady } : {})}
          brand={brand}
          {...(title !== undefined ? { title } : {})}
          subtitle={subtitle}
          {...(user !== undefined ? { user } : {})}
          {...(userAvatar !== undefined ? { userAvatar } : {})}
          {...(onLogout !== undefined ? { onLogout } : {})}
          {...(footerLinks !== undefined ? { footerLinks } : {})}
          {...(storageKey !== undefined ? { storageKey } : {})}
          pathname={pathname}
          onNavigate={handleNavigate}
          linkComponent={router.Link}
        />
      )}
      <main
        ref={mainRef}
        id="main-content"
        className={`scrollbar-thin flex min-w-0 flex-1 flex-col overflow-y-auto ${hideNav ? '' : 'pt-12 sm:pt-0'}`}
      >
        {hasHeaderRow ? (
          <header className="flex h-16 shrink-0 items-center justify-end gap-2 border-b border-border/60 bg-bg-app/80 px-4 backdrop-blur-md">
            {header}
            {showCommandPaletteTrigger ? (
              <CommandPaletteTrigger onOpen={() => setPaletteOpen(true)} />
            ) : null}
          </header>
        ) : null}
        <ErrorBoundary>{children}</ErrorBoundary>
      </main>
      {renderPalette ? (
        renderPalette({ open: paletteOpen, onOpenChange: setPaletteOpen, onClose: closePalette })
      ) : (
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          items={commandItems}
          onNavigate={handleNavigate}
        />
      )}
      {toaster}
      {konamiBomb ? (
        <Suspense fallback={null}>
          <LazyKonamiBomb />
        </Suspense>
      ) : null}
    </div>
  );
}

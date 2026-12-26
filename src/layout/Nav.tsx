import {
  ChevronDown,
  LogOut,
  type LucideIcon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import {
  type ComponentType,
  type Dispatch,
  Fragment,
  type MouseEvent,
  type ReactNode,
  type SetStateAction,
  useCallback,
  useEffect,
  useId,
  useState,
} from 'react';
import {
  type RouterLinkComponent,
  type RouterLinkProps,
  useUiNavigate,
  useUiPathname,
  useUiRouter,
  useUiRouterHasProvider,
} from '../router';
import { DEFAULT_NAV_GROUP_STORAGE_KEY, type NavGroup, useNavGroupExpansion } from './navGroups';

export {
  activeNavGroupId,
  DEFAULT_NAV_GROUP_STORAGE_KEY,
  type NavGroup,
  type NavGroupExpansionOptions,
  parseExpandedGroups,
  serializeExpandedGroups,
  useNavGroupExpansion,
} from './navGroups';

type NavIcon = LucideIcon | ComponentType<{ className?: string; size?: number }>;

export interface NavSubItem {
  path: string;
  label: string;
  icon?: NavIcon;
}

export interface NavItem {
  path: string;
  label: string;
  icon: NavIcon;
  sub?: NavSubItem[];
  /** Optional section label rendered above the first item of a group. */
  group?: string;
}

export interface NavFooterLink {
  href: string;
  label: string;
  icon?: ReactNode;
  title?: string;
  /** Route through the UI adapter instead of opening a new browser tab. */
  internal?: boolean;
}

export interface NavState {
  collapsed: boolean;
  setCollapsed: Dispatch<SetStateAction<boolean>>;
  toggleCollapsed: () => void;
  mobileOpen: boolean;
  setMobileOpen: Dispatch<SetStateAction<boolean>>;
  closeMobile: () => void;
}

export const DEFAULT_NAV_STORAGE_KEY = 'ui-components:sidebar-collapsed';

/** Sidebar collapse (persisted) and mobile drawer state, usable independently. */
export function useNavState(storageKey: string = DEFAULT_NAV_STORAGE_KEY): NavState {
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

  const toggleCollapsed = useCallback(() => setCollapsed((c) => !c), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return {
    collapsed,
    setCollapsed,
    toggleCollapsed,
    mobileOpen,
    setMobileOpen,
    closeMobile,
  };
}

export interface NavProps {
  items?: NavItem[];
  /**
   * Collapsible nav sections. When provided, renders disclosure groups and
   * ignores the flat `items` list; when omitted, flat `items` render exactly
   * as before. Collapsed mode flattens group items without group toggles.
   */
  groups?: NavGroup[];
  /** localStorage key for expanded group ids. */
  groupStorageKey?: string;
  /**
   * False while role-dependent groups are still loading: stored expansion
   * state is neither pruned nor persisted until this becomes true.
   */
  groupExpansionReady?: boolean;
  brand?: ReactNode;
  title?: string;
  subtitle?: ReactNode;
  user?: string | null;
  userAvatar?: string;
  onLogout?: () => void;
  footerLinks?: NavFooterLink[];
  storageKey?: string;
  /** Explicit pathname; falls back to the router adapter's `usePathname`. */
  pathname?: string;
  /** Called instead of router navigation when a nav link is activated. */
  onNavigate?: (to: string) => void;
  /** Overrides the link component from the router adapter. */
  linkComponent?: RouterLinkComponent;
  /** Final say over how a nav link is rendered; receives the adapter link as fallback. */
  renderLink?: (props: RouterLinkProps, DefaultLink: RouterLinkComponent) => ReactNode;
}

const EMPTY_GROUPS: NavGroup[] = [];

export function Nav({
  items = [],
  groups,
  groupStorageKey = DEFAULT_NAV_GROUP_STORAGE_KEY,
  groupExpansionReady = true,
  brand,
  title = 'App',
  subtitle,
  user,
  userAvatar,
  onLogout,
  footerLinks,
  storageKey = DEFAULT_NAV_STORAGE_KEY,
  pathname,
  onNavigate,
  linkComponent,
  renderLink,
}: NavProps) {
  const router = useUiRouter();
  const adapterPathname = useUiPathname();
  const adapterNavigate = useUiNavigate();
  const hasProvider = useUiRouterHasProvider();
  // The hooks above are unconditional; props override their returned values.
  const currentPath = pathname ?? adapterPathname;
  const navigate = onNavigate ?? adapterNavigate;
  const LinkComponent = linkComponent ?? router.Link;
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen, closeMobile } =
    useNavState(storageKey);
  const { expanded: expandedGroups, toggleGroup } = useNavGroupExpansion(
    groups ?? EMPTY_GROUPS,
    currentPath,
    {
      // Flat nav has no groups to persist; never touch group storage for it.
      ready: groups !== undefined && groupExpansionReady,
      storageKey: groupStorageKey,
    },
  );

  const renderNavLink = useCallback(
    (props: RouterLinkProps) =>
      renderLink ? renderLink(props, LinkComponent) : <LinkComponent {...props} />,
    [renderLink, LinkComponent],
  );

  const handleLinkClick = useCallback(
    (to: string, event: MouseEvent<HTMLAnchorElement>) => {
      closeMobile();
      // Preserve normal anchor semantics for external URLs, modified clicks and
      // custom link components installed without a UI router provider.
      const external = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(to);
      const opensNewTarget = ['_blank', '_self', '_parent', '_top'].includes(
        event.currentTarget.target,
      );
      const modified =
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      const routeThroughAdapter = hasProvider || !linkComponent || Boolean(onNavigate);
      if (external || opensNewTarget || modified || event.defaultPrevented || !routeThroughAdapter)
        return;
      event.preventDefault();
      navigate(to);
    },
    [closeMobile, hasProvider, linkComponent, navigate, onNavigate],
  );

  const linkProps = (
    to: string,
    className: string,
    children: ReactNode,
    active = false,
    linkTitle?: string,
  ): RouterLinkProps => ({
    to,
    className,
    title: linkTitle,
    'aria-current': active ? 'page' : undefined,
    onClick: (event) => handleLinkClick(to, event),
    children,
  });

  const isActive = (itemPath: string) => currentPath === itemPath;
  const isSectionActive = (itemPath: string) =>
    isActive(itemPath) || currentPath.startsWith(`${itemPath}/`);
  const linkClass = (itemPath: string, active = isActive(itemPath)) =>
    [
      'flex h-8 items-center gap-3 rounded-md px-2.5 text-small transition-colors duration-fast max-sm:h-auto max-sm:min-h-11',
      'text-fg-muted hover:bg-bg-muted hover:text-fg',
      active && 'bg-accent-50 font-medium text-accent-700 dark:bg-accent-100/40',
      'focus-ring',
    ]
      .filter(Boolean)
      .join(' ');

  const renderItem = (item: NavItem, groupLabel?: ReactNode) => {
    const Icon = item.icon;
    const parentActive = item.sub
      ? isSectionActive(item.path) || item.sub.some((sub) => isSectionActive(sub.path))
      : isActive(item.path);
    return (
      <div key={item.path}>
        {groupLabel && !collapsed ? (
          <div className="px-2.5 pb-1 pt-2 text-caption font-medium uppercase tracking-caps text-fg-faint">
            {groupLabel}
          </div>
        ) : null}
        {renderNavLink(
          linkProps(
            item.path,
            linkClass(item.path, parentActive),
            <>
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {collapsed ? <span className="sr-only">{item.label}</span> : item.label}
            </>,
            parentActive,
            collapsed ? item.label : undefined,
          ),
        )}
        {item.sub && !collapsed && parentActive ? (
          <div className="ms-2 mt-1 flex flex-col gap-0.5 border-s border-border/60 ps-3">
            {item.sub.map((sub) => {
              const SubIcon = sub.icon;
              const subActive = isSectionActive(sub.path);
              return (
                <Fragment key={sub.path}>
                  {renderNavLink(
                    linkProps(
                      sub.path,
                      [
                        'focus-ring flex items-center gap-2 rounded-md px-2.5 py-1.5 text-small transition-colors duration-fast max-sm:min-h-11',
                        subActive
                          ? 'bg-accent-50 font-medium text-accent-700 dark:bg-accent-100/40'
                          : 'text-fg-faint hover:bg-bg-muted hover:text-fg',
                      ].join(' '),
                      <>
                        {SubIcon ? <SubIcon className="h-3.5 w-3.5 shrink-0" aria-hidden /> : null}
                        <span>{sub.label}</span>
                      </>,
                      subActive,
                    ),
                  )}
                </Fragment>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  };

  const sidebarContent = (
    <>
      <div
        className="flex h-16 shrink-0 items-center gap-2 border-b border-border/60 bg-bg-app/80 px-4 backdrop-blur-md"
        title={collapsed ? title : undefined}
      >
        {brand ? <span className="shrink-0">{brand}</span> : null}
        {!collapsed ? (
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-bold text-accent-700">{title}</span>
            {subtitle ? (
              <span className="truncate text-caption text-fg-faint">{subtitle}</span>
            ) : null}
          </div>
        ) : null}
      </div>

      <nav className="flex flex-col gap-1 px-2" aria-label="Main navigation">
        {groups !== undefined
          ? groups.map((group) => (
              <NavGroupSection
                key={group.id}
                group={group}
                collapsed={collapsed}
                expanded={expandedGroups}
                onToggleGroup={toggleGroup}
                renderItem={renderItem}
              />
            ))
          : items.map((item, index) =>
              renderItem(
                item,
                item.group && item.group !== items[index - 1]?.group ? item.group : null,
              ),
            )}
      </nav>

      <div className="flex-1" />

      {user && onLogout ? (
        <div className="px-2 pb-2">
          {collapsed ? (
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center rounded-md p-2 text-fg-subtle transition-colors duration-fast hover:bg-bg-muted"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-md bg-bg-muted px-3 py-2">
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt=""
                  className="h-6 w-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-100 text-xs font-medium text-accent-700">
                  {user.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="flex-1 truncate text-small text-fg-muted" title={user}>
                {user}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="rounded p-1 text-fg-subtle transition-colors duration-fast hover:bg-bg-surface hover:text-fg"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      ) : null}

      {footerLinks?.length ? (
        <div className="px-2 pb-2">
          {footerLinks.map((link) => {
            const content = (
              <>
                {link.icon ? <span className="shrink-0">{link.icon}</span> : null}
                {collapsed ? (
                  <span className="sr-only">{link.label}</span>
                ) : (
                  <span className="text-sm font-medium">{link.label}</span>
                )}
              </>
            );
            const className = [
              'flex items-center justify-center gap-2 rounded-md px-2.5 py-2 text-small text-fg-faint',
              'transition-colors duration-fast hover:text-fg',
              collapsed ? 'hover:bg-bg-muted' : 'bg-bg-muted hover:bg-bg-surface',
              'focus-ring',
            ].join(' ');
            const external = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link.href);
            const active = Boolean(link.internal) && !external && isSectionActive(link.href);
            return (
              <Fragment key={`${link.href}-${link.label}`}>
                {link.internal && !external ? (
                  renderNavLink(
                    linkProps(
                      link.href,
                      active
                        ? `${className} bg-accent-50 font-medium text-accent-700 dark:bg-accent-100/40`
                        : className,
                      content,
                      active,
                      link.title ?? (collapsed ? link.label : undefined),
                    ),
                  )
                ) : (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    title={link.title ?? (collapsed ? link.label : undefined)}
                    className={className}
                  >
                    {content}
                  </a>
                )}
              </Fragment>
            );
          })}
        </div>
      ) : null}

      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="m-2 hidden self-start rounded-md p-2 text-fg-subtle transition-colors duration-fast hover:bg-bg-muted sm:block"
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
        type="button"
        className="focus-ring fixed start-3 top-3 z-toast rounded-lg bg-bg-surface p-2 text-fg-muted shadow-sm sm:hidden"
        onClick={() => setMobileOpen((open) => !open)}
        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {mobileOpen ? (
        <div className="fixed inset-0 z-dropdown sm:hidden">
          <div
            className="absolute inset-0 bg-overlay-scrim/60"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <nav
            className="relative flex h-full w-60 flex-col border-e border-border bg-bg-surface"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-1 flex-col pt-14">{sidebarContent}</div>
          </nav>
        </div>
      ) : null}

      <aside
        className={`hidden shrink-0 flex-col border-e border-border bg-bg-surface transition-all duration-base sm:flex ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}

interface NavGroupSectionProps {
  group: NavGroup;
  collapsed: boolean;
  expanded: ReadonlySet<string>;
  onToggleGroup: (groupId: string) => void;
  renderItem: (item: NavItem) => ReactNode;
}

function NavGroupSection({
  group,
  collapsed,
  expanded,
  onToggleGroup,
  renderItem,
}: NavGroupSectionProps) {
  // One id scope per rendered section instance: the desktop aside and the open
  // mobile drawer each get distinct toggle/panel ids.
  const baseId = useId();
  if (collapsed) {
    // Collapsed mode shows every link icon-only, without group toggles/labels.
    return <>{group.items.map((item) => renderItem(item))}</>;
  }
  const toggleId = `${baseId}-toggle`;
  const panelId = `${baseId}-panel`;
  const isExpanded = expanded.has(group.id);
  return (
    <div>
      <button
        type="button"
        id={toggleId}
        aria-label={`${group.label} section`}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => onToggleGroup(group.id)}
        className="focus-ring flex w-full items-center gap-1.5 rounded-md px-2.5 pb-1 pt-2 text-left text-caption font-medium uppercase tracking-caps text-fg-faint transition-colors duration-fast hover:bg-bg-muted hover:text-fg max-sm:min-h-11"
      >
        <ChevronDown
          aria-hidden
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-fast motion-reduce:transition-none ${
            isExpanded ? '' : '-rotate-90'
          }`}
        />
        <span className="truncate">{group.label}</span>
      </button>
      <div id={panelId} hidden={!isExpanded} className="flex flex-col gap-1">
        {group.items.map((item) => renderItem(item))}
      </div>
    </div>
  );
}

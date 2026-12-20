import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { cn } from '../lib/cn';

export interface Tab {
  id: string;
  label: string;
  disabled?: boolean;
}

export type TabsVariant = 'underline' | 'segmented';
export type TabsOrientation = 'horizontal' | 'vertical';
export type TabsDir = 'ltr' | 'rtl';
export type TabsActivationMode = 'automatic' | 'manual';

export interface TabsProps {
  /** Convenience API: render the tablist from this array. Omit it to use the compound API. */
  tabs?: Tab[];
  /** Controlled active tab (both APIs). */
  activeTab?: string;
  onChange?: (id: string) => void;
  /** Initial tab for the uncontrolled compound API. */
  defaultActiveTab?: string;
  variant?: TabsVariant;
  label?: string;
  orientation?: TabsOrientation;
  dir?: TabsDir;
  /**
   * `automatic` (default) selects on arrow navigation. `manual` moves focus
   * only; Enter/Space/click activates the focused tab (APG both patterns).
   */
  activationMode?: TabsActivationMode;
  className?: string;
  /** Convenience API: panel content keyed by tab id, rendered under the tablist. */
  panels?: Partial<Record<string, ReactNode>>;
  children?: ReactNode;
}

interface TabsContextValue {
  baseId: string;
  activeTab: string;
  selectTab: (id: string) => void;
  variant: TabsVariant;
  orientation: TabsOrientation;
  dir: TabsDir;
  activationMode: TabsActivationMode;
  /** Id owning the roving tabindex: the focused tab in manual mode, else the active tab. */
  tabbableTabId: string;
  onTabFocus: (id: string) => void;
  /** Mounted tab ids, in render order. */
  tabIds: string[];
  /** Mounted panel ids. */
  panelIds: string[];
  registerTab: (id: string, disabled: boolean) => () => void;
  registerPanel: (id: string) => () => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(component: string): TabsContextValue {
  const context = useContext(TabsContext);
  if (!context) throw new Error(`<${component}> must be rendered inside <Tabs>.`);
  return context;
}

function resolveDir(dir?: TabsDir): TabsDir {
  if (dir) return dir;
  return typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr';
}

/** Index the arrow keys should move to, before skipping disabled tabs. */
function arrowTarget(key: string, index: number, count: number, dir: TabsDir): number | null {
  const rtl = dir === 'rtl';
  switch (key) {
    case 'ArrowRight':
      return (index + (rtl ? -1 : 1) + count) % count;
    case 'ArrowLeft':
      return (index + (rtl ? 1 : -1) + count) % count;
    // Up/Down keep their LTR meaning in RTL: Down is always "next".
    case 'ArrowDown':
      return (index + 1) % count;
    case 'ArrowUp':
      return (index - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

function firstEnabled(tabs: { disabled?: boolean }[], start: number, step: 1 | -1): number {
  let index = start;
  for (let attempt = 0; attempt < tabs.length; attempt += 1) {
    if (!tabs[index]?.disabled) return index;
    index = (index + step + tabs.length) % tabs.length;
  }
  return -1;
}

function handleTabKey(
  event: KeyboardEvent<HTMLButtonElement>,
  tabs: { id: string; disabled?: boolean }[],
  index: number,
  dir: TabsDir,
  orientation: TabsOrientation,
  manual: boolean,
  select: (id: string) => void,
  focus: (id: string) => void,
) {
  if (tabs.length === 0) return;
  // APG: horizontal tablists use Left/Right, vertical ones Up/Down.
  if (orientation === 'horizontal' && (event.key === 'ArrowUp' || event.key === 'ArrowDown'))
    return;
  if (orientation === 'vertical' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight'))
    return;
  const target = arrowTarget(event.key, index, tabs.length, dir);
  if (target === null) return;
  event.preventDefault();
  // Skip disabled tabs in the direction the key actually moved (RTL flips Left/Right).
  const rtl = dir === 'rtl';
  const forward =
    event.key === 'ArrowDown' ||
    event.key === 'Home' ||
    (event.key === 'ArrowRight' && !rtl) ||
    (event.key === 'ArrowLeft' && rtl);
  const step: 1 | -1 = forward ? 1 : -1;
  const resolved = firstEnabled(tabs, target, step);
  if (resolved < 0) return;
  const resolvedTab = tabs[resolved];
  if (!resolvedTab) return;
  if (!manual) select(resolvedTab.id);
  focus(resolvedTab.id);
}

function tabClassName(variant: TabsVariant, active: boolean, className?: string) {
  return cn(
    'focus-ring font-medium transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard',
    variant === 'segmented'
      ? cn(
          'rounded-md px-3 py-1.5 text-small',
          active
            ? 'bg-bg-surface text-fg shadow-xs'
            : 'text-fg-muted hover:bg-bg-surface/60 hover:text-fg',
        )
      : cn(
          '-mb-px border-b-2 px-3 py-2 text-small',
          active
            ? 'border-accent-500 text-accent-700'
            : 'border-transparent text-fg-muted hover:border-border-strong hover:text-fg',
        ),
    className,
  );
}

function tabListClassName(variant: TabsVariant, className?: string) {
  return cn(
    'flex items-center gap-1',
    variant === 'segmented'
      ? 'mb-4 inline-flex rounded-control bg-bg-muted p-0.5'
      : 'mb-4 border-b border-border',
    className,
  );
}

/**
 * Accessible tabs. The `tabs` array convenience API renders a tablist (and
 * optional panels); without it, `TabList`/`TabItem`/`TabPanel` compose the
 * compound API. Arrow keys honor RTL and orientation (Left/Right horizontal,
 * Up/Down vertical), Home/End jump to the edges, and the roving tabindex
 * follows the active tab (automatic activation) or the focused tab (manual).
 */
export function Tabs({
  tabs,
  activeTab,
  onChange,
  defaultActiveTab,
  variant = 'underline',
  label = 'Sections',
  orientation = 'horizontal',
  dir,
  activationMode = 'automatic',
  className = '',
  panels,
  children,
}: TabsProps) {
  const baseId = useId();
  const [uncontrolled, setUncontrolled] = useState(defaultActiveTab ?? tabs?.[0]?.id ?? '');
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [tabEntries, setTabEntries] = useState<{ id: string; disabled: boolean }[]>([]);
  const [panelIds, setPanelIds] = useState<string[]>([]);
  const firstEnabledId = tabEntries.find((entry) => !entry.disabled)?.id;
  const current = activeTab ?? (uncontrolled || firstEnabledId || '');
  const resolvedDir = resolveDir(dir);
  const [focusedTabId, setFocusedTabId] = useState<string | null>(null);
  const focusedIsMounted = tabs
    ? tabs.some((tab) => tab.id === focusedTabId)
    : tabEntries.some((entry) => entry.id === focusedTabId);
  const tabbableTabId =
    activationMode === 'manual' && focusedTabId && focusedIsMounted ? focusedTabId : current;
  const selectTab = useCallback(
    (id: string) => {
      setUncontrolled(id);
      onChange?.(id);
    },
    [onChange],
  );

  const registerTab = useCallback((id: string, disabled: boolean) => {
    setTabEntries((entries) => {
      const index = entries.findIndex((entry) => entry.id === id);
      if (index === -1) return [...entries, { id, disabled }];
      const entry = entries[index];
      if (!entry || entry.disabled === disabled) return entries;
      const next = [...entries];
      next[index] = { id, disabled };
      return next;
    });
    return () => setTabEntries((entries) => entries.filter((entry) => entry.id !== id));
  }, []);

  const registerPanel = useCallback((id: string) => {
    setPanelIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
    return () => setPanelIds((ids) => ids.filter((panelId) => panelId !== id));
  }, []);

  // Uncontrolled compound usage with no default: `current` above derives the
  // first enabled tab once entries register, so the tablist is reachable by
  // keyboard without firing onChange or syncing state in an effect.

  if (!tabs) {
    return (
      <TabsContext.Provider
        value={{
          baseId,
          activeTab: current,
          selectTab,
          variant,
          orientation,
          dir: resolvedDir,
          activationMode,
          tabbableTabId,
          onTabFocus: setFocusedTabId,
          tabIds: tabEntries.map((entry) => entry.id),
          panelIds,
          registerTab,
          registerPanel,
        }}
      >
        {children}
      </TabsContext.Provider>
    );
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        aria-orientation={orientation}
        data-variant={variant}
        className={tabListClassName(variant, className)}
      >
        {tabs.map((tab, index) => {
          const active = current === tab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-controls={panels ? `${baseId}-panel-${tab.id}` : undefined}
              aria-selected={active}
              disabled={tab.disabled}
              tabIndex={tab.id === tabbableTabId ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onFocus={() => setFocusedTabId(tab.id)}
              onKeyDown={(event) =>
                handleTabKey(
                  event,
                  tabs,
                  index,
                  resolvedDir,
                  orientation,
                  activationMode === 'manual',
                  selectTab,
                  (id) => tabRefs.current[id]?.focus(),
                )
              }
              className={tabClassName(variant, active)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {panels
        ? tabs.map((tab) => (
            <div
              key={tab.id}
              role="tabpanel"
              id={`${baseId}-panel-${tab.id}`}
              aria-labelledby={`${baseId}-tab-${tab.id}`}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: APG tabs pattern puts tabindex="0" on the tabpanel so keyboard and screen-reader users can move focus into the panel
              tabIndex={0}
              hidden={current !== tab.id}
            >
              {panels[tab.id]}
            </div>
          ))
        : null}
    </>
  );
}

export interface TabListProps {
  children: ReactNode;
  label?: string;
  variant?: TabsVariant;
  orientation?: TabsOrientation;
  className?: string;
}

export function TabList({
  children,
  label = 'Sections',
  variant,
  orientation,
  className,
}: TabListProps) {
  const context = useTabsContext('TabList');
  const resolvedVariant = variant ?? context.variant;
  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation={orientation ?? context.orientation}
      data-variant={resolvedVariant}
      className={tabListClassName(resolvedVariant, className)}
    >
      {children}
    </div>
  );
}

export interface TabItemProps {
  id: string;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function TabItem({ id, children, disabled = false, className }: TabItemProps) {
  const {
    activeTab,
    activationMode,
    baseId,
    dir,
    onTabFocus,
    orientation,
    panelIds,
    registerTab,
    selectTab,
    tabbableTabId,
    variant,
  } = useTabsContext('TabItem');
  const active = activeTab === id;

  useEffect(() => registerTab(id, disabled), [disabled, id, registerTab]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const list = event.currentTarget.closest('[role="tablist"]');
    const buttons = Array.from(list?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
    const tabs = buttons.map((button) => ({
      id: button.dataset.tabId ?? '',
      disabled: button.disabled,
    }));
    const index = buttons.indexOf(event.currentTarget);
    handleTabKey(
      event,
      tabs,
      index,
      dir,
      orientation,
      activationMode === 'manual',
      selectTab,
      (targetId) => {
        buttons.find((button) => button.dataset.tabId === targetId)?.focus();
      },
    );
  };

  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${id}`}
      data-tab-id={id}
      aria-controls={panelIds.includes(id) ? `${baseId}-panel-${id}` : undefined}
      aria-selected={active}
      disabled={disabled}
      tabIndex={id === tabbableTabId ? 0 : -1}
      onClick={() => {
        if (!disabled) selectTab(id);
      }}
      onFocus={() => onTabFocus(id)}
      onKeyDown={onKeyDown}
      className={tabClassName(variant, active, className)}
    >
      {children}
    </button>
  );
}

export interface TabPanelProps {
  id: string;
  children: ReactNode;
  className?: string;
  /** Keep the panel mounted (hidden) when it is not active. Defaults to true. */
  keepMounted?: boolean;
}

export function TabPanel({ id, children, className, keepMounted = true }: TabPanelProps) {
  const { activeTab, baseId, registerPanel, tabIds } = useTabsContext('TabPanel');
  const active = activeTab === id;

  useEffect(() => {
    if (!active && !keepMounted) return;
    return registerPanel(id);
  }, [active, id, keepMounted, registerPanel]);

  if (!active && !keepMounted) return null;
  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${id}`}
      aria-labelledby={tabIds.includes(id) ? `${baseId}-tab-${id}` : undefined}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: APG tabs pattern puts tabindex="0" on the tabpanel so keyboard and screen-reader users can move focus into the panel
      tabIndex={0}
      hidden={!active}
      className={className}
    >
      {children}
    </div>
  );
}

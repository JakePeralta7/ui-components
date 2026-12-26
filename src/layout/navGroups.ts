import type { LucideIcon } from 'lucide-react';
import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';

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

/** A collapsible sidebar section: the visible heading plus the links it owns. */
export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/** Versioned so a future nav shape can change without reading stale state. */
export const DEFAULT_NAV_GROUP_STORAGE_KEY = 'ui-components:nav-groups:v1';

/**
 * The group owning the current location. The longest matching item path wins,
 * so a `'/'` item never shadows a more specific route like `'/my-tasks'`.
 */
export function activeNavGroupId(groups: NavGroup[], pathname: string): string | null {
  let match: { groupId: string; length: number } | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      const prefix = item.path === '/' ? '/' : `${item.path.replace(/\/+$/, '')}/`;
      if (
        (pathname === item.path || pathname.startsWith(prefix)) &&
        (!match || item.path.length > match.length)
      ) {
        match = { groupId: group.id, length: item.path.length };
      }
    }
  }
  return match?.groupId ?? null;
}

/**
 * Reads persisted expanded-group ids. Returns null for a missing or malformed
 * value; non-string entries are dropped. When `knownIds` is given, ids outside
 * it are dropped too — callers omit it while role-dependent groups are still
 * loading so saved state is not pruned before those groups exist.
 */
export function parseExpandedGroups(
  raw: string | null,
  knownIds?: readonly string[],
): string[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return null;
    const known = knownIds ? new Set(knownIds) : null;
    const ids = value.filter(
      (entry): entry is string => typeof entry === 'string' && (known === null || known.has(entry)),
    );
    return [...new Set(ids)];
  } catch {
    return null;
  }
}

export function serializeExpandedGroups(ids: Iterable<string>): string {
  return JSON.stringify([...new Set(ids)].sort());
}

/** Safe localStorage read; returns null when storage is missing or unavailable. */
export function readStoredValue(key: string): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Safe localStorage write; storage can be unavailable (private mode, disabled cookies). */
export function writeStoredValue(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // Storage failure must never break the nav.
  }
}

function sameIds(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const id of a) {
    if (!b.has(id)) return false;
  }
  return true;
}

export interface NavGroupExpansionOptions {
  /**
   * False while auth/role data is still loading. Until it is true the hook
   * neither prunes stored ids nor persists, because role-dependent groups
   * (for example Administration) may not exist yet.
   */
  ready?: boolean;
  /** localStorage key for the expanded group ids. */
  storageKey?: string;
}

/**
 * Expanded/collapsed state for a grouped sidebar. First visit expands only
 * the active group; later visits restore the user's choices, and navigating
 * into a group always reveals it. Stored state is merged with (not replaced
 * by) the groups once they are known.
 */
export function useNavGroupExpansion(
  groups: NavGroup[],
  pathname: string,
  { ready = true, storageKey = DEFAULT_NAV_GROUP_STORAGE_KEY }: NavGroupExpansionOptions = {},
) {
  const groupIdsKey = JSON.stringify(groups.map((group) => group.id));
  const activeGroupId = activeNavGroupId(groups, pathname);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => {
    const stored = parseExpandedGroups(readStoredValue(storageKey));
    const initial = new Set(stored ?? []);
    // Only trust the current groups once role data is resolved; before that
    // a root '/' item could make its group active on an unrelated route.
    if (ready && activeGroupId) initial.add(activeGroupId);
    return initial;
  });

  // Runs before paint so a stored set that lacks the active group never
  // flashes collapsed. Re-runs on every pathname change, which also reopens
  // the group when navigating within it after a deliberate collapse.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is intentional -- every navigation should reveal the group owning the new route, even within the same group.
  useLayoutEffect(() => {
    if (!ready) return;
    const known = new Set(JSON.parse(groupIdsKey) as string[]);
    setExpanded((current) => {
      const next = new Set<string>();
      for (const id of current) {
        if (known.has(id)) next.add(id);
      }
      if (activeGroupId) next.add(activeGroupId);
      return sameIds(current, next) ? current : next;
    });
  }, [ready, activeGroupId, pathname, groupIdsKey]);

  // Never write while groups are still loading: that would erase a saved
  // expansion for a role-dependent group before the role is known.
  useEffect(() => {
    if (!ready) return;
    const known = new Set(JSON.parse(groupIdsKey) as string[]);
    writeStoredValue(
      storageKey,
      serializeExpandedGroups([...expanded].filter((id) => known.has(id))),
    );
  }, [expanded, ready, groupIdsKey, storageKey]);

  const toggleGroup = useCallback((groupId: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }, []);

  return { expanded, toggleGroup, activeGroupId };
}

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { type LucideIcon, Search, SearchX } from 'lucide-react';
import type { ComponentType, KeyboardEvent, ReactNode } from 'react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button';

export interface PaletteItem {
  to: string;
  label: string;
  icon: LucideIcon | ComponentType<{ size?: number }>;
  parentLabel?: string;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: PaletteItem[];
  onNavigate: (to: string) => void;
}

/** PageUp/PageDown jump size, in results. */
const PAGE_SIZE = 10;

/** Local keycap for the footer hints; the library has no Kbd primitive. */
function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-border bg-bg-inset px-1 font-sans text-caption font-medium text-fg-muted">
      {children}
    </kbd>
  );
}

/** Apple platforms advertise ⌘K; Windows/Linux advertise Ctrl K. */
function shortcutHint(): string {
  // Unknown platforms (SSR, jsdom, stripped user agents) keep the historical
  // ⌘K hint rather than guessing.
  if (typeof navigator === 'undefined') return '⌘K';
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? nav.platform ?? '';
  if (!platform) return '⌘K';
  return /mac|iphone|ipad|ipod/i.test(platform) ? '⌘K' : 'Ctrl K';
}

export function CommandPalette({ open, onOpenChange, items, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const generatedId = useId();
  const inputId = `${generatedId}-input`;
  const listId = `${generatedId}-listbox`;
  const optionId = (index: number) => `${listId}-option-${index}`;

  const filtered = items.filter((item) => {
    const search = `${item.parentLabel ?? ''} ${item.label}`.toLowerCase();
    return search.includes(query.toLowerCase());
  });
  const safeIndex = filtered.length ? Math.min(selectedIndex, filtered.length - 1) : -1;
  const activeOptionId = safeIndex >= 0 ? optionId(safeIndex) : undefined;

  // Group results by their parent label, keeping first-appearance order for
  // the groups and the original order inside each group. The flattened index
  // is what the combobox selection and aria-activedescendant refer to.
  const groups: { key: string; label: string; entries: { item: PaletteItem; index: number }[] }[] =
    [];
  const groupIndex = new Map<string, number>();
  let nextIndex = 0;
  for (const item of filtered) {
    const key = item.parentLabel ?? '';
    const existing = groupIndex.get(key);
    let group = existing === undefined ? undefined : groups[existing];
    if (!group) {
      group = { key, label: key, entries: [] };
      groups.push(group);
      groupIndex.set(key, groups.length - 1);
    }
    group.entries.push({ item, index: nextIndex });
    nextIndex += 1;
  }

  // Reset the search whenever the palette (re)opens. Adjusting state during
  // render (React's recommended pattern for prop-change resets) avoids an
  // effect-driven extra commit while the dialog is opening.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }

  // Keep the active option visible when PageUp/PageDown move it off-screen.
  useEffect(() => {
    if (!open || !activeOptionId) return;
    document.getElementById(activeOptionId)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeOptionId, open]);

  const handleNavigate = useCallback(
    (to: string) => {
      onNavigate(to);
      onOpenChange(false);
    },
    [onNavigate, onOpenChange],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (filtered.length === 0) return;
      const last = filtered.length - 1;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((safeIndex + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((safeIndex - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setSelectedIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setSelectedIndex(last);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        setSelectedIndex(Math.min(safeIndex + PAGE_SIZE, last));
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        setSelectedIndex(Math.max(safeIndex - PAGE_SIZE, 0));
      } else if (e.key === 'Enter' && filtered[safeIndex]) {
        e.preventDefault();
        handleNavigate(filtered[safeIndex].to);
      }
    },
    [filtered, safeIndex, handleNavigate],
  );

  const handleClearSearch = useCallback(() => {
    setQuery('');
    setSelectedIndex(0);
    inputRef.current?.focus();
  }, []);

  const handleOpenAutoFocus = useCallback((event: Event) => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    event.preventDefault();
    inputRef.current?.focus();
  }, []);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    const opener = restoreFocusRef.current;
    if (opener && document.contains(opener)) {
      event.preventDefault();
      opener.focus();
    }
    restoreFocusRef.current = null;
  }, []);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-overlay bg-overlay-scrim/40 backdrop-blur-md data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:ease-exit data-[state=open]:animate-in data-[state=open]:ease-enter data-[state=open]:fade-in-0 dark:bg-overlay-scrim/60" />
        <DialogPrimitive.Content
          aria-modal="true"
          aria-describedby={undefined}
          onOpenAutoFocus={handleOpenAutoFocus}
          onCloseAutoFocus={handleCloseAutoFocus}
          className="fixed inset-x-0 top-palette z-modal mx-auto flex w-11/12 max-w-2xl flex-col overflow-hidden rounded-overlay border border-border/70 bg-bg-surface text-fg shadow-overlay focus:outline-hidden data-[state=closed]:animate-out data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:ease-enter data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <div role="status" aria-live="polite" className="sr-only">
            {filtered.length === 0
              ? 'No results found'
              : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'} found`}
          </div>
          <div className="relative flex h-14 shrink-0 items-center border-b border-border/70 transition-colors focus-within:border-accent-500/50">
            <Search
              size={16}
              aria-hidden
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-fg-subtle"
            />
            <input
              ref={inputRef}
              id={inputId}
              type="search"
              autoComplete="off"
              role="combobox"
              aria-label="Search commands"
              aria-haspopup="listbox"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls={listId}
              aria-activedescendant={activeOptionId}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Go to..."
              className="h-full w-full border-none bg-transparent pe-4 ps-9 text-body text-fg caret-accent-500 placeholder:text-fg-faint focus:outline-hidden"
            />
          </div>

          {filtered.length > 0 ? (
            <div
              id={listId}
              role="listbox"
              aria-label="Commands"
              className="scrollbar-thin max-h-80 overflow-y-auto py-1.5"
            >
              {groups.map((group) => (
                <div key={group.key} role="presentation">
                  {group.label ? (
                    <div
                      aria-hidden="true"
                      className="px-4 pb-1 pt-2 text-caption uppercase tracking-caps text-fg-faint"
                    >
                      {group.label}
                    </div>
                  ) : null}
                  {group.entries.map(({ item, index }) => {
                    const Icon = item.icon;
                    const isSelected = index === safeIndex;
                    return (
                      <div
                        key={`${group.key}-${item.to}-${item.label}`}
                        id={optionId(index)}
                        role="option"
                        aria-selected={isSelected}
                        tabIndex={-1}
                        onMouseEnter={() => setSelectedIndex(index)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleNavigate(item.to);
                        }}
                        className={`relative mx-2 flex h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors ${
                          isSelected
                            ? 'bg-accent-50 text-accent-700'
                            : 'text-fg-muted hover:bg-bg-muted/70 hover:text-fg'
                        }`}
                      >
                        {isSelected ? (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-accent-500"
                          />
                        ) : null}
                        <Icon
                          size={16}
                          className={`shrink-0 ${isSelected ? 'text-accent-600' : 'text-fg-muted'}`}
                        />
                        {item.parentLabel ? (
                          <span className="sr-only">{item.parentLabel}→</span>
                        ) : null}
                        <span className="truncate">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div id={listId} className="flex flex-col items-center px-6 py-10 text-center">
              <SearchX size={24} aria-hidden className="text-fg-subtle" />
              <p className="mt-2 text-sm font-medium text-fg">No commands found</p>
              <p className="mt-1 text-caption text-fg-muted">
                {query ? 'Try a different search term.' : 'There are no commands to show.'}
              </p>
              {query ? (
                <Button variant="ghost" size="sm" onClick={handleClearSearch} className="mt-3">
                  Clear search
                </Button>
              ) : null}
            </div>
          )}

          <div className="flex h-9 shrink-0 items-center justify-between border-t border-border/60 bg-bg-muted/30 px-3 text-caption text-fg-faint">
            <div className="flex items-center gap-3">
              {filtered.length > 0 ? (
                <>
                  <span className="flex items-center gap-1">
                    <Kbd>↑</Kbd>
                    <Kbd>↓</Kbd> Navigate
                  </span>
                  <span className="flex items-center gap-1">
                    <Kbd>↵</Kbd> Open
                  </span>
                </>
              ) : null}
            </div>
            <span className="flex items-center gap-1">
              <Kbd>Esc</Kbd> Close
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Visible trigger for the command palette with its keyboard shortcut hint.
 * Pair with `CommandPalette` (or AppLayout's `showCommandPaletteTrigger`):
 * the palette opens on Control/Cmd+K, so the hint advertises that shortcut
 * instead of leaving it discoverable only by accident.
 */
export interface CommandPaletteTriggerProps {
  onOpen: () => void;
  /** Visible label for the trigger. Default: `"Search"`. */
  label?: string;
  /** Visible shortcut hint rendered after the label. Default: platform-aware `Ctrl K`/`⌘K`. */
  shortcutLabel?: string;
  className?: string;
}

export function CommandPaletteTrigger({
  onOpen,
  label = 'Search',
  shortcutLabel,
  className = '',
}: CommandPaletteTriggerProps) {
  return (
    <Button
      variant="secondary"
      onClick={onOpen}
      aria-keyshortcuts="Control+K Meta+K"
      aria-haspopup="dialog"
      className={className}
      startIcon={<Search size={16} aria-hidden />}
    >
      <span>{label}</span>
      <Kbd>{shortcutLabel ?? shortcutHint()}</Kbd>
      <span className="sr-only"> (Control or Command K)</span>
    </Button>
  );
}

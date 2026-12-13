import * as DialogPrimitive from '@radix-ui/react-dialog';
import { type LucideIcon, Search } from 'lucide-react';
import type { ComponentType, KeyboardEvent } from 'react';
import { useCallback, useId, useRef, useState } from 'react';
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
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setSelectedIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setSelectedIndex(filtered.length - 1);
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
        <DialogPrimitive.Overlay className="fixed inset-0 z-dropdown bg-overlay-scrim/60" />
        <DialogPrimitive.Content
          aria-modal="true"
          aria-describedby={undefined}
          onOpenAutoFocus={handleOpenAutoFocus}
          onCloseAutoFocus={handleCloseAutoFocus}
          className="fixed left-1/2 top-palette z-modal w-11/12 max-w-xl -translate-x-1/2 rounded-lg border border-border bg-bg-surface shadow-lg focus:outline-none" /* ui-token-allow: outline-none */
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <div role="status" aria-live="polite" className="sr-only">
            {filtered.length === 0
              ? 'No results found'
              : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'} found`}
          </div>
          <div className="flex items-center border-b border-border px-4">
            <div className="relative w-full">
              <Search
                size={18}
                aria-hidden
                className="pointer-events-none absolute start-0 top-1/2 -translate-y-1/2 text-fg-muted"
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
                aria-controls={filtered.length > 0 ? listId : undefined}
                aria-activedescendant={activeOptionId}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Go to..."
                className="h-12 w-full border-none bg-transparent ps-8 text-fg placeholder:text-fg-faint focus-ring"
              />
            </div>
          </div>

          {filtered.length > 0 ? (
            <div className="border-t border-border pb-2 pt-1">
              <div
                id={listId}
                role="listbox"
                aria-label="Commands"
                className="max-h-80 overflow-y-auto"
              >
                {filtered.map((item, index) => {
                  const Icon = item.icon;
                  const isSelected = index === safeIndex;
                  return (
                    <div
                      key={`${item.parentLabel ?? ''}-${item.label}`}
                      id={optionId(index)}
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={-1}
                      onMouseEnter={() => setSelectedIndex(index)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleNavigate(item.to);
                      }}
                      className={`mx-2 flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm ${
                        isSelected
                          ? 'bg-accent-50 text-accent-700'
                          : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
                      }`}
                    >
                      <Icon size={18} className="shrink-0" />
                      {item.parentLabel ? (
                        <>
                          <span className="text-fg-muted">{item.parentLabel}</span>
                          <span className="mx-1 text-fg-muted">&rarr;</span>
                        </>
                      ) : null}
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {filtered.length === 0 && query ? (
            <div className="border-t border-border px-6 py-8 text-center text-sm text-fg-muted">
              <p>No results found.</p>
              <button
                type="button"
                onClick={handleClearSearch}
                className="focus-ring mt-3 rounded-md px-3 py-2 text-sm text-accent-700 hover:bg-bg-muted hover:text-fg"
              >
                Clear search
              </button>
            </div>
          ) : null}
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
  /** Visible shortcut hint rendered after the label. Default: `"⌘K"`. */
  shortcutLabel?: string;
  className?: string;
}

export function CommandPaletteTrigger({
  onOpen,
  label = 'Search',
  shortcutLabel = '⌘K',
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
      <kbd className="rounded border border-border bg-bg-muted px-1.5 py-0.5 text-xs text-fg-muted">
        {shortcutLabel}
      </kbd>
      <span className="sr-only"> (Control or Command K)</span>
    </Button>
  );
}

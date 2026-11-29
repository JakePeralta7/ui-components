import * as DialogPrimitive from '@radix-ui/react-dialog';
import { type LucideIcon, Search } from 'lucide-react';
import type { ComponentType, KeyboardEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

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
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const filtered = items.filter((item) => {
    const search = `${item.parentLabel ?? ''} ${item.label}`.toLowerCase();
    return search.includes(query.toLowerCase());
  });

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
  }, [open]);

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
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        handleNavigate(filtered[selectedIndex].to);
      }
    },
    [filtered, selectedIndex, handleNavigate],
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
          className="fixed left-1/2 top-palette z-modal w-11/12 max-w-xl -translate-x-1/2 rounded-lg border border-border bg-bg-surface shadow-lg focus:outline-none"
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
                className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-fg-muted"
              />
              <input
                ref={inputRef}
                type="search"
                autoComplete="off"
                aria-label="Search commands"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Go to..."
                className="h-12 w-full border-none bg-transparent pl-8 text-fg placeholder:text-fg-subtle focus-ring"
              />
            </div>
          </div>

          {filtered.length > 0 ? (
            <div className="border-t border-border pb-2 pt-1">
              <div role="listbox" className="max-h-80 overflow-y-auto">
                {filtered.map((item, index) => {
                  const Icon = item.icon;
                  const isSelected = index === selectedIndex;
                  return (
                    <div
                      key={`${item.parentLabel ?? ''}-${item.label}`}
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

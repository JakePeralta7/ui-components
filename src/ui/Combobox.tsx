import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '../lib/cn';

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: ReactNode;
}

interface ComboboxBaseProps {
  options: ComboboxOption[];
  placeholder?: string;
  label?: string;
  searchable?: boolean;
  disabled?: boolean;
  emptyMessage?: string;
  className?: string;
  /** Accessible name when `label` is not rendered. */
  'aria-label'?: string;
}

export interface SingleComboboxProps extends ComboboxBaseProps {
  multiple?: false;
  value?: string;
  onChange?: (value: string) => void;
}

export interface MultiComboboxProps extends ComboboxBaseProps {
  multiple: true;
  value?: string[];
  onChange?: (value: string[]) => void;
}

export type ComboboxProps = SingleComboboxProps | MultiComboboxProps;

function filterOptions(options: ComboboxOption[], query: string): ComboboxOption[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return options;
  return options.filter((option) =>
    `${option.label} ${option.description ?? ''}`.toLowerCase().includes(needle),
  );
}

/** First enabled option reachable from `from`, walking `step` with wrap-around. */
function firstEnabledIndex(options: ComboboxOption[], from = 0, step: 1 | -1 = 1): number {
  if (options.length === 0) return -1;
  let index = from;
  for (let attempt = 0; attempt < options.length; attempt += 1) {
    if (!options[index]?.disabled) return index;
    index = (index + step + options.length) % options.length;
  }
  return -1;
}

/**
 * Searchable single/multi select with listbox semantics and full keyboard
 * navigation. Suitable for domain pickers such as Ampy3's target selector.
 *
 * APG listbox/combobox model: the focused element is always the combobox (the
 * filter input while searchable, otherwise the trigger) and the active option
 * is exposed with `aria-activedescendant`; options never take focus. Down/Up
 * open the popup at the first/last enabled option and then move the active
 * option, Home/End jump to the edges, Enter selects, Escape closes and restores
 * trigger focus, Tab closes, and Backspace/Delete removes the last selected
 * value.
 *
 * Known gaps:
 * - Home/End move the active option instead of the text caret in the filter
 *   input (listbox semantics win over editable-combobox caret semantics).
 * - The filter input is named "Filter options"; the field label is carried by
 *   the trigger, not the input.
 * - The filter input exists only while the popup is open, so typing on the
 *   closed trigger does not start a search.
 * - Chip remove buttons are keyboard reachable, but arrow keys do not move
 *   between chips; Backspace/Delete on the trigger removes the last selected
 *   value, which may not be the last chip because chips render in options order.
 * - The active option is tracked by index, so reordering `options` while the
 *   popup is open can move the highlight to a different option.
 */
export function Combobox(props: ComboboxProps) {
  const {
    options,
    placeholder = 'Select…',
    label,
    searchable = true,
    disabled = false,
    emptyMessage = 'No matches',
    className = '',
    multiple,
    'aria-label': ariaLabel,
  } = props;
  const [internalSingle, setInternalSingle] = useState('');
  const [internalMulti, setInternalMulti] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const typeAheadRef = useRef('');
  const typeAheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generatedId = useId();
  const listId = `${generatedId}-listbox`;
  const labelId = `${generatedId}-label`;
  const optionId = (index: number) => `${listId}-option-${index}`;

  const selectedValues = useMemo(() => {
    if (multiple) return Array.isArray(props.value) ? props.value : internalMulti;
    if (typeof props.value === 'string') return [props.value];
    return internalSingle ? [internalSingle] : [];
  }, [internalMulti, internalSingle, multiple, props.value]);

  const filtered = useMemo(() => filterOptions(options, query), [options, query]);

  // Close resets the transient filter so reopening never shows a stale,
  // hidden query that filters the list down to nothing.
  const closePopup = useCallback((focusTrigger = false) => {
    setOpen(false);
    setQuery('');
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closePopup();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, closePopup]);

  useEffect(() => {
    if (!open) return;
    if (searchable) inputRef.current?.focus();
    else triggerRef.current?.focus();
  }, [open, searchable]);

  const commit = useCallback(
    (next: string[]) => {
      if (multiple) {
        setInternalMulti(next);
        (props.onChange as ((value: string[]) => void) | undefined)?.(next);
      } else {
        const nextSingle = next[next.length - 1] ?? '';
        setInternalSingle(nextSingle);
        (props.onChange as ((value: string) => void) | undefined)?.(nextSingle);
        closePopup(true);
      }
    },
    [closePopup, multiple, props.onChange],
  );

  const toggleOption = useCallback(
    (option: ComboboxOption) => {
      if (option.disabled) return;
      if (!multiple) {
        commit([option.value]);
        return;
      }
      commit(
        selectedValues.includes(option.value)
          ? selectedValues.filter((value) => value !== option.value)
          : [...selectedValues, option.value],
      );
    },
    [commit, multiple, selectedValues],
  );

  const moveActive = useCallback(
    (delta: number) => {
      if (filtered.length === 0) return;
      setActiveIndex((index) => {
        let next = index;
        for (let attempt = 0; attempt < filtered.length; attempt += 1) {
          next = (next + delta + filtered.length) % filtered.length;
          if (!filtered[next]?.disabled) return next;
        }
        return index;
      });
    },
    [filtered],
  );

  const moveActiveToEdge = useCallback(
    (edge: 'first' | 'last') => {
      if (filtered.length === 0) return;
      const indices =
        edge === 'first'
          ? filtered.map((_, index) => index)
          : filtered.map((_, index) => filtered.length - 1 - index);
      const target = indices.find((index) => !filtered[index]?.disabled);
      if (target !== undefined) setActiveIndex(target);
    },
    [filtered],
  );

  // Clamp the highlight when the filtered list shrinks so every consumer
  // (render, aria-activedescendant and Enter) agrees on the same option.
  const safeIndex = filtered.length ? Math.min(activeIndex, filtered.length - 1) : -1;

  const openWithActive = useCallback(
    (edge: 'first' | 'last') => {
      const target =
        edge === 'first'
          ? firstEnabledIndex(filtered)
          : firstEnabledIndex(filtered, filtered.length - 1, -1);
      setActiveIndex(target === -1 ? 0 : target);
      setOpen(true);
    },
    [filtered],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      // Key events from nested chip remove buttons must not drive the
      // combobox; each chip handles its own keys.
      if (event.target !== event.currentTarget) return;
      if (
        multiple &&
        (event.key === 'Backspace' || event.key === 'Delete') &&
        (!searchable || query === '') &&
        selectedValues.length > 0
      ) {
        // Keyboard removal for the selected chip values.
        event.preventDefault();
        commit(selectedValues.slice(0, -1));
        return;
      }
      if (
        !searchable &&
        event.key.length === 1 &&
        event.key !== ' ' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        // APG type-ahead for listboxes: jump to the next option whose label
        // starts with the buffered keys (buffer resets after 500ms idle).
        // It also works while closed, opening the popup on the first key.
        event.preventDefault();
        const wasOpen = open;
        if (!wasOpen) setOpen(true);
        typeAheadRef.current += event.key.toLowerCase();
        if (typeAheadTimerRef.current) clearTimeout(typeAheadTimerRef.current);
        typeAheadTimerRef.current = setTimeout(() => {
          typeAheadRef.current = '';
        }, 500);
        const needle = typeAheadRef.current;
        const start = wasOpen ? safeIndex + 1 : 0;
        for (let attempt = 0; attempt < filtered.length; attempt += 1) {
          const index = (start + attempt) % filtered.length;
          const option = filtered[index];
          if (!option) continue;
          if (!option.disabled && option.label.toLowerCase().startsWith(needle)) {
            setActiveIndex(index);
            break;
          }
        }
        return;
      }
      if (!open) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
          event.preventDefault();
          openWithActive(event.key === 'ArrowUp' ? 'last' : 'first');
        }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closePopup(true);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        moveActive(event.key === 'ArrowDown' ? 1 : -1);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        moveActiveToEdge(event.key === 'Home' ? 'first' : 'last');
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const option = filtered[safeIndex];
        if (option) toggleOption(option);
      } else if (event.key === 'Tab') {
        closePopup();
      }
    },
    [
      closePopup,
      commit,
      disabled,
      filtered,
      moveActive,
      moveActiveToEdge,
      multiple,
      open,
      openWithActive,
      query,
      safeIndex,
      searchable,
      selectedValues,
      toggleOption,
    ],
  );

  const selectedOptions = options.filter((option) => selectedValues.includes(option.value));
  const activeOptionId = safeIndex >= 0 ? optionId(safeIndex) : undefined;

  const triggerClassName = cn(
    'focus-ring flex min-h-9 w-full items-center justify-between gap-2 rounded-control border border-control bg-bg-surface px-3 py-1.5 text-start text-fg',
    disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-bg-muted',
  );
  const triggerContent = (
    <>
      <span className="pointer-events-none flex min-w-0 flex-wrap items-center gap-1">
        {selectedOptions.length === 0 ? (
          <span className="text-fg-faint">{placeholder}</span>
        ) : multiple ? (
          selectedOptions.map((option) => (
            <span
              key={option.value}
              className="pointer-events-auto relative z-10 inline-flex cursor-default items-center gap-1 rounded-md bg-bg-muted px-2 py-0.5 text-caption text-fg" /* ui-token-allow: numeric-z */
            >
              {option.label}
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${option.label}`}
                onClick={(event) => {
                  event.stopPropagation();
                  toggleOption(option);
                  // The chip unmounts on removal; keep focus in the combobox.
                  const focusTarget = open
                    ? (inputRef.current ?? triggerRef.current)
                    : triggerRef.current;
                  focusTarget?.focus();
                }}
                onKeyDown={(event) => {
                  // Keep chip keys from driving the combobox overlay and give
                  // the chip an Escape exit.
                  event.stopPropagation();
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    closePopup(true);
                  }
                }}
                className="focus-ring rounded-sm disabled:pointer-events-none disabled:opacity-50"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </span>
          ))
        ) : (
          <span className="truncate">{selectedOptions[0]?.label}</span>
        )}
      </span>
      <ChevronDown
        className={cn(
          'pointer-events-none h-4 w-4 shrink-0 text-fg-muted transition-transform duration-fast',
          open && 'rotate-180',
        )}
        aria-hidden
      />
    </>
  );

  return (
    <div ref={rootRef} className={cn('relative text-small', className)}>
      {label ? (
        <span id={labelId} className="mb-1 block text-label font-medium text-fg-muted">
          {label}
        </span>
      ) : null}
      {/* Searchable: the filter input carries role="combobox" while open (APG
          editable combobox) and this trigger carries the button role.
          Non-searchable: the trigger itself is the select-only combobox.
          The trigger is an empty overlay rather than the visual surface so the
          per-chip remove buttons are siblings, not nested interactive
          descendants (axe `nested-interactive`). Visual text ignores pointer
          events so clicks fall through to the overlay; chips re-enable pointer
          events and are raised above the overlay so their remove buttons win
          hit-testing. */}
      <div className={cn(triggerClassName, 'relative')}>
        {searchable ? (
          <button
            ref={(node) => {
              triggerRef.current = node;
            }}
            type="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled || undefined}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-labelledby={label ? labelId : undefined}
            aria-label={!label ? (ariaLabel ?? placeholder) : undefined}
            onClick={() => {
              if (disabled) return;
              if (open) closePopup();
              else openWithActive('first');
            }}
            onKeyDown={onKeyDown}
            className="focus-ring absolute inset-0 rounded-control"
          />
        ) : (
          <div
            ref={(node) => {
              triggerRef.current = node;
            }}
            role="combobox"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled || undefined}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={open ? activeOptionId : undefined}
            aria-labelledby={label ? labelId : undefined}
            aria-label={!label ? (ariaLabel ?? placeholder) : undefined}
            onClick={() => {
              if (disabled) return;
              if (open) closePopup();
              else openWithActive('first');
            }}
            onKeyDown={onKeyDown}
            className="focus-ring absolute inset-0 rounded-control"
          />
        )}
        {triggerContent}
      </div>

      {open ? (
        <div className="absolute left-0 right-0 top-full z-dropdown mt-1 overflow-hidden rounded-overlay border border-border/70 bg-bg-surface shadow-overlay">
          <span role="status" aria-live="polite" className="sr-only">
            {filtered.length === 0
              ? 'No results found'
              : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'} found`}
          </span>
          {searchable ? (
            <div className="relative flex items-center gap-2 border-b border-border/60 px-2.5 py-2">
              <Search
                className="pointer-events-none absolute start-3 h-4 w-4 shrink-0 text-fg-muted"
                aria-hidden
              />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  const nextQuery = event.target.value;
                  setQuery(nextQuery);
                  const nextActive = firstEnabledIndex(filterOptions(options, nextQuery));
                  setActiveIndex(nextActive === -1 ? 0 : nextActive);
                }}
                onKeyDown={onKeyDown}
                placeholder="Filter…"
                role="combobox"
                aria-label="Filter options"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-autocomplete="list"
                aria-controls={listId}
                aria-activedescendant={activeOptionId}
                className="w-full bg-transparent ps-6 text-small text-fg placeholder:text-fg-faint focus-ring"
              />
            </div>
          ) : null}
          <div
            id={listId}
            role="listbox"
            aria-multiselectable={multiple || undefined}
            aria-labelledby={label ? labelId : undefined}
            aria-label={!label ? (ariaLabel ?? 'Options') : undefined}
            className="scrollbar-thin max-h-60 overflow-y-auto p-1"
          >
            {filtered.map((option, index) => {
              const selected = selectedValues.includes(option.value);
              return (
                // biome-ignore lint/a11y/useKeyWithClickEvents: options never take focus; the combobox input drives activation through aria-activedescendant
                <div
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  tabIndex={-1}
                  aria-selected={selected}
                  aria-disabled={option.disabled || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => {
                    if (!option.disabled) setActiveIndex(index);
                  }}
                  onClick={() => toggleOption(option)}
                  className={cn(
                    'flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-small',
                    index === safeIndex ? 'bg-bg-muted text-fg' : 'text-fg-muted',
                    option.disabled && 'pointer-events-none opacity-50',
                  )}
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                    {selected ? <Check className="h-4 w-4 text-accent-500" aria-hidden /> : null}
                  </span>
                  {option.icon ? <span className="shrink-0">{option.icon}</span> : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{option.label}</span>
                    {option.description ? (
                      <span className="block truncate text-caption text-fg-faint">
                        {option.description}
                      </span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-center text-small text-fg-muted">{emptyMessage}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Alias for callers migrating from an app-local target multi-select. */
export const MultiSelect = Combobox;
export type MultiSelectProps = MultiComboboxProps;

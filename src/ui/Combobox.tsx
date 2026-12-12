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

/**
 * Searchable single/multi select with listbox semantics and full keyboard
 * navigation. Suitable for domain pickers such as Ampy3's target selector.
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

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) =>
      `${option.label} ${option.description ?? ''}`.toLowerCase().includes(needle),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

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
        setOpen(false);
        triggerRef.current?.focus();
      }
    },
    [multiple, props.onChange],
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

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      if (!open) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
          event.preventDefault();
          setOpen(true);
        }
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
        event.preventDefault();
        typeAheadRef.current += event.key.toLowerCase();
        if (typeAheadTimerRef.current) clearTimeout(typeAheadTimerRef.current);
        typeAheadTimerRef.current = setTimeout(() => {
          typeAheadRef.current = '';
        }, 500);
        const needle = typeAheadRef.current;
        const start = safeIndex + 1;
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
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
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
        setOpen(false);
      }
    },
    [disabled, filtered, moveActive, moveActiveToEdge, open, safeIndex, searchable, toggleOption],
  );

  const selectedOptions = options.filter((option) => selectedValues.includes(option.value));
  const activeOptionId = safeIndex >= 0 ? optionId(safeIndex) : undefined;

  const triggerClassName = cn(
    'focus-ring flex min-h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-bg-surface px-3 py-1.5 text-start text-fg',
    disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-bg-muted',
  );
  const triggerContent = (
    <>
      <span className="flex min-w-0 flex-wrap items-center gap-1">
        {selectedOptions.length === 0 ? (
          <span className="text-fg-faint">{placeholder}</span>
        ) : multiple ? (
          selectedOptions.map((option) => (
            <span
              key={option.value}
              className="inline-flex items-center gap-1 rounded-sm bg-bg-muted px-2 py-0.5 text-caption text-fg"
            >
              {option.label}
              <button
                type="button"
                tabIndex={-1}
                aria-label={`Remove ${option.label}`}
                onClick={(event) => {
                  event.stopPropagation();
                  toggleOption(option);
                }}
                className="focus-ring rounded-sm"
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
          'h-4 w-4 shrink-0 text-fg-muted transition-transform duration-fast',
          open && 'rotate-180',
        )}
        aria-hidden
      />
    </>
  );

  return (
    <div ref={rootRef} className={cn('relative text-small', className)}>
      {label ? (
        <span id={labelId} className="mb-1 block font-medium text-fg">
          {label}
        </span>
      ) : null}
      {/* Searchable: the filter input carries role="combobox" while open (APG
          editable combobox) and this trigger carries the button role.
          Non-searchable: the trigger itself is the select-only combobox. */}
      {searchable ? (
        // biome-ignore lint/a11y/useSemanticElements: in multiple mode the trigger surface hosts per-chip remove buttons, and a native <button> cannot contain interactive elements (invalid nesting that SSR HTML parsing auto-closes), so the searchable trigger stays a div with role="button"
        <div
          ref={(node) => {
            triggerRef.current = node;
          }}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled || undefined}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={label ? labelId : undefined}
          aria-label={!label ? ariaLabel : undefined}
          onClick={() => !disabled && setOpen((value) => !value)}
          onKeyDown={onKeyDown}
          className={triggerClassName}
        >
          {triggerContent}
        </div>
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
          aria-label={!label ? ariaLabel : undefined}
          onClick={() => !disabled && setOpen((value) => !value)}
          onKeyDown={onKeyDown}
          className={triggerClassName}
        >
          {triggerContent}
        </div>
      )}

      {open ? (
        <div className="absolute left-0 right-0 top-full z-dropdown mt-1 rounded-md border border-border bg-bg-surface shadow-lg">
          <span role="status" aria-live="polite" className="sr-only">
            {filtered.length === 0
              ? 'No results found'
              : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'} found`}
          </span>
          {searchable ? (
            <div className="relative flex items-center gap-2 border-b border-border px-3 py-2">
              <Search
                className="pointer-events-none absolute start-3 h-4 w-4 shrink-0 text-fg-muted"
                aria-hidden
              />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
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
            className="scrollbar-thin max-h-60 overflow-y-auto p-1"
          >
            {filtered.length === 0 ? (
              <p className="px-2 py-3 text-center text-small text-fg-muted">{emptyMessage}</p>
            ) : (
              filtered.map((option, index) => {
                const selected = selectedValues.includes(option.value);
                return (
                  <div
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={selected}
                    aria-disabled={option.disabled || undefined}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => toggleOption(option)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        toggleOption(option);
                      }
                    }}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-small',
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
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Alias for callers migrating from an app-local target multi-select. */
export const MultiSelect = Combobox;
export type MultiSelectProps = MultiComboboxProps;

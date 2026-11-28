import { useId, useRef, type KeyboardEvent } from 'react';
import { cn } from '../lib/cn';

export interface Tab {
  id: string;
  label: string;
}

export type TabsVariant = 'underline' | 'segmented';

export interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (id: string) => void;
  variant?: TabsVariant;
  label?: string;
  className?: string;
}

/** Accessible tablist with arrow-key navigation and an optional segmented look. */
export function Tabs({
  tabs,
  activeTab,
  onChange,
  variant = 'underline',
  label = 'Sections',
  className = '',
}: TabsProps) {
  const generatedId = useId();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (tabs.length === 0) return;
    const target =
      event.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + tabs.length) % tabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? tabs.length - 1
              : -1;
    if (target < 0) return;
    event.preventDefault();
    const next = tabs[target];
    onChange(next.id);
    tabRefs.current[next.id]?.focus();
  };

  const segmented = variant === 'segmented';
  return (
    <div
      role="tablist"
      aria-label={label}
      data-variant={variant}
      className={cn(
        'flex items-center gap-1',
        segmented ? 'mb-4 inline-flex rounded-md border border-border bg-bg-muted p-1' : 'mb-4 border-b border-border',
        className,
      )}
    >
      {tabs.map((tab, index) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            ref={(node) => {
              tabRefs.current[tab.id] = node;
            }}
            type="button"
            role="tab"
            id={`${generatedId}-tab-${tab.id}`}
            aria-controls={`${generatedId}-panel-${tab.id}`}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'focus-ring font-medium transition-colors duration-fast',
              segmented
                ? cn(
                    'rounded-sm px-3 py-1.5 text-small',
                    active ? 'bg-bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg',
                  )
                : cn(
                    'border-b-2 px-3 py-2 text-small',
                    active
                      ? 'border-accent-500 text-accent-500'
                      : 'border-transparent text-fg-muted hover:text-fg',
                  ),
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

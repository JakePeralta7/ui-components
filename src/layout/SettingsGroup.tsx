import { ChevronDown } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';

export type SettingsGroupHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type SettingsGroupVariant = 'default' | 'plain';

export interface SettingsGroupProps {
  /** Stable id for the section, toggle and panel (`<id>`, `<id>-toggle`, `<id>-panel`); also the deep-link target. */
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** Short state text shown at the end of the header (for example "2 unsaved"). */
  summary?: ReactNode;
  /** Status chips shown next to the summary. */
  badges?: ReactNode;
  children: ReactNode;
  /** Heading level for the group title. Defaults to 3 (page h1, section h2, group h3). */
  headingLevel?: SettingsGroupHeadingLevel;
  /** `default` is a bordered card; `plain` drops the frame for nesting inside an existing card. */
  variant?: SettingsGroupVariant;
  /** Controlled expansion; pair with `onOpenChange`. */
  open?: boolean;
  /** Initial expansion when uncontrolled. Ignored when `open` is supplied. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Automatic reason to keep the group expanded (unsaved edits, validation
   * errors, pending restart...). While true it overrides a manual collapse and
   * the toggle is inert; when it turns false the remembered manual choice
   * applies again. The host owns the policy that computes it.
   */
  forceOpen?: boolean;
  /**
   * Keep the panel mounted while collapsed and hide it with the `hidden`
   * attribute, so drafts and DOM state survive. Defaults to true; with false
   * the panel unmounts and `aria-controls` is omitted while collapsed.
   */
  keepMounted?: boolean;
  /** Give the panel `role="region"` labelled by the disclosure button. Defaults to false. */
  region?: boolean;
  className?: string;
}

const HEADING_TAGS = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
} as const;

function devNodeEnv(): string | undefined {
  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.NODE_ENV;
}

/**
 * Accessible settings group: a section card whose title is a disclosure
 * button (`aria-expanded`/`aria-controls`) over a panel that stays mounted and
 * `hidden` by default. It owns only local expansion state - no persistence,
 * no advanced/secret policy and no auto-expansion rules. Hosts decide what is
 * advanced, compute the `forceOpen` reasons and render summaries/badges.
 */
export function SettingsGroup({
  id,
  title,
  description,
  summary,
  badges,
  children,
  headingLevel = 3,
  variant = 'default',
  open,
  defaultOpen,
  onOpenChange,
  forceOpen = false,
  keepMounted = true,
  region = false,
  className,
}: SettingsGroupProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen ?? false);
  const manualOpen = open ?? uncontrolledOpen;
  const expanded = forceOpen || manualOpen;
  const Heading = HEADING_TAGS[headingLevel];
  const toggleId = `${id}-toggle`;
  const headingId = `${id}-heading`;
  const panelId = `${id}-panel`;
  const panelRendered = keepMounted || expanded;
  const regionProps = region ? ({ role: 'region', 'aria-labelledby': toggleId } as const) : {};

  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocusedInsideRef = useRef<HTMLElement | null>(null);

  const nodeEnv = devNodeEnv();

  useEffect(() => {
    if (nodeEnv === 'production') return;
    if (open !== undefined && defaultOpen !== undefined) {
      console.warn(
        'SettingsGroup: `open` and `defaultOpen` were both supplied; `open` makes the group controlled and `defaultOpen` is ignored.',
      );
    }
  }, [open, defaultOpen, nodeEnv]);

  const toggle = () => {
    if (forceOpen) return;
    const next = !manualOpen;
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!panelRendered) return;
    const panel = panelRef.current;
    if (!panel) return;
    const handleFocus = (event: FocusEvent) => {
      lastFocusedInsideRef.current = event.target as HTMLElement;
    };
    const handleBlur = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null;
      if (next !== null && !panel.contains(next)) lastFocusedInsideRef.current = null;
    };
    panel.addEventListener('focusin', handleFocus);
    panel.addEventListener('focusout', handleBlur);
    return () => {
      panel.removeEventListener('focusin', handleFocus);
      panel.removeEventListener('focusout', handleBlur);
    };
  }, [panelRendered]);
  // Collapsing a panel that contains focus would drop focus to the body (the
  // `hidden` attribute removes it from the tab order), so return it to the
  // toggle. Focus that the user already moved elsewhere is left alone.
  useEffect(() => {
    if (expanded) return;
    const lastFocused = lastFocusedInsideRef.current;
    if (lastFocused === null) return;
    const active = document.activeElement;
    const focusWasLostToHiding =
      active === lastFocused ||
      active === document.body ||
      active === null ||
      panelRef.current?.contains(active) === true;
    if (!focusWasLostToHiding) return;
    lastFocusedInsideRef.current = null;
    toggleRef.current?.focus();
  }, [expanded]);

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        'scroll-mt-24',
        variant === 'default' &&
          'overflow-hidden rounded-card border border-border/60 bg-bg-surface shadow-xs dark:shadow-sm',
        className,
      )}
    >
      <div
        className={cn(
          'flex flex-wrap items-start justify-between gap-2',
          variant === 'default' ? 'px-5 py-4' : 'py-2',
        )}
      >
        <div className="min-w-0 flex-1">
          <Heading id={headingId} className="text-small font-semibold text-fg">
            <button
              ref={toggleRef}
              id={toggleId}
              type="button"
              aria-expanded={expanded}
              aria-controls={panelRendered ? panelId : undefined}
              onClick={toggle}
              className="focus-ring flex min-w-0 items-center gap-2 rounded-sm text-left"
            >
              <ChevronDown
                aria-hidden
                className={cn(
                  'h-4 w-4 shrink-0 text-fg-muted transition-transform duration-fast ease-standard motion-reduce:transition-none',
                  expanded ? '' : '-rotate-90',
                )}
              />
              <span className="min-w-0">{title}</span>
            </button>
          </Heading>
          {description !== undefined ? (
            <p className="mt-1 text-small text-fg-muted">{description}</p>
          ) : null}
        </div>
        {badges !== undefined || summary !== undefined ? (
          <div className="flex flex-wrap items-center gap-2">
            {badges}
            {summary}
          </div>
        ) : null}
      </div>
      {panelRendered ? (
        <div
          ref={panelRef}
          id={panelId}
          hidden={!expanded}
          {...regionProps}
          className={cn(variant === 'default' ? 'border-t border-border/60 px-5 py-4' : 'pt-2')}
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}

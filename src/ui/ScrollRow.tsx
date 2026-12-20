import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Children, type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { Button } from './Button';

export type ScrollRowGap = 'sm' | 'md';

export interface ScrollRowProps {
  /** Accessible name for the scrolling region, usually the section title. */
  label: string;
  children: ReactNode;
  gap?: ScrollRowGap;
  /** Show prev/next controls whenever the row overflows. */
  controls?: boolean;
  /** Align each item to the scroll container using CSS scroll snap. */
  snap?: boolean;
  /** Extra classes for the scroll container (padding, full-bleed margins). */
  className?: string;
}

interface RailMetrics {
  overflow: boolean;
  rtl: boolean;
  canScrollStart: boolean;
  canScrollEnd: boolean;
}

const EMPTY_METRICS: RailMetrics = {
  overflow: false,
  rtl: false,
  canScrollStart: false,
  canScrollEnd: false,
};

const gapStyles: Record<ScrollRowGap, string> = {
  sm: 'gap-2',
  md: 'gap-3',
};

const fadeStyles: Record<'back' | 'forward' | 'both', string> = {
  back: 'rail-fade-back',
  forward: 'rail-fade-forward',
  both: 'rail-fade-both',
};

function fadeClass(metrics: RailMetrics): string {
  if (!metrics.overflow) return '';
  // The fade utilities are physical (back fades the left edge, forward the
  // right edge); which edge hides content depends on the writing direction.
  const fadeBack = metrics.rtl ? metrics.canScrollEnd : metrics.canScrollStart;
  const fadeForward = metrics.rtl ? metrics.canScrollStart : metrics.canScrollEnd;
  if (fadeBack && fadeForward) return fadeStyles.both;
  if (fadeBack) return fadeStyles.back;
  if (fadeForward) return fadeStyles.forward;
  return '';
}

/**
 * Labelled horizontal rail with edge fades and hover/focus controls.
 *
 * The scrollbar alone is not an affordance — it is an overlay on several
 * platforms and can be invisible. Consumers get keyboard reachability, fades
 * on the sides that still hide content, and paging buttons that never depend
 * on the scrollbar being rendered.
 */
export function ScrollRow({
  label,
  children,
  gap = 'md',
  controls = true,
  snap = false,
  className = '',
}: ScrollRowProps) {
  const scrollerId = useId();
  const scrollerRef = useRef<HTMLElement>(null);
  const [metrics, setMetrics] = useState<RailMetrics>(EMPTY_METRICS);

  const measure = useCallback(() => {
    const element = scrollerRef.current;
    if (!element) return;

    const tolerance = 1;
    const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth);
    const rtl =
      typeof window !== 'undefined' && window.getComputedStyle(element).direction === 'rtl';

    // Normalize scrollLeft to a distance from the inline start. Spec-compliant
    // engines report 0 at the start and negative values toward the end in RTL;
    // the legacy reverse model counts down from maxScroll instead.
    const raw = element.scrollLeft;
    const fromStart = rtl ? (raw > 0 ? maxScroll - raw : -raw) : raw;
    const position = Math.min(Math.max(fromStart, 0), maxScroll);
    const atStart = position <= tolerance;
    const atEnd = maxScroll - position <= tolerance;

    const next: RailMetrics = {
      overflow: maxScroll > tolerance,
      rtl,
      canScrollStart: !atStart,
      canScrollEnd: !atEnd,
    };

    setMetrics((current) =>
      current.overflow === next.overflow &&
      current.rtl === next.rtl &&
      current.canScrollStart === next.canScrollStart &&
      current.canScrollEnd === next.canScrollEnd
        ? current
        : next,
    );
  }, []);

  // Track resizes, scroll position and item changes without polling layout.
  useEffect(() => {
    const element = scrollerRef.current;
    if (!element) return;

    measure();
    element.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(element);
    }

    // Children are usually loaded asynchronously and can change scrollWidth
    // without resizing the rail, which ResizeObserver cannot see.
    let mutationObserver: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(measure);
      mutationObserver.observe(element, { childList: true, subtree: true, characterData: true });
    }

    return () => {
      element.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [measure]);

  const scrollByPage = (side: 'start' | 'end') => {
    const element = scrollerRef.current;
    if (!element) return;
    const amount = Math.max(element.clientWidth * 0.8, 160);
    const rtl = window.getComputedStyle(element).direction === 'rtl';
    // In RTL the scroll coordinate is mirrored, so the same visual direction
    // needs the opposite sign; this holds for both RTL scrollLeft models.
    const towardEnd = side === 'end';
    const delta = (towardEnd ? 1 : -1) * (rtl ? -1 : 1);
    element.scrollBy({ left: delta * amount });
  };

  const controlClass =
    'absolute top-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-fast group-hover/rail:opacity-100 group-focus-within/rail:opacity-100 focus-visible:opacity-100 disabled:invisible';

  // Each control is anchored to a logical edge and must name the visual
  // direction it actually scrolls in the current writing direction.
  const startLabel = metrics.rtl ? `Scroll ${label} right` : `Scroll ${label} left`;
  const endLabel = metrics.rtl ? `Scroll ${label} left` : `Scroll ${label} right`;
  const StartChevron = metrics.rtl ? ChevronRight : ChevronLeft;
  const EndChevron = metrics.rtl ? ChevronLeft : ChevronRight;

  return (
    <div className="group/rail relative min-w-0">
      <section
        ref={scrollerRef}
        id={scrollerId}
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be keyboard-focusable so sighted keyboard users can scroll it (APG scrollable-region practice)
        tabIndex={0}
        className={cn(
          'scrollbar-thin flex overflow-x-auto overscroll-x-contain pb-2 focus-ring',
          'scroll-px-2',
          gapStyles[gap],
          snap ? 'snap-x snap-mandatory' : '',
          fadeClass(metrics),
          className,
        )}
      >
        {Children.map(children, (child) => (
          <div className={cn('shrink-0', snap ? 'snap-start' : '')}>{child}</div>
        ))}
      </section>

      {controls && metrics.overflow ? (
        <>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={startLabel}
            aria-controls={scrollerId}
            disabled={!metrics.canScrollStart}
            onClick={() => scrollByPage('start')}
            className={cn(controlClass, 'start-0')}
          >
            <StartChevron className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={endLabel}
            aria-controls={scrollerId}
            disabled={!metrics.canScrollEnd}
            onClick={() => scrollByPage('end')}
            className={cn(controlClass, 'end-0')}
          >
            <EndChevron className="h-4 w-4" aria-hidden="true" />
          </Button>
        </>
      ) : null}
    </div>
  );
}

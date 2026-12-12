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
  canScrollBack: boolean;
  canScrollForward: boolean;
}

const EMPTY_METRICS: RailMetrics = {
  overflow: false,
  canScrollBack: false,
  canScrollForward: false,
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
  if (metrics.canScrollBack && metrics.canScrollForward) return fadeStyles.both;
  if (metrics.canScrollBack) return fadeStyles.back;
  if (metrics.canScrollForward) return fadeStyles.forward;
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
    const position = Math.min(Math.max(Math.abs(element.scrollLeft), 0), maxScroll);
    const atStart = position <= tolerance;
    const atEnd = maxScroll - position <= tolerance;
    const rtl =
      typeof window !== 'undefined' && window.getComputedStyle(element).direction === 'rtl';

    // Keep the control sides physical: "back" always scrolls left.
    const next: RailMetrics = {
      overflow: maxScroll > tolerance,
      canScrollBack: rtl ? !atEnd : !atStart,
      canScrollForward: rtl ? !atStart : !atEnd,
    };

    setMetrics((current) =>
      current.overflow === next.overflow &&
      current.canScrollBack === next.canScrollBack &&
      current.canScrollForward === next.canScrollForward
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

  const scrollByPage = (direction: -1 | 1) => {
    const element = scrollerRef.current;
    if (!element) return;
    const amount = Math.max(element.clientWidth * 0.8, 160);
    element.scrollBy({ left: direction * amount });
  };

  const controlClass =
    'absolute top-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-fast group-hover/rail:opacity-100 group-focus-within/rail:opacity-100 focus-visible:opacity-100 disabled:invisible';

  return (
    <div className="group/rail relative">
      <section
        ref={scrollerRef}
        id={scrollerId}
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be keyboard-focusable so sighted keyboard users can scroll it (APG scrollable-region practice)
        tabIndex={0}
        className={cn(
          'scrollbar-thin flex overflow-x-auto pb-2 focus-ring',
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
            aria-label={`Scroll ${label} left`}
            aria-controls={scrollerId}
            disabled={!metrics.canScrollBack}
            onClick={() => scrollByPage(-1)}
            className={cn(controlClass, 'left-0')}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={`Scroll ${label} right`}
            aria-controls={scrollerId}
            disabled={!metrics.canScrollForward}
            onClick={() => scrollByPage(1)}
            className={cn(controlClass, 'right-0')}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </>
      ) : null}
    </div>
  );
}

import {
  cloneElement,
  type FocusEvent,
  Fragment,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

type Position = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  position?: Position;
  delay?: number;
}

interface Coordinates {
  top: number;
  left: number;
}

const GAP = 8;

const positionStyles: Record<Position, string> = {
  top: '-translate-x-1/2 -translate-y-full',
  bottom: '-translate-x-1/2',
  left: '-translate-x-full -translate-y-1/2',
  right: '-translate-y-1/2',
};

const arrowStyles: Record<Position, string> = {
  top: 'top-full left-1/2 -translate-x-1/2 border-t-accent-500',
  bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-accent-500',
  left: 'left-full top-1/2 -translate-y-1/2 border-l-accent-500',
  right: 'right-full top-1/2 -translate-y-1/2 border-r-accent-500',
};

/**
 * Hover/focus tooltip. The trigger is described by the tooltip only while it is
 * open, and it closes on Escape or blur.
 */
export function Tooltip({ content, children, position = 'top', delay = 200 }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<Coordinates>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const tooltipId = useId();

  const show = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setVisible(true), delay);
  }, [delay]);

  const hide = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setVisible(false);
  }, []);

  const hideOnMouseLeave = useCallback(() => {
    const trigger = triggerRef.current;
    const focused = document.activeElement;
    // Keep the tooltip for keyboard users: hover-out must not hide a focused trigger.
    if (trigger && focused && trigger.contains(focused)) return;
    hide();
  }, [hide]);

  useLayoutEffect(() => {
    if (!visible) return;
    const triggerElement = triggerRef.current;
    const tooltipElement = tooltipRef.current;
    if (!triggerElement || !tooltipElement) return;

    const place = () => {
      const trigger = triggerElement.getBoundingClientRect();
      const tooltip = tooltipElement.getBoundingClientRect();

      let top = 0;
      let left = 0;
      if (position === 'top') {
        top = trigger.top - GAP - tooltip.height;
        left = trigger.left + trigger.width / 2;
      } else if (position === 'bottom') {
        top = trigger.bottom + GAP;
        left = trigger.left + trigger.width / 2;
      } else if (position === 'left') {
        top = trigger.top + trigger.height / 2;
        left = trigger.left - GAP - tooltip.width;
      } else {
        top = trigger.top + trigger.height / 2;
        left = trigger.right + GAP;
      }

      setCoords({
        top: Math.max(8, top),
        left: Math.min(Math.max(8, left), window.innerWidth - 8),
      });
    };

    place();
    // `content` can change while open and resizes the tooltip without a new
    // render dependency; observe the box instead of depending on the node.
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(place);
    observer.observe(tooltipElement);
    observer.observe(triggerElement);
    return () => observer.disconnect();
  }, [visible, position]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const dismiss = () => hide();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Claim Escape so an enclosing Dialog does not also close.
      event.preventDefault();
      event.stopPropagation();
      hide();
    };
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    // Window capture runs before document capture, where Radix's
    // DismissableLayer listens; stopping propagation there keeps an enclosing
    // Dialog from closing on the same Escape.
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [visible, hide]);

  // Prefer describing the actual focusable child; fall back to the wrapper when
  // the child is plain text (or a Fragment, which cannot take props) so the
  // tooltip still has a described trigger. The wrapper always owns hover/focus
  // handlers: React bubbles those events, so a child that does not forward props
  // still opens the tooltip. String-typed children also get composed handlers so
  // their own onMouseEnter/onFocus keep working on the node itself.
  const composeMouse = (existing: unknown, ours: () => void) => (event: MouseEvent) => {
    if (typeof existing === 'function') (existing as (e: MouseEvent) => void)(event);
    ours();
  };
  const composeFocus = (existing: unknown, ours: () => void) => (event: FocusEvent) => {
    if (typeof existing === 'function') (existing as (e: FocusEvent) => void)(event);
    ours();
  };

  const childIsElement = isValidElement(children) && (children as ReactElement).type !== Fragment;
  let trigger = children;
  if (childIsElement) {
    const child = children as ReactElement<Record<string, unknown>>;
    const existing = child.props['aria-describedby'];
    const childHandlers =
      typeof child.type === 'string'
        ? {
            onMouseEnter: composeMouse(child.props.onMouseEnter, show),
            onMouseLeave: composeMouse(child.props.onMouseLeave, hideOnMouseLeave),
            onFocus: composeFocus(child.props.onFocus, show),
            onBlur: composeFocus(child.props.onBlur, hide),
          }
        : {};
    trigger = cloneElement(child, {
      'aria-describedby': visible
        ? [typeof existing === 'string' ? existing : null, tooltipId].filter(Boolean).join(' ')
        : existing,
      ...childHandlers,
    });
  }

  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: this span is the measuring box and the always-on hover/focus target; descendants' bubbling events open the tooltip even when the child component does not forward props */}
      <span
        ref={triggerRef}
        aria-describedby={visible && !childIsElement ? tooltipId : undefined}
        onMouseEnter={show}
        onMouseLeave={hideOnMouseLeave}
        onFocus={show}
        onBlur={hide}
        className="inline-block"
      >
        {trigger}
      </span>
      {visible
        ? createPortal(
            <div
              ref={tooltipRef}
              id={tooltipId}
              role="tooltip"
              style={{ top: coords.top, left: coords.left }}
              className={`pointer-events-none fixed z-tooltip rounded bg-accent-500 px-2 py-1 text-xs whitespace-nowrap text-accent-fg shadow-lg ${positionStyles[position]}`}
            >
              {content}
              <span
                aria-hidden="true"
                className={`absolute h-0 w-0 border-4 border-transparent ${arrowStyles[position]}`}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

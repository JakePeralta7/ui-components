import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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

export function Tooltip({
  content,
  children,
  position = 'top',
  delay = 200,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<Coordinates>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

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

  useLayoutEffect(() => {
    if (!visible) return;
    const trigger = triggerRef.current?.getBoundingClientRect();
    const tooltip = tooltipRef.current?.getBoundingClientRect();
    if (!trigger || !tooltip) return;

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
  }, [visible, position, content]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const dismiss = () => hide();
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [visible, hide]);

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="inline-block"
      >
        {children}
      </span>
      {visible
        ? createPortal(
            <div
              ref={tooltipRef}
              role="tooltip"
              style={{ top: coords.top, left: coords.left }}
              className={`pointer-events-none fixed z-50 rounded bg-accent-500 px-2 py-1 text-xs whitespace-nowrap text-accent-fg shadow-lg ${positionStyles[position]}`}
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

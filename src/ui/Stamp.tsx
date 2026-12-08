import { cn } from '../lib/cn';
import { normalizeTone, toneSurfaceStyles, type SemanticTone } from './toneStyles';

export type StampRotate = 'none' | 'left' | 'right';
export type StampSize = 'sm' | 'md';

export interface StampProps {
  /** Rendered text; it doubles as the accessible label. */
  label: string;
  /** Semantic ink tone. Defaults to `neutral`. */
  tone?: SemanticTone;
  /** Tilt direction: `left` is -3deg, `right` is 3deg. Defaults to `none`. */
  rotate?: StampRotate;
  /** Text and padding scale. Defaults to `md`. */
  size?: StampSize;
  className?: string;
  title?: string;
  /** Play one short entrance animation; disabled by `prefers-reduced-motion`. */
  animate?: boolean;
}

const rotateStyles: Record<StampRotate, string> = {
  none: '',
  left: '-rotate-3',
  right: 'rotate-3',
};

const sizeStyles: Record<StampSize, string> = {
  sm: 'px-2 py-1.5 text-caption',
  md: 'px-3 py-2 text-small',
};

/** Ink-only tone: the shared tone's text color, without its surface fill. */
function stampInk(tone: SemanticTone): string {
  return toneSurfaceStyles[tone]
    .split(' ')
    .filter((utility) => utility.startsWith('text-'))
    .join(' ');
}

/**
 * Rectangular rubber-stamp label with a double border and transparent fill.
 * Generic by design: consumers supply the wording and the semantic tone.
 */
export function Stamp({
  label,
  tone,
  rotate = 'none',
  size = 'md',
  className,
  title,
  animate = false,
}: StampProps) {
  const resolved = normalizeTone(tone);

  return (
    <span
      title={title}
      data-tone={resolved}
      className={cn(
        'relative inline-flex items-center justify-center whitespace-nowrap rounded-sm border-2 border-current bg-transparent font-mono uppercase tracking-widest',
        stampInk(resolved),
        sizeStyles[size],
        rotateStyles[rotate],
        animate && 'animate-fade-in',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1 rounded-sm border border-current"
      />
      {label}
    </span>
  );
}

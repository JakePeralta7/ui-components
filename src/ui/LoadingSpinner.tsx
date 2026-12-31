import { LoaderCircle } from 'lucide-react';
import { cn } from '../lib/cn';

export interface LoadingSpinnerProps {
  fullPage?: boolean;
  text?: string;
  /** Gateway-compatible alias for `text`. */
  label?: string;
}

/**
 * Shared loading glyph sizes: compact inline content (sm, 16px), standalone
 * spinner (md, 20px) and the full-page takeover (lg, 32px). The size is chosen
 * by the surface, so the public props stay unchanged.
 */
const SPINNER_SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-8 w-8',
} as const;

type SpinnerSize = keyof typeof SPINNER_SIZE_CLASSES;

function SpinnerIcon({ size, className = '' }: { size: SpinnerSize; className?: string }) {
  return (
    <LoaderCircle
      data-size={size}
      className={cn(
        SPINNER_SIZE_CLASSES[size],
        'animate-spin motion-reduce:animate-none',
        className,
      )}
    />
  );
}

export function LoadingSpinner({ fullPage = false, text, label }: LoadingSpinnerProps) {
  const message = text ?? label;
  if (fullPage) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-bg-app"
        role="status"
        aria-busy="true"
      >
        <div className="flex flex-col items-center gap-3">
          <SpinnerIcon size="lg" className="text-accent-500" />
          {message ? <p className="text-sm text-fg-muted">{message}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-full min-h-50 items-center justify-center"
      role="status"
      aria-busy="true"
    >
      <div className="flex items-center gap-3">
        <SpinnerIcon size="sm" className="text-fg-muted" />
        {message ? <p className="text-sm text-fg-muted">{message}</p> : null}
      </div>
    </div>
  );
}

/** Gateway-compatible aliases. */
export function Loading({ label = 'Loading…', fullPage = false }: LoadingProps) {
  return <LoadingSpinner fullPage={fullPage} text={label} />;
}

export interface LoadingProps {
  label?: string;
  fullPage?: boolean;
}

export function Spinner({ className = '' }: { className?: string }) {
  return <SpinnerIcon size="md" className={cn('text-fg-muted', className)} />;
}

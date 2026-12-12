import { LoaderCircle } from 'lucide-react';

export interface LoadingSpinnerProps {
  fullPage?: boolean;
  text?: string;
  /** Gateway-compatible alias for `text`. */
  label?: string;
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
          <LoaderCircle size={32} className="animate-spin text-accent-500" />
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
        <LoaderCircle size={16} className="animate-spin text-fg-muted" />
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
  return <LoaderCircle className={`h-5 w-5 animate-spin text-fg-muted ${className}`} />;
}

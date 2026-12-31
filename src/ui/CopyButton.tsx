import { Check, Copy, TriangleExclamationPoint } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';

export interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  /** Show a text label next to the icon (useful outside hover-only table cells). */
  showLabel?: boolean;
}

type CopyStatus = 'idle' | 'copied' | 'error';

async function writeToClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall through to the legacy selection-based path.
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  try {
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export function CopyButton({
  value,
  label = 'Copy',
  className = '',
  showLabel = false,
}: CopyButtonProps) {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const resetRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (resetRef.current !== null) window.clearTimeout(resetRef.current);
    },
    [],
  );

  const flash = useCallback((next: CopyStatus) => {
    setStatus(next);
    if (resetRef.current !== null) window.clearTimeout(resetRef.current);
    resetRef.current = window.setTimeout(() => setStatus('idle'), 2000);
  }, []);

  const handleCopy = useCallback(
    async (event: MouseEvent) => {
      event.stopPropagation();
      const copied = await writeToClipboard(value);
      flash(copied ? 'copied' : 'error');
    },
    [flash, value],
  );

  if (!value) return null;

  const message = status === 'copied' ? 'Copied' : status === 'error' ? 'Copy failed' : label;
  return (
    <button
      type="button"
      onClick={(event) => void handleCopy(event)}
      title={status === 'error' ? 'Copy failed — select and copy manually' : `Copy ${label}`}
      aria-label={`${label}: ${message}`}
      data-status={status}
      className={cn(
        'focus-ring inline-flex shrink-0 items-center gap-1 rounded-sm text-small transition-colors duration-fast',
        status === 'error' ? 'text-danger-500' : 'text-fg-faint hover:text-fg',
        showLabel || status !== 'idle' ? '' : 'opacity-75 group-hover:opacity-100',
        className,
      )}
    >
      {status === 'copied' ? (
        <Check size={14} className="text-success-500" aria-hidden />
      ) : status === 'error' ? (
        <TriangleExclamationPoint size={14} aria-hidden />
      ) : (
        <Copy size={14} aria-hidden />
      )}
      {showLabel || status !== 'idle' ? <span>{message}</span> : null}
      <span role="status" aria-live="polite" className="sr-only">
        {status === 'copied' ? 'Copied to clipboard' : status === 'error' ? 'Copy failed' : ''}
      </span>
    </button>
  );
}

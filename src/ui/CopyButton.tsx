import { Check, Copy } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useCallback, useState } from 'react';

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  /** Show a text label next to the icon (useful outside hover-only table cells). */
  showLabel?: boolean;
}

export function CopyButton({
  value,
  label = 'Copy',
  className = '',
  showLabel = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    async (e: MouseEvent) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      } catch {
        // clipboard unavailable
      }
    },
    [value],
  );

  if (!value) return null;

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      title={`Copy ${label}`}
      className={`inline-flex items-center gap-1 text-xs text-fg-subtle hover:text-fg-muted transition-all shrink-0 ${
        showLabel ? '' : 'opacity-0 group-hover:opacity-100'
      } ${className}`}
    >
      {copied ? <Check size={14} className="text-success-500" /> : <Copy size={14} />}
      {showLabel ? <span>{copied ? 'Copied' : label}</span> : null}
    </button>
  );
}

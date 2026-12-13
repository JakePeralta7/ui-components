import { Upload } from 'lucide-react';
import { type ChangeEvent, type DragEvent, type ReactNode, useId, useState } from 'react';
import { cn } from '../lib/cn';

export interface FileDropZoneProps {
  /** Called with the files that passed the accept/size checks. */
  onFiles: (files: File[]) => void;
  /** Comma-separated extensions or MIME patterns, as used by `<input type="file">`. */
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  title?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Reject dropped/picked files larger than this instead of passing them on. */
  maxSizeBytes?: number;
  onReject?: (file: File, reason: 'type' | 'size') => void;
  className?: string;
}

function matchesAccept(file: File, accept: string): boolean {
  const patterns = accept
    .split(',')
    .map((pattern) => pattern.trim().toLowerCase())
    .filter(Boolean);
  if (patterns.length === 0) return true;
  return patterns.some((pattern) => {
    if (pattern.startsWith('.')) return file.name.toLowerCase().endsWith(pattern);
    if (pattern.endsWith('/*')) return file.type.toLowerCase().startsWith(pattern.slice(0, -1));
    return file.type.toLowerCase() === pattern;
  });
}

/** Accessible drop target with a hidden file input and client-side filtering. */
export function FileDropZone({
  onFiles,
  accept = '',
  multiple = false,
  disabled = false,
  title = 'Drop a file here or click to browse',
  hint,
  error,
  maxSizeBytes,
  onReject,
  className = '',
}: FileDropZoneProps) {
  const generatedId = useId();
  const inputId = `${generatedId}-input`;
  const hintId = `${generatedId}-hint`;
  const errorId = `${generatedId}-error`;
  const [dragging, setDragging] = useState(false);

  const acceptFiles = (incoming: File[]) => {
    const accepted: File[] = [];
    for (const file of incoming) {
      if (!matchesAccept(file, accept)) {
        onReject?.(file, 'type');
        continue;
      }
      if (maxSizeBytes !== undefined && file.size > maxSizeBytes) {
        onReject?.(file, 'size');
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length > 0) onFiles(multiple ? accepted : accepted.slice(0, 1));
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFiles(Array.from(event.target.files ?? []));
    // Allow the same file to be picked again after a failed/replaced import.
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!disabled) setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) acceptFiles(Array.from(event.dataTransfer.files ?? []));
  };

  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <label
      className={cn(
        'flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-bg-inset px-4 py-8 text-center transition-colors duration-fast focus-within:border-border-focus focus-within:ring-1 focus-within:ring-border-focus',
        dragging && 'border-accent-500 bg-bg-muted',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        id={inputId}
        type="file"
        className="sr-only"
        accept={accept || undefined}
        multiple={multiple}
        disabled={disabled}
        aria-describedby={describedBy || undefined}
        aria-invalid={Boolean(error)}
        onChange={handleChange}
      />
      <Upload className="h-6 w-6 text-fg-muted" aria-hidden="true" />
      <span className="text-sm font-medium text-fg">{title}</span>
      {hint ? (
        <span id={hintId} className="text-xs text-fg-faint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} role="alert" className="text-xs text-danger-700">
          {error}
        </span>
      ) : null}
    </label>
  );
}

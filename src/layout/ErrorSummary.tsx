import { type MouseEvent, type ReactNode, useEffect, useRef } from 'react';

export interface ErrorSummaryItem {
  /** Id of the field to focus when the item is activated. Omit for form-level errors. */
  fieldId?: string;
  message: string;
}

export interface ErrorSummaryProps {
  errors: ErrorSummaryItem[];
  heading?: ReactNode;
  /**
   * Base document title to show as `Error: <title>` while errors are present.
   * The previous title is restored when the summary clears or unmounts.
   */
  documentTitle?: string;
  className?: string;
}

/** Prefix a document title with `Error:` for an error state; idempotent. */
export function errorDocumentTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) return 'Error';
  return trimmed.startsWith('Error:') ? trimmed : `Error: ${trimmed}`;
}

/**
 * While `active`, keep the document title as `Error: <title>` and restore
 * the previous title on cleanup. For pages that render their own summary
 * markup into the `FirstRunShell` error-region slot.
 */
export function useErrorDocumentTitle(title: string | undefined, active: boolean): void {
  useEffect(() => {
    if (!active || title === undefined) return;
    const previous = document.title;
    document.title = errorDocumentTitle(title);
    return () => {
      document.title = previous;
    };
  }, [active, title]);
}

/**
 * Error summary for a failed Continue/submit: receives focus only on the
 * empty→non-empty transition (mounting with errors present, or an error
 * clearing while the user edits, never steals focus), lists each problem as
 * a link to its field, and can prefix the document title. Renders nothing
 * when there are no errors.
 *
 * Values are preserved by the page — this component only presents.
 */
export function ErrorSummary({
  errors,
  heading,
  documentTitle,
  className = '',
}: ErrorSummaryProps) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const hasErrors = errors.length > 0;
  // Seeded with the initial value so mounting with errors present does not
  // steal focus; only a later empty→non-empty transition focuses the summary.
  const previousHasErrorsRef = useRef(hasErrors);

  useErrorDocumentTitle(documentTitle, hasErrors);

  useEffect(() => {
    const hadErrors = previousHasErrorsRef.current;
    previousHasErrorsRef.current = hasErrors;
    if (hasErrors && !hadErrors) {
      summaryRef.current?.focus();
    }
  }, [hasErrors]);

  if (!hasErrors) {
    return null;
  }

  const handleItemClick = (event: MouseEvent<HTMLAnchorElement>, fieldId: string) => {
    event.preventDefault();
    document.getElementById(fieldId)?.focus();
  };

  return (
    <div
      ref={summaryRef}
      tabIndex={-1}
      role="alert"
      className={`rounded-md border border-danger-500/40 bg-danger-500/10 p-4 text-danger-700 outline-none ${className}`} /* ui-token-allow: outline-none */
    >
      <h2 className="text-sm font-semibold">
        {heading ??
          (errors.length === 1
            ? 'Please fix the following problem'
            : 'Please fix the following problems')}
      </h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {errors.map((error) => (
          <li key={`${error.fieldId ?? 'form'}-${error.message}`}>
            {error.fieldId ? (
              <a
                href={`#${error.fieldId}`}
                onClick={(event) => handleItemClick(event, error.fieldId as string)}
                className="rounded-sm underline underline-offset-2 focus-ring"
              >
                {error.message}
              </a>
            ) : (
              <span>{error.message}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

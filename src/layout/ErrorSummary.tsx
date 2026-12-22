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

/** One field's error payload: a message, several messages, or nothing. */
export type FieldErrorValue = string | readonly string[] | null | undefined;

/** Field errors keyed by field name (server 422 `fields`, validation maps...). */
export type FieldErrorMap = Readonly<Record<string, FieldErrorValue>>;

export interface FieldErrorsToSummaryItemsOptions {
  /** Field-name order for the summary list; unlisted fields follow in object order. */
  order?: readonly string[];
  /**
   * Control ids by field name. Fields without a mapping become unlinked
   * summary items (the ErrorSummary renders them as plain text).
   */
  fieldIdByName?: Readonly<Record<string, string>>;
  /** Human labels by field name, prefixed to the message (`Email: Enter a valid address`). */
  labelByName?: Readonly<Record<string, string>>;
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

function orderedFieldNames(
  names: readonly string[],
  order: readonly string[] | undefined,
): string[] {
  if (!order || order.length === 0) return [...names];
  const present = new Set(names);
  const prioritized: string[] = [];
  for (const name of order) {
    if (present.has(name) && !prioritized.includes(name)) prioritized.push(name);
  }
  return [...prioritized, ...names.filter((name) => !prioritized.includes(name))];
}

function fieldErrorMessage(value: FieldErrorValue): string {
  if (value === null || value === undefined) return '';
  const parts = typeof value === 'string' ? [value] : value;
  const seen = new Set<string>();
  const messages: string[] = [];
  for (const part of parts) {
    const message = part.trim();
    if (message.length === 0 || seen.has(message)) continue;
    seen.add(message);
    messages.push(message);
  }
  return messages.join(' ');
}

/**
 * Adapt a plain field-error map (`Record<string, string | string[] | null |
 * undefined>`) to the existing `ErrorSummary` item shape. The generic sibling
 * of `formErrorsToSummaryItems`: it needs no form library, so non-React-Hook-Form
 * settings drafts, API payloads and hand-built validation maps can use it too.
 *
 * Array messages are trimmed and joined with a single space, empty messages are
 * dropped and repeated messages within one field are collapsed. Fields are
 * ordered by `options.order` first (restricted to present fields) and then by
 * object order; a field with no non-empty message is omitted. `labelByName`
 * prefixes the message, and `fieldIdByName` links the item to a control - fields
 * without an id mapping are rendered as unlinked text. Identical final items are
 * de-duplicated so the summary's keys stay unique.
 */
export function fieldErrorsToSummaryItems(
  errors: FieldErrorMap,
  options?: FieldErrorsToSummaryItemsOptions,
): ErrorSummaryItem[] {
  const messagesByName = new Map<string, string>();
  for (const [name, value] of Object.entries(errors)) {
    const message = fieldErrorMessage(value);
    if (message.length > 0) messagesByName.set(name, message);
  }

  const items: ErrorSummaryItem[] = [];
  const seenItems = new Set<string>();
  for (const name of orderedFieldNames([...messagesByName.keys()], options?.order)) {
    const message = messagesByName.get(name) ?? '';
    const label = options?.labelByName?.[name]?.trim();
    const fieldId = options?.fieldIdByName?.[name];
    const labelled = label ? `${label}: ${message}` : message;
    const itemKey = `${fieldId ?? ''}\u0000${labelled}`;
    if (seenItems.has(itemKey)) continue;
    seenItems.add(itemKey);
    const item: ErrorSummaryItem = { message: labelled };
    if (fieldId !== undefined) item.fieldId = fieldId;
    items.push(item);
  }
  return items;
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

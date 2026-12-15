import type { FieldErrors, FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';
import type { ErrorSummaryItem } from '../layout/ErrorSummary';

/**
 * Server field errors in the estate API shape: a 422 validation body carries
 * `fields: Record<string, string[]>` (Dispatch `ApiError.fields`, e.g.
 * `{ name: ['Field required'] }`). A bare string is accepted per field as a
 * convenience for hand-built payloads and is treated as a one-message array.
 */
export type ServerFieldErrors = Record<string, string | readonly string[]>;

export interface ApplyServerFieldErrorsOptions {
  /**
   * Deterministic focus order: field names in the order they should be
   * considered to be "first" (typically the form's schema/field-declaration
   * order). Errored fields not listed here follow in the order they appear
   * in `fields`. Omit to use the `fields` object order alone.
   */
  order?: readonly string[];
  /** Focus the first errored field after applying errors. Defaults to `true`. */
  focusFirst?: boolean;
}

/**
 * The default control id for a field name (`title` -> `title`,
 * `address.city` -> `address-city`). `RhfField` uses it when no explicit `id`
 * is supplied, so server-error focus and `ErrorSummary` anchors can resolve a
 * field's control without a registry. Pass an explicit `id` to the field
 * component (and `fieldIdByName` to `formErrorsToSummaryItems`) when two
 * mounted forms would reuse the same field name.
 */
export function rhfFieldId(name: string): string {
  const sanitized = name.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return sanitized.length > 0 ? sanitized : 'field';
}

function orderedFieldNames(
  keys: readonly string[],
  order: readonly string[] | undefined,
): string[] {
  if (!order || order.length === 0) return [...keys];
  const present = new Set(keys);
  const prioritized: string[] = [];
  for (const name of order) {
    if (present.has(name) && !prioritized.includes(name)) prioritized.push(name);
  }
  return [...prioritized, ...keys.filter((key) => !prioritized.includes(key))];
}

function normalizeServerMessage(value: string | readonly string[]): string {
  const messages = typeof value === 'string' ? [value] : value;
  return messages
    .filter((message) => message.trim().length > 0)
    .join(' ')
    .trim();
}

/**
 * Apply server field errors to a React Hook Form instance via `setError`
 * (type `server`), then focus the first errored field and return its name.
 *
 * Focus order is deterministic and documented: `options.order` first (in
 * array order, restricted to errored fields), then any remaining errored
 * fields in `fields` object order. With no `order`, `fields` object order is
 * the focus order. Returns the first field name in that order, or `null`
 * when `fields` carries no non-empty messages. Empty messages are skipped;
 * fields the form never registered still receive `setError` (so a summary
 * can list them) but focus on them is a no-op in React Hook Form, so list
 * real form fields in `order` when focus matters.
 *
 * Array messages are joined with a single space into the field's one error
 * message. Clearing needs no custom machinery: a successful resubmit
 * re-runs validation and replaces manual `server` errors, and RHF's
 * `reValidateMode` (`onChange` by default) clears a field's error as the
 * user corrects it once the form has been submitted.
 */
export function applyServerFieldErrors<TFieldValues extends FieldValues>(
  form: Pick<UseFormReturn<TFieldValues>, 'setError' | 'setFocus'>,
  fields: ServerFieldErrors,
  options?: ApplyServerFieldErrorsOptions,
): string | null {
  const messagesByName = new Map<string, string>();
  for (const [name, value] of Object.entries(fields)) {
    const message = normalizeServerMessage(value);
    if (message.length > 0) messagesByName.set(name, message);
  }
  if (messagesByName.size === 0) return null;

  const orderedNames = orderedFieldNames([...messagesByName.keys()], options?.order);
  for (const name of orderedNames) {
    const message = messagesByName.get(name);
    if (message !== undefined) {
      form.setError(name as FieldPath<TFieldValues>, { type: 'server', message });
    }
  }

  const firstField = orderedNames[0] ?? null;
  if (firstField !== null && options?.focusFirst !== false) {
    form.setFocus(firstField as FieldPath<TFieldValues>);
  }
  return firstField;
}

export interface FormErrorsToSummaryItemsOptions {
  /** Field-name order for the summary list; unlisted fields follow in error-object order. */
  order?: readonly string[];
  /**
   * Explicit control ids by field name, for fields rendered with a custom
   * `id` instead of the `rhfFieldId` default.
   */
  fieldIdByName?: Readonly<Record<string, string>>;
}

function collectFieldMessages(node: unknown, path: string, out: Map<string, string>): void {
  if (node === null || typeof node !== 'object') return;
  const record = node as Record<string, unknown>;
  const message = record.message;
  if (typeof message === 'string') {
    if (path.length > 0 && message.length > 0) out.set(path, message);
    return;
  }
  for (const [key, value] of Object.entries(record)) {
    collectFieldMessages(value, path.length > 0 ? `${path}.${key}` : key, out);
  }
}

/**
 * Adapt React Hook Form `formState.errors` to the existing `ErrorSummary`
 * primitive's item shape: one linked item per errored field, in `order`
 * order when supplied. Nested errors are flattened with dotted paths
 * (`address.city`). The control id defaults to `rhfFieldId(name)`, matching
 * the `Rhf*Field` default.
 */
export function formErrorsToSummaryItems<TFieldValues extends FieldValues>(
  errors: FieldErrors<TFieldValues>,
  options?: FormErrorsToSummaryItemsOptions,
): ErrorSummaryItem[] {
  const messagesByName = new Map<string, string>();
  collectFieldMessages(errors, '', messagesByName);
  return orderedFieldNames([...messagesByName.keys()], options?.order).map((name) => ({
    fieldId: options?.fieldIdByName?.[name] ?? rhfFieldId(name),
    message: messagesByName.get(name) ?? '',
  }));
}

import {
  type ChangeEvent,
  createContext,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useContext,
  useId,
  useMemo,
  useState,
} from 'react';
import { cn } from '../lib/cn';
import { Button } from './Button';

const INPUT_STYLES =
  'w-full rounded-lg border border-border bg-bg-surface px-3 py-2 text-base sm:text-sm text-fg placeholder:text-fg-faint focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 transition-colors duration-fast disabled:opacity-50'; // ui-token-allow: outline-none

const SELECT_STYLES =
  'w-full rounded-lg border border-border bg-bg-surface px-3 py-2 text-base sm:text-sm text-fg focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 transition-colors duration-fast cursor-pointer disabled:opacity-50'; // ui-token-allow: outline-none

interface FieldContextValue {
  id: string;
  descriptionId?: string | undefined;
  errorId?: string | undefined;
  invalid: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export interface FieldProps {
  id?: string;
  /** @deprecated Alias for `id`, accepted for label/control wiring. */
  htmlFor?: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode | boolean;
  className?: string;
  children?: ReactNode;
}

/** Groups a label/control/hint/error and wires their ARIA relationships. */
export function Field({ id, htmlFor, label, hint, error, className = '', children }: FieldProps) {
  const generatedId = useId();
  const fieldId = id ?? htmlFor ?? generatedId;
  const invalid = Boolean(error);
  const descriptionId = hint ? `${fieldId}-description` : undefined;
  const errorId = invalid ? `${fieldId}-error` : undefined;

  const context = useMemo<FieldContextValue>(
    () => ({ id: fieldId, descriptionId, errorId, invalid }),
    [fieldId, descriptionId, errorId, invalid],
  );

  return (
    <FieldContext.Provider value={context}>
      <div className={cn('space-y-1.5', className)}>
        {label ? <Label>{label}</Label> : null}
        {children}
        {hint ? (
          <p id={descriptionId} className="text-xs text-fg-faint">
            {hint}
          </p>
        ) : null}
        {invalid && error !== true ? (
          <p id={errorId} role="alert" className="text-xs text-danger-700">
            {error}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}

export interface FieldIdResult {
  id: string;
  describedBy?: string;
  invalid?: boolean;
  descriptionId: string;
  errorId: string;
}

/** Resolve the id and ARIA attributes shared by Field's label and controls. */
export function useFieldId(providedId?: string): FieldIdResult {
  const generatedId = useId();
  const context = useContext(FieldContext);
  const id = providedId ?? context?.id ?? generatedId;
  const descriptionId = context?.descriptionId ?? `${id}-description`;
  const errorId = context?.errorId ?? `${id}-error`;
  const describedBy =
    [context?.descriptionId, context?.errorId].filter(Boolean).join(' ') || undefined;

  const result: FieldIdResult = { id, descriptionId, errorId };
  if (describedBy !== undefined) result.describedBy = describedBy;
  if (context?.invalid !== undefined) result.invalid = context.invalid;
  return result;
}

export function Label({
  id,
  htmlFor,
  className = '',
  ref,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement> & { ref?: Ref<HTMLLabelElement> }) {
  const field = useFieldId(id);
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: htmlFor is set from props/useFieldId and children arrive via props spread
    <label
      ref={ref}
      htmlFor={htmlFor ?? field.id}
      className={cn('block text-sm font-medium text-fg-muted', className)}
      {...props}
    />
  );
}

export function Input({
  id,
  className = '',
  ref,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const field = useFieldId(id);
  return (
    <input
      ref={ref}
      id={field.id}
      aria-describedby={ariaDescribedBy ?? field.describedBy}
      aria-invalid={ariaInvalid ?? field.invalid}
      className={cn(INPUT_STYLES, className)}
      {...props}
    />
  );
}

export function Select({
  id,
  className = '',
  ref,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  const field = useFieldId(id);
  return (
    <select
      ref={ref}
      id={field.id}
      aria-describedby={ariaDescribedBy ?? field.describedBy}
      aria-invalid={ariaInvalid ?? field.invalid}
      className={cn(SELECT_STYLES, className)}
      {...props}
    />
  );
}

export function Textarea({
  id,
  className = '',
  ref,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const field = useFieldId(id);
  return (
    <textarea
      ref={ref}
      id={field.id}
      aria-describedby={ariaDescribedBy ?? field.describedBy}
      aria-invalid={ariaInvalid ?? field.invalid}
      className={cn(INPUT_STYLES, 'resize-y', className)}
      {...props}
    />
  );
}

export type FieldContentProps = HTMLAttributes<HTMLDivElement>;

type FieldType = 'text' | 'password' | 'number' | 'textarea';

interface FormFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: FieldType;
  placeholder?: string;
  secretSet?: boolean;
  rows?: number;
  min?: number | string;
  step?: number | string;
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
  minLength?: number;
  hint?: string;
  error?: string;
  /** Forwarded to the `<input>` element only; ignored when `type="textarea"`. */
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

export function FormField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  secretSet,
  rows = 3,
  min,
  step,
  disabled,
  required,
  autoComplete,
  minLength,
  hint,
  error,
  inputRef,
  className = '',
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const masked = Boolean(secretSet) && !value && !focused;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const inputProps = {
    id,
    value: masked ? '••••••••••••••••••••' : value,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    placeholder,
    disabled,
    required,
    autoComplete,
    minLength,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : undefined,
    className: `${INPUT_STYLES} ${type === 'textarea' ? 'font-mono resize-y' : ''} ${
      masked ? 'text-fg-subtle' : ''
    } ${error ? 'border-danger-700' : ''}`,
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium text-fg-muted">
        {label}
      </label>
      {type === 'textarea' ? (
        <textarea {...inputProps} rows={rows} />
      ) : (
        <input
          ref={inputRef}
          type={type === 'password' ? (masked ? 'text' : 'password') : type}
          min={min}
          step={step}
          {...inputProps}
        />
      )}
      {hint ? (
        <p id={hintId} className="text-xs text-fg-faint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-danger-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  disabled?: boolean;
}

export function SelectField({ id, label, value, onChange, options, disabled }: SelectFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-fg-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={SELECT_STYLES}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface CheckboxFieldProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}

export function CheckboxField({ id, label, checked, onChange, hint }: CheckboxFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="flex items-start gap-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hintId}
        className="mt-0.5 h-4 w-4 rounded border-border accent-accent-500"
      />
      <div>
        <label htmlFor={id} className="text-sm text-fg cursor-pointer">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="text-xs text-fg-faint">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

interface CheckboxGroupProps {
  legend: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  onChange: (values: string[]) => void;
  emptyMessage?: string;
}

export function CheckboxGroup({
  legend,
  options,
  selected,
  onChange,
  emptyMessage = 'No options available.',
}: CheckboxGroupProps) {
  function toggle(value: string) {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-fg-muted">{legend}</legend>
      {options.length === 0 ? (
        <p className="text-sm text-fg-faint">{emptyMessage}</p>
      ) : (
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
          {options.map((option) => (
            <CheckboxField
              key={option.value}
              id={`${legend.toLowerCase().replace(/\s+/g, '-')}-${option.value}`}
              label={option.label}
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
            />
          ))}
        </div>
      )}
    </fieldset>
  );
}

export function FormActions({
  onCancel,
  saveLabel = 'Save',
  loading = false,
  cancelLabel = 'Cancel',
  extra,
}: {
  onCancel?: () => void;
  saveLabel?: string;
  loading?: boolean;
  cancelLabel?: string;
  extra?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
      {extra}
      {onCancel ? (
        <Button variant="secondary" onClick={onCancel} disabled={loading} type="button">
          {cancelLabel}
        </Button>
      ) : null}
      <Button type="submit" loading={loading}>
        {loading ? 'Saving…' : saveLabel}
      </Button>
    </div>
  );
}

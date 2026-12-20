import { AlertCircle, ChevronDown } from 'lucide-react';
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

// Shared control surface (EAB-63/EAB-57): 36px control height, 8px control
// radius, control boundary, canonical focus ring and the invalid/disabled
// states from the control system. The text-base sm:text-sm pair is the
// iOS-zoom guard and must stay on every native text control.
const CONTROL_BASE =
  'w-full rounded-control border border-control bg-bg-surface text-base text-fg transition-colors duration-fast placeholder:text-fg-faint sm:text-sm enabled:hover:border-border-strong focus:border-accent-500 focus-ring aria-invalid:border-danger-500 aria-invalid:focus:border-danger-500 aria-invalid:hover:border-danger-500 aria-invalid:focus-visible:outline-danger-500 disabled:cursor-not-allowed disabled:border-control disabled:bg-bg-muted disabled:text-fg-subtle';

const INPUT_STYLES = `${CONTROL_BASE} h-9 px-3`;

const TEXTAREA_STYLES = `${CONTROL_BASE} min-h-9 resize-y px-3 py-2`;

const SELECT_STYLES = `${CONTROL_BASE} h-9 cursor-pointer appearance-none ps-3 pe-9`;

// Native check/radio controls share the control-system treatment; the accent
// color is the only way to theme the checked mark across browsers.
const CHOICE_STYLES =
  'mt-0.5 size-4 shrink-0 border border-control accent-accent-500 focus-ring disabled:cursor-not-allowed disabled:opacity-50';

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
          <p id={descriptionId} className="text-caption text-fg-faint">
            {hint}
          </p>
        ) : null}
        {invalid && error !== true ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-start gap-1 text-caption text-danger-700"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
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
      className={cn('block text-label font-medium text-fg-muted', className)}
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
    <div className="relative">
      <select
        ref={ref}
        id={field.id}
        aria-describedby={ariaDescribedBy ?? field.describedBy}
        aria-invalid={ariaInvalid ?? field.invalid}
        className={cn(SELECT_STYLES, className)}
        {...props}
      />
      {props.multiple ? null : (
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
        />
      )}
    </div>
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
      className={cn(TEXTAREA_STYLES, className)}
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
    className: cn(
      type === 'textarea' ? TEXTAREA_STYLES : INPUT_STYLES,
      type === 'textarea' && 'font-mono',
      masked && 'text-fg-subtle',
    ),
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-label font-medium text-fg-muted">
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
        <p id={hintId} className="text-caption text-fg-faint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1 text-caption text-danger-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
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
      <label htmlFor={id} className="block text-label font-medium text-fg-muted">
        {label}
      </label>
      <div className="relative">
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
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
        />
      </div>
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
        className={cn(CHOICE_STYLES, 'rounded-sm')}
      />
      <div>
        <label htmlFor={id} className="cursor-pointer text-small text-fg">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="text-caption text-fg-faint">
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
      <legend className="text-label font-medium text-fg-muted">{legend}</legend>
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

interface RadioFieldProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
  name?: string;
  disabled?: boolean;
}

/** Single radio control with the shared control-system treatment. */
export function RadioField({
  id,
  label,
  checked,
  onChange,
  hint,
  name,
  disabled,
}: RadioFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="flex items-start gap-2">
      <input
        id={id}
        type="radio"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hintId}
        className={cn(CHOICE_STYLES, 'rounded-full')}
      />
      <div>
        <label htmlFor={id} className="cursor-pointer text-small text-fg">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="text-caption text-fg-faint">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

interface RadioGroupProps {
  legend: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
  /** Shared input name; defaults to a slug of the legend. */
  name?: string;
  emptyMessage?: string;
}

/** Single-choice group matching CheckboxGroup's layout and semantics. */
export function RadioGroup({
  legend,
  options,
  value,
  onChange,
  name,
  emptyMessage = 'No options available.',
}: RadioGroupProps) {
  const groupName = name ?? legend.toLowerCase().replace(/\s+/g, '-');
  return (
    <fieldset className="space-y-2">
      <legend className="text-label font-medium text-fg-muted">{legend}</legend>
      {options.length === 0 ? (
        <p className="text-small text-fg-faint">{emptyMessage}</p>
      ) : (
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
          {options.map((option) => (
            <RadioField
              key={option.value}
              id={`${groupName}-${option.value}`}
              name={groupName}
              label={option.label}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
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

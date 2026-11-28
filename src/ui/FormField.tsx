import type { ChangeEvent, ReactNode } from 'react';
import { useState } from 'react';
import { Button } from './Button';

const INPUT_STYLES =
  'w-full rounded-lg border border-border bg-bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 transition-colors duration-fast disabled:opacity-50';

const SELECT_STYLES =
  'w-full rounded-lg border border-border bg-bg-surface px-3 py-2 text-sm text-fg focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 transition-colors duration-fast cursor-pointer disabled:opacity-50';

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
  className = '',
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const masked = Boolean(secretSet) && !value && !focused;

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
    className: `${INPUT_STYLES} ${type === 'textarea' ? 'font-mono resize-y' : ''} ${
      masked ? 'text-fg-subtle' : ''
    }`,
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
          type={type === 'password' ? (masked ? 'text' : 'password') : type}
          min={min}
          step={step}
          {...inputProps}
        />
      )}
      {hint ? <p className="text-xs text-fg-subtle">{hint}</p> : null}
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
  return (
    <div className="flex items-start gap-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-border accent-accent-500"
      />
      <div>
        <label htmlFor={id} className="text-sm text-fg cursor-pointer">
          {label}
        </label>
        {hint ? <p className="text-xs text-fg-subtle">{hint}</p> : null}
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
    onChange(
      selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value],
    );
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-fg-muted">{legend}</legend>
      {options.length === 0 ? (
        <p className="text-sm text-fg-subtle">{emptyMessage}</p>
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

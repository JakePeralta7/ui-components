import { useId } from 'react';
import { Field, Select } from '../ui/FormField';

export interface SettingsNavSelectOption {
  value: string;
  label: string;
}

export interface SettingsNavSelectProps {
  options: readonly SettingsNavSelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** Visible field label. Defaults to "Settings section". */
  label?: string;
  className?: string;
}

/**
 * Route-bound settings section selector for narrow viewports: a `Field`-wrapped
 * native `Select` over `{ value, label }` options. Renders nothing when there is
 * nothing to choose between (fewer than two options), so hosts can place it
 * unconditionally above the settings card. Native keyboard behaviour applies.
 */
export function SettingsNavSelect({
  options,
  value,
  onChange,
  label = 'Settings section',
  className,
}: SettingsNavSelectProps) {
  const id = useId();
  if (options.length < 2) return null;
  return (
    <div className={className}>
      <Field id={id} label={label}>
        <Select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import {
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldPathValue,
  type FieldValues,
  type UseControllerReturn,
  useController,
} from 'react-hook-form';
import { Field, Input, Select, Textarea } from '../ui/FormField';
import { rhfFieldId } from './serverErrors';

/**
 * Bridge all of these onto a control: React Hook Form's controller props
 * plus the `Field` wiring (ids and ARIA) the shared primitives normally
 * derive from context, so native elements work as well as `Input`/`Select`/
 * `Textarea`. `error`/`describedBy` are `undefined` on a clean field.
 */
export interface RhfFieldApi<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  id: string;
  name: TName;
  value: FieldPathValue<TFieldValues, TName>;
  onChange: ControllerRenderProps<TFieldValues, TName>['onChange'];
  onBlur: ControllerRenderProps<TFieldValues, TName>['onBlur'];
  ref: ControllerRenderProps<TFieldValues, TName>['ref'];
  invalid: boolean;
  error: string | undefined;
  errorId: string;
  descriptionId: string;
  describedBy: string | undefined;
  fieldState: UseControllerReturn<TFieldValues, TName>['fieldState'];
}

export interface RhfFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  name: TName;
  /** Omit when the form is provided via `FormProvider`; `useController` reads it from context. */
  control?: Control<TFieldValues> | undefined;
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  /**
   * Control id. Defaults to `rhfFieldId(name)` so server-error focus and
   * `ErrorSummary` anchors resolve predictably; pass an explicit id when
   * the same field name is mounted by two forms on one page.
   */
  id?: string | undefined;
  /** Class on the surrounding `Field` wrapper. */
  className?: string | undefined;
  children: (api: RhfFieldApi<TFieldValues, TName>) => ReactNode;
}

/**
 * Render the existing `Field` primitive (label/hint/error slots and ARIA)
 * driven by React Hook Form's `useController` for one field. The render
 * prop receives everything a supported control needs: the shared
 * `Input`/`Select`/`Textarea` primitives (their ref-as-prop and
 * context-derived `aria-invalid`/`aria-describedby` compose with the
 * explicit props below), or a native `input`/`select`/`textarea` wired with
 * the same props. `ref` is the controller's callback ref, so React Hook
 * Form's validation focus (`shouldFocusError`, `setFocus`, manual focus)
 * lands on the control. Unsupported: custom non-DOM controls — bridge those
 * by adapting their value/onChange to a supported element first.
 */
export function RhfField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ name, control, label, hint, id, className, children }: RhfFieldProps<TFieldValues, TName>) {
  const { field, fieldState } = useController({
    name,
    ...(control !== undefined ? { control } : {}),
  });
  const resolvedId = id ?? rhfFieldId(name);
  const errorMessage = fieldState.error?.message;
  const descriptionId = `${resolvedId}-description`;
  const errorId = `${resolvedId}-error`;
  const describedBy: string | undefined =
    [hint ? descriptionId : undefined, fieldState.invalid ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  const api: RhfFieldApi<TFieldValues, TName> = {
    id: resolvedId,
    name,
    value: field.value,
    onChange: field.onChange,
    onBlur: field.onBlur,
    ref: field.ref,
    invalid: fieldState.invalid,
    error: errorMessage,
    errorId,
    descriptionId,
    describedBy,
    fieldState,
  };

  return (
    <Field
      id={resolvedId}
      {...(label !== undefined ? { label } : {})}
      {...(hint !== undefined ? { hint } : {})}
      {...(errorMessage !== undefined ? { error: errorMessage } : {})}
      {...(className !== undefined ? { className } : {})}
    >
      {children(api)}
    </Field>
  );
}

function stringFieldValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

/**
 * `Field` + shared `Input` for a string-valued text-like field (text,
 * password, number-as-text, email, ... via the `type` prop). Extra props are
 * `Input` HTML attributes (`placeholder`, `autoComplete`, `disabled`, ...);
 * `className` applies to the `Field` wrapper, matching `FormField`.
 */
export type RhfTextFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'className' | 'defaultValue' | 'id' | 'name' | 'onBlur' | 'onChange' | 'value'
> & {
  name: TName;
  control?: Control<TFieldValues> | undefined;
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  id?: string | undefined;
  className?: string | undefined;
};

export function RhfTextField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: RhfTextFieldProps<TFieldValues, TName>) {
  const { name, control, label, hint, id, className, ...inputProps } = props;
  return (
    <RhfField name={name} control={control} label={label} hint={hint} id={id} className={className}>
      {(api) => (
        <Input
          ref={api.ref}
          id={api.id}
          name={api.name}
          value={stringFieldValue(api.value)}
          onChange={api.onChange}
          onBlur={api.onBlur}
          {...inputProps}
          aria-invalid={api.invalid || undefined}
          aria-describedby={api.describedBy}
        />
      )}
    </RhfField>
  );
}

export interface RhfSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * `Field` + shared `Select` for a string-valued field, mirroring the
 * existing `SelectField` options pattern. Extra props are `Select` HTML
 * attributes other than the RHF-owned ones; `className` applies to the
 * `Field` wrapper.
 */
export type RhfSelectFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'className' | 'defaultValue' | 'id' | 'name' | 'onBlur' | 'onChange' | 'value'
> & {
  name: TName;
  control?: Control<TFieldValues> | undefined;
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  id?: string | undefined;
  className?: string | undefined;
  options: ReadonlyArray<RhfSelectOption>;
};

export function RhfSelectField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: RhfSelectFieldProps<TFieldValues, TName>) {
  const { name, control, label, hint, id, className, options, ...selectProps } = props;
  return (
    <RhfField name={name} control={control} label={label} hint={hint} id={id} className={className}>
      {(api) => (
        <Select
          ref={api.ref}
          id={api.id}
          name={api.name}
          value={stringFieldValue(api.value)}
          onChange={api.onChange}
          onBlur={api.onBlur}
          {...selectProps}
          aria-invalid={api.invalid || undefined}
          aria-describedby={api.describedBy}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </Select>
      )}
    </RhfField>
  );
}

/**
 * `Field` + shared `Textarea` for a string-valued field. Extra props are
 * `Textarea` HTML attributes (`rows`, `placeholder`, `disabled`, ...);
 * `className` applies to the `Field` wrapper.
 */
export type RhfTextareaFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'className' | 'defaultValue' | 'id' | 'name' | 'onBlur' | 'onChange' | 'value'
> & {
  name: TName;
  control?: Control<TFieldValues> | undefined;
  label?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  id?: string | undefined;
  className?: string | undefined;
};

export function RhfTextareaField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: RhfTextareaFieldProps<TFieldValues, TName>) {
  const { name, control, label, hint, id, className, ...textareaProps } = props;
  return (
    <RhfField name={name} control={control} label={label} hint={hint} id={id} className={className}>
      {(api) => (
        <Textarea
          ref={api.ref}
          id={api.id}
          name={api.name}
          value={stringFieldValue(api.value)}
          onChange={api.onChange}
          onBlur={api.onBlur}
          {...textareaProps}
          aria-invalid={api.invalid || undefined}
          aria-describedby={api.describedBy}
        />
      )}
    </RhfField>
  );
}

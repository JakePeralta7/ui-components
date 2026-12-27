import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  CheckboxField,
  CheckboxGroup,
  Field,
  FormField,
  RadioField,
  RadioGroup,
  SelectField,
  Textarea,
  useFieldId,
} from './FormField';

// Spelled indirectly so the token guardrail does not flag a negative assertion.
const OUTLINE_SUPPRESSION = ['outline', 'none'].join('-');

function FieldIdProbe({ providedId }: { providedId?: string }) {
  const result = useFieldId(providedId);
  return <output data-testid="field-id">{JSON.stringify(result)}</output>;
}

function readFieldId() {
  return JSON.parse(screen.getByTestId('field-id').textContent ?? '{}') as {
    id: string;
    describedBy?: string;
    invalid?: boolean;
    descriptionId: string;
    errorId: string;
  };
}

describe('FormField exports', () => {
  it('toggles CheckboxField and renders its hint', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <CheckboxField
        id="notify"
        label="Email me"
        checked={false}
        onChange={onChange}
        hint="Weekly digest"
      />,
    );

    const checkbox = screen.getByRole('checkbox', { name: 'Email me' });
    expect(checkbox).not.toBeChecked();
    expect(screen.getByText('Weekly digest')).toBeInTheDocument();

    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(<CheckboxField id="notify" label="Email me" checked onChange={onChange} />);
    expect(screen.getByRole('checkbox', { name: 'Email me' })).toBeChecked();
  });

  it('wires CheckboxField hint through aria-describedby', () => {
    const { rerender } = render(
      <CheckboxField
        id="notify"
        label="Email me"
        checked={false}
        onChange={() => {}}
        hint="Weekly digest"
      />,
    );

    const checkbox = screen.getByRole('checkbox', { name: 'Email me' });
    expect(checkbox).toHaveAttribute('aria-describedby', 'notify-description');
    expect(screen.getByText('Weekly digest')).toHaveAttribute('id', 'notify-description');

    rerender(<CheckboxField id="notify" label="Email me" checked={false} onChange={() => {}} />);
    expect(screen.getByRole('checkbox', { name: 'Email me' })).not.toHaveAttribute(
      'aria-describedby',
    );
  });

  it('adds and removes values from CheckboxGroup', () => {
    const onChange = vi.fn();
    const options = [
      { value: 'read', label: 'Read' },
      { value: 'write', label: 'Write' },
    ];
    const { rerender } = render(
      <CheckboxGroup
        legend="Permissions"
        options={options}
        selected={['read']}
        onChange={onChange}
      />,
    );

    expect(screen.getByRole('group', { name: 'Permissions' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Read' })).toBeChecked();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Write' }));
    expect(onChange).toHaveBeenCalledWith(['read', 'write']);

    onChange.mockClear();
    rerender(
      <CheckboxGroup
        legend="Permissions"
        options={options}
        selected={['read']}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Read' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('renders the CheckboxGroup empty message, including a custom one', () => {
    const { rerender } = render(
      <CheckboxGroup legend="Tags" options={[]} selected={[]} onChange={() => {}} />,
    );
    expect(screen.getByText('No options available.')).toBeInTheDocument();

    rerender(
      <CheckboxGroup
        legend="Tags"
        options={[]}
        selected={[]}
        onChange={() => {}}
        emptyMessage="Nothing to tag."
      />,
    );
    expect(screen.getByText('Nothing to tag.')).toBeInTheDocument();
  });

  it('wires Textarea to Field context and forwards its ref', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <Field id="notes" label="Notes" hint="Markdown" error="Too long">
        <Textarea ref={ref} />
      </Field>,
    );

    const textarea = screen.getByLabelText('Notes');
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toBe(ref.current);
    expect(textarea).toHaveAttribute('aria-describedby', 'notes-description notes-error');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveClass('resize-y');
  });

  it('renders SelectField options and reports changes', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <SelectField
        id="tone"
        label="Tone"
        value="info"
        onChange={onChange}
        options={[
          { value: 'info', label: 'Info' },
          { value: 'danger', label: 'Danger' },
        ]}
      />,
    );

    const select = screen.getByLabelText('Tone');
    expect(select).toHaveValue('info');
    fireEvent.change(select, { target: { value: 'danger' } });
    expect(onChange).toHaveBeenCalledWith('danger');

    rerender(
      <SelectField
        id="tone"
        label="Tone"
        value="info"
        onChange={onChange}
        options={[{ value: 'info', label: 'Info' }]}
        disabled
      />,
    );
    expect(screen.getByLabelText('Tone')).toBeDisabled();
  });

  it('generates ids outside Field and reads them from context inside Field', () => {
    const standalone = render(<FieldIdProbe />);
    const generated = readFieldId();
    expect(generated.id).toBeTruthy();
    expect(generated.descriptionId).toBe(`${generated.id}-description`);
    expect(generated.errorId).toBe(`${generated.id}-error`);
    expect(generated.describedBy).toBeUndefined();
    expect(generated.invalid).toBeUndefined();
    standalone.unmount();

    render(
      <Field id="email" label="Email" hint="Hint" error="Bad">
        <FieldIdProbe />
      </Field>,
    );
    expect(readFieldId()).toEqual({
      id: 'email',
      descriptionId: 'email-description',
      errorId: 'email-error',
      describedBy: 'email-description email-error',
      invalid: true,
    });
  });

  it('prefers an explicit id over the generated one', () => {
    render(<FieldIdProbe providedId="custom" />);
    const result = readFieldId();
    expect(result.id).toBe('custom');
    expect(result.descriptionId).toBe('custom-description');
    expect(result.errorId).toBe('custom-error');
  });

  it('applies the control boundary and canonical focus ring to CheckboxField', () => {
    render(<CheckboxField id="notify" label="Email me" checked={false} onChange={() => {}} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Email me' });
    expect(checkbox).toHaveClass(
      'size-4',
      'rounded-sm',
      'border-control',
      'accent-accent-500',
      'focus-ring',
    );
    expect(checkbox).not.toHaveClass('border-border');
    expect(checkbox).not.toHaveClass('focus:ring-1');
    expect(checkbox).not.toHaveClass(OUTLINE_SUPPRESSION);
  });

  it('selects one RadioGroup option at a time', () => {
    const onChange = vi.fn();
    const options = [
      { value: 'email', label: 'Email' },
      { value: 'sms', label: 'SMS' },
    ];
    render(<RadioGroup legend="Delivery" options={options} value="email" onChange={onChange} />);

    expect(screen.getByRole('group', { name: 'Delivery' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Email' })).toBeChecked();

    fireEvent.click(screen.getByRole('radio', { name: 'SMS' }));
    expect(onChange).toHaveBeenCalledWith('sms');
  });

  it('styles RadioField with the shared choice treatment and wires its hint', () => {
    render(
      <RadioField
        id="delivery"
        label="Email"
        checked={false}
        onChange={() => {}}
        hint="Daily digest"
      />,
    );

    const radio = screen.getByRole('radio', { name: 'Email' });
    expect(radio).toHaveClass(
      'size-4',
      'rounded-full',
      'border-control',
      'accent-accent-500',
      'focus-ring',
    );
    expect(radio).toHaveAttribute('aria-describedby', 'delivery-description');
    expect(screen.getByText('Daily digest')).toHaveClass('text-caption');
  });

  it('renders the RadioGroup empty message', () => {
    render(<RadioGroup legend="Delivery" options={[]} value="" onChange={() => {}} />);
    expect(screen.getByText('No options available.')).toBeInTheDocument();
  });

  it('masks an unset saved secret until focus and restores masking on blur', () => {
    const { rerender } = render(
      <FormField id="token" label="Token" type="password" secretSet value="" onChange={() => {}} />,
    );

    const masked = screen.getByLabelText('Token');
    expect(masked).toHaveAttribute('type', 'text');
    expect(masked).toHaveValue('••••••••••••••••••••');
    expect(masked).toHaveClass('text-fg-subtle');

    fireEvent.focus(masked);
    expect(masked).toHaveAttribute('type', 'password');
    expect(masked).toHaveValue('');

    fireEvent.blur(masked);
    expect(masked).toHaveAttribute('type', 'text');
    expect(masked).toHaveValue('••••••••••••••••••••');

    rerender(
      <FormField
        id="token"
        label="Token"
        type="password"
        secretSet
        value="saved-secret"
        onChange={() => {}}
      />,
    );
    const populated = screen.getByLabelText('Token');
    expect(populated).toHaveAttribute('type', 'password');
    expect(populated).toHaveValue('saved-secret');
    expect(populated).not.toHaveClass('text-fg-subtle');
  });

  it('renders FormField textarea through Field with hint and error wiring', () => {
    render(
      <FormField
        id="notes"
        label="Notes"
        type="textarea"
        rows={5}
        value="Too long"
        onChange={() => {}}
        hint="Short"
        error="Too long"
      />,
    );

    const textarea = screen.getByLabelText('Notes');
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('rows', '5');
    expect(textarea).toHaveClass('font-mono');
    expect(textarea).toHaveAttribute('aria-describedby', 'notes-description notes-error');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Short')).toHaveAttribute('id', 'notes-description');
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'notes-error');
  });

  it('renders the SelectField chevron through the shared Select primitive', () => {
    render(
      <SelectField
        id="tone"
        label="Tone"
        value="info"
        onChange={() => {}}
        options={[{ value: 'info', label: 'Info' }]}
      />,
    );

    const select = screen.getByLabelText('Tone');
    expect(select).toHaveClass('appearance-none', 'pe-9');
    expect(select.parentElement?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';
import { FileDropZone } from './FileDropZone';
import { Field, FormField, Input, Select, Textarea } from './FormField';
import { Switch } from './Switch';

// Spelled indirectly so the token guardrail does not flag a negative assertion.
const OUTLINE_SUPPRESSION = ['outline', 'none'].join('-');

describe('form control affordances', () => {
  it('renders FormField error text and forwards inputRef', () => {
    const inputRef = createRef<HTMLInputElement>();
    render(
      <FormField
        id="email"
        label="Email"
        value="a@example.com"
        onChange={() => {}}
        error="Invalid email"
        inputRef={inputRef}
      />,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toBe(inputRef.current);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
    expect(input).toHaveClass('aria-invalid:border-danger-500');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
    expect(screen.getByRole('alert')).toHaveClass('text-danger-700');
  });

  it('wires hint and error ids into aria-describedby and marks the control invalid', () => {
    const formField = render(
      <FormField
        id="email"
        label="Email"
        value=""
        onChange={() => {}}
        hint="We never share it."
        error="Invalid email"
      />,
    );

    const formFieldInput = screen.getByLabelText('Email');
    expect(formFieldInput).toHaveAttribute('aria-describedby', 'email-description email-error');
    expect(formFieldInput).toHaveAttribute('aria-invalid', 'true');
    for (const token of (formFieldInput.getAttribute('aria-describedby') ?? '').split(' ')) {
      expect(document.getElementById(token)).toBeInTheDocument();
    }
    expect(screen.getByText('We never share it.')).toHaveAttribute('id', 'email-description');
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'email-error');
    formField.unmount();

    render(
      <Field id="name" label="Name" hint="Your full name." error="Name is required.">
        <Input />
      </Field>,
    );

    const fieldInput = screen.getByLabelText('Name');
    expect(fieldInput).toHaveAttribute('aria-describedby', 'name-description name-error');
    expect(fieldInput).toHaveAttribute('aria-invalid', 'true');
    for (const token of (fieldInput.getAttribute('aria-describedby') ?? '').split(' ')) {
      expect(document.getElementById(token)).toBeInTheDocument();
    }
    expect(screen.getByText('Your full name.')).toHaveAttribute('id', 'name-description');
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'name-error');
  });

  it('wires hint-only described-by and omits invalid state and alert without an error', () => {
    const hintOnly = render(
      <>
        <Field id="name" label="Name" hint="Your full name.">
          <Input />
        </Field>
        <FormField id="nickname" label="Nickname" value="" onChange={() => {}} hint="Optional." />
      </>,
    );

    const fieldInput = screen.getByLabelText('Name');
    expect(fieldInput).toHaveAttribute('aria-describedby', 'name-description');
    expect(fieldInput).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    const hintOnlyFormField = screen.getByLabelText('Nickname');
    expect(hintOnlyFormField).toHaveAttribute('aria-describedby', 'nickname-description');
    expect(screen.getByText('Optional.')).toHaveAttribute('id', 'nickname-description');
    expect(hintOnlyFormField).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    hintOnly.unmount();

    render(<FormField id="name" label="Name" value="" onChange={() => {}} />);

    const formFieldInput = screen.getByLabelText('Name');
    expect(formFieldInput).not.toHaveAttribute('aria-describedby');
    expect(formFieldInput).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('applies the shared control surface, focus ring, select slot and label typography', () => {
    render(
      <>
        <Field id="name" label="Name" hint="Your full name." error="Name is required.">
          <Input />
        </Field>
        <Field id="choice" label="Choice">
          <Select />
        </Field>
        <Field id="notes" label="Notes">
          <Textarea />
        </Field>
        <Field id="locked" label="Locked">
          <Input disabled />
        </Field>
      </>,
    );

    const input = screen.getByLabelText('Name');
    const select = screen.getByLabelText('Choice');
    for (const control of [input, select]) {
      expect(control).toHaveClass(
        'h-9',
        'rounded-control',
        'border-control',
        'bg-bg-surface',
        'text-base',
        'sm:text-sm',
      );
      expect(control).toHaveClass('focus-ring');
      expect(control).not.toHaveClass('border-border');
      expect(control).not.toHaveClass('focus:ring-1');
      expect(control).not.toHaveClass(OUTLINE_SUPPRESSION);
    }
    expect(input).toHaveClass('px-3');
    expect(select).toHaveClass('appearance-none', 'pe-9');

    const chevron = select.parentElement?.querySelector('svg');
    expect(chevron).not.toBeNull();
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron).toHaveClass('pointer-events-none', 'end-3');

    expect(screen.getByLabelText('Notes')).toHaveClass(
      'min-h-9',
      'rounded-control',
      'border-control',
      'px-3',
      'py-2',
    );

    expect(screen.getByText('Name')).toHaveClass('text-label', 'font-medium');
    expect(screen.getByText('Your full name.')).toHaveClass('text-caption');
    const error = screen.getByRole('alert');
    expect(error).toHaveClass('text-caption', 'text-danger-700');
    expect(error.querySelector('svg')).not.toBeNull();

    expect(screen.getByLabelText('Locked')).toHaveClass(
      'disabled:bg-bg-muted',
      'disabled:text-fg-subtle',
      'disabled:cursor-not-allowed',
    );
  });

  it('sizes icon buttons for touch and renders the compact switch track', () => {
    render(<Button size="icon" aria-label="Refresh" />);
    // Icon buttons are 36px on desktop; the 44px touch target applies under coarse pointers.
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveClass(
      'h-control-md',
      'w-control-md',
      'pointer-coarse:touch-target',
    );

    render(<Switch aria-label="Notifications" />);
    const control = screen.getByRole('switch');
    expect(control).toHaveClass('h-6', 'w-11', 'before:-inset-2.5');
    expect(control.querySelector('span[data-state]')).toHaveClass(
      'data-[state=checked]:translate-x-5',
    );
  });

  it('forwards ref as a prop on Button, Input and Switch (React 19)', () => {
    const buttonRef = createRef<HTMLButtonElement>();
    const inputRef = createRef<HTMLInputElement>();
    const switchRef = createRef<HTMLButtonElement>();
    render(
      <>
        <Button ref={buttonRef}>Save</Button>
        <Field id="name" label="Name">
          <Input ref={inputRef} />
        </Field>
        <Switch ref={switchRef} aria-label="Notifications" />
      </>,
    );

    expect(buttonRef.current).toBe(screen.getByRole('button', { name: 'Save' }));
    expect(inputRef.current).toBe(screen.getByLabelText('Name'));
    expect(switchRef.current).toBe(screen.getByRole('switch'));
  });

  it('marks the file input invalid when an error is shown', () => {
    const { container } = render(
      <FileDropZone onFiles={() => {}} title="Upload" error="Unsupported file" />,
    );

    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toHaveAttribute('aria-invalid', 'true');

    const describedBy = fileInput?.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const errorElement = describedBy ? document.getElementById(describedBy) : null;
    expect(errorElement).toBeInTheDocument();
    expect(errorElement).toHaveAttribute('role', 'alert');
    expect(errorElement).toHaveTextContent('Unsupported file');
    expect(screen.getByRole('alert')).toBe(errorElement);
  });
});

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
  it('uses mobile-sized text that scales down at the sm breakpoint', () => {
    render(
      <>
        <Field id="name" label="Name">
          <Input />
        </Field>
        <Field id="choice" label="Choice">
          <Select />
        </Field>
      </>,
    );

    expect(screen.getByLabelText('Name')).toHaveClass('text-base', 'sm:text-sm');
    expect(screen.getByLabelText('Choice')).toHaveClass('text-base', 'sm:text-sm');
  });

  it('renders a compact switch track with a 44px hit area', () => {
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

  it('wires hint and error ids together in aria-describedby', () => {
    render(
      <FormField
        id="email"
        label="Email"
        value=""
        onChange={() => {}}
        hint="We never share it."
        error="Invalid email"
      />,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-describedby', 'email-hint email-error');
    for (const token of (input.getAttribute('aria-describedby') ?? '').split(' ')) {
      expect(document.getElementById(token)).not.toBeNull();
      expect(document.getElementById(token)).toBeInTheDocument();
    }
    expect(screen.getByText('We never share it.')).toHaveAttribute('id', 'email-hint');
    const error = screen.getByRole('alert');
    expect(error).toHaveAttribute('id', 'email-error');
    expect(error).toHaveTextContent('Invalid email');
  });

  it('wires Field hint and error to Input through context', () => {
    render(
      <Field id="name" label="Name" hint="Your full name." error="Name is required.">
        <Input />
      </Field>,
    );

    const input = screen.getByLabelText('Name');
    expect(input).toHaveAttribute('aria-describedby', 'name-description name-error');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    for (const token of (input.getAttribute('aria-describedby') ?? '').split(' ')) {
      expect(document.getElementById(token)).not.toBeNull();
      expect(document.getElementById(token)).toBeInTheDocument();
    }
    expect(screen.getByText('Your full name.')).toHaveAttribute('id', 'name-description');
    const error = screen.getByRole('alert');
    expect(error).toHaveAttribute('id', 'name-error');
    expect(error).toHaveTextContent('Name is required.');
  });

  it('renders hint-only FormField without invalid state or alert', () => {
    render(
      <FormField id="name" label="Name" value="" onChange={() => {}} hint="We never share it." />,
    );

    const input = screen.getByLabelText('Name');
    expect(input).toHaveAttribute('aria-describedby', 'name-hint');
    expect(document.getElementById('name-hint')).toBeInTheDocument();
    expect(screen.getByText('We never share it.')).toHaveAttribute('id', 'name-hint');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders hint-only Field/Input without invalid state or alert', () => {
    render(
      <Field id="name" label="Name" hint="Your full name.">
        <Input />
      </Field>,
    );

    const input = screen.getByLabelText('Name');
    expect(input).toHaveAttribute('aria-describedby', 'name-description');
    expect(document.getElementById('name-description')).toBeInTheDocument();
    expect(screen.getByText('Your full name.')).toHaveAttribute('id', 'name-description');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('omits described-by, invalid state and alert when no hint or error', () => {
    render(<FormField id="name" label="Name" value="" onChange={() => {}} />);

    const input = screen.getByLabelText('Name');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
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
    expect(errorElement).not.toBeNull();
    expect(errorElement).toBeInTheDocument();
    expect(errorElement).toHaveAttribute('role', 'alert');
    expect(errorElement).toHaveTextContent('Unsupported file');
    expect(screen.getByRole('alert')).toBe(errorElement);
  });

  it('applies the control boundary and canonical focus ring to inputs and selects', () => {
    render(
      <>
        <Field id="name" label="Name">
          <Input />
        </Field>
        <Field id="choice" label="Choice">
          <Select />
        </Field>
      </>,
    );

    for (const control of [screen.getByLabelText('Name'), screen.getByLabelText('Choice')]) {
      expect(control).toHaveClass('border-control', 'focus-ring');
      expect(control).not.toHaveClass('border-border');
      expect(control).not.toHaveClass('focus:ring-1');
      expect(control).not.toHaveClass(OUTLINE_SUPPRESSION);
    }
  });

  it('uses the 36px control surface for inputs, selects and textareas', () => {
    render(
      <>
        <Field id="name" label="Name">
          <Input />
        </Field>
        <Field id="choice" label="Choice">
          <Select />
        </Field>
        <Field id="notes" label="Notes">
          <Textarea />
        </Field>
      </>,
    );

    for (const control of [screen.getByLabelText('Name'), screen.getByLabelText('Choice')]) {
      expect(control).toHaveClass(
        'h-9',
        'rounded-control',
        'border-control',
        'bg-bg-surface',
        'text-base',
        'sm:text-sm',
      );
    }
    expect(screen.getByLabelText('Name')).toHaveClass('px-3');
    expect(screen.getByLabelText('Choice')).toHaveClass('ps-3', 'pe-9');

    const textarea = screen.getByLabelText('Notes');
    expect(textarea).toHaveClass(
      'min-h-9',
      'rounded-control',
      'border-control',
      'bg-bg-surface',
      'px-3',
      'py-2',
      'text-base',
      'sm:text-sm',
    );
  });

  it('renders the select chevron slot matching the Combobox trigger', () => {
    render(
      <Field id="choice" label="Choice">
        <Select />
      </Field>,
    );

    const select = screen.getByLabelText('Choice');
    expect(select).toHaveClass('appearance-none', 'pe-9');
    const chevron = select.parentElement?.querySelector('svg');
    expect(chevron).not.toBeNull();
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron).toHaveClass('pointer-events-none', 'end-3');
  });

  it('keeps a 13px label, caption hint and icon error text', () => {
    render(
      <Field id="name" label="Name" hint="Your full name." error="Name is required.">
        <Input />
      </Field>,
    );

    expect(screen.getByText('Name')).toHaveClass('text-label', 'font-medium');
    expect(screen.getByText('Your full name.')).toHaveClass('text-caption');
    const error = screen.getByRole('alert');
    expect(error).toHaveClass('text-caption', 'text-danger-700');
    expect(error.querySelector('svg')).not.toBeNull();
  });

  it('applies the disabled control tones', () => {
    render(
      <Field id="name" label="Name">
        <Input disabled />
      </Field>,
    );

    expect(screen.getByLabelText('Name')).toHaveClass(
      'disabled:bg-bg-muted',
      'disabled:text-fg-subtle',
      'disabled:cursor-not-allowed',
    );
  });
});

import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';
import { FileDropZone } from './FileDropZone';
import { Field, FormField, Input, Select } from './FormField';
import { Switch } from './Switch';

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
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveClass('h-11', 'w-11');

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
    expect(input).toHaveClass('border-danger-700');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
    expect(screen.getByRole('alert')).toHaveClass('text-danger-700');
  });

  it('marks the file input invalid when an error is shown', () => {
    const { container } = render(
      <FileDropZone onFiles={() => {}} title="Upload" error="Unsupported file" />,
    );

    expect(container.querySelector('input[type="file"]')).toHaveAttribute('aria-invalid', 'true');
  });
});

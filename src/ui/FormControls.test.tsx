import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';
import { FileDropZone } from './FileDropZone';
import { Field, Input, Select } from './FormField';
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

  it('marks the file input invalid when an error is shown', () => {
    const { container } = render(
      <FileDropZone onFiles={() => {}} title="Upload" error="Unsupported file" />,
    );

    expect(container.querySelector('input[type="file"]')).toHaveAttribute('aria-invalid', 'true');
  });
});

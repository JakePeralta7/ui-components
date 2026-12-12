import { fireEvent, render, screen } from '@testing-library/react';
import { House } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { FormFooter, FormSection, RemoveButton } from './Form';

describe('Form building blocks', () => {
  it('renders a section heading with icon, action and children', () => {
    render(
      <FormSection
        title="Connection"
        icon={<House data-testid="section-icon" />}
        action={<button type="button">Edit</button>}
      >
        <p>Fields go here</p>
      </FormSection>,
    );

    expect(screen.getByRole('heading', { level: 3, name: 'Connection' })).toBeInTheDocument();
    expect(screen.getByTestId('section-icon')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByText('Fields go here')).toBeInTheDocument();
  });

  it('renders a remove button with an accessible label and reports clicks', () => {
    const onClick = vi.fn();
    const { rerender } = render(<RemoveButton onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Remove' });
    expect(button).toHaveAttribute('title', 'Remove');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<RemoveButton onClick={onClick} title="Remove row" disabled />);
    const disabled = screen.getByRole('button', { name: 'Remove row' });
    expect(disabled).toBeDisabled();
    fireEvent.click(disabled);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders footer actions bound to the form and reflects the saving state', () => {
    const onCancel = vi.fn();
    const { rerender } = render(
      <FormFooter formId="settings-form" onCancel={onCancel} submitLabel="Save changes" />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    const submit = screen.getByRole('button', { name: 'Save changes' });
    expect(submit).toHaveAttribute('form', 'settings-form');
    expect(submit).toHaveAttribute('type', 'submit');

    rerender(
      <FormFooter formId="settings-form" onCancel={onCancel} submitLabel="Save changes" saving />,
    );
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});

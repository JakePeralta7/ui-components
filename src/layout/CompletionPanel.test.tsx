import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CompletionPanel } from './CompletionPanel';

describe('CompletionPanel', () => {
  it('renders title, description, summary and fires the CTA', async () => {
    const user = userEvent.setup();
    const onCta = vi.fn();
    render(
      <CompletionPanel
        title="Setup complete"
        description="You can change these later in Settings."
        summaryItems={[
          { label: 'Username', value: 'operator' },
          { label: 'Password', value: 'supersecretvalue', masked: true },
        ]}
        ctaLabel="Open Plogger"
        onCta={onCta}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Setup complete' })).toBeInTheDocument();
    expect(screen.getByText('You can change these later in Settings.')).toBeInTheDocument();
    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.getByText('operator')).toBeInTheDocument();
    expect(screen.getByText('Password')).toBeInTheDocument();
    expect(screen.queryByText('supersecretvalue')).not.toBeInTheDocument();
    expect(screen.getByText('hidden')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open Plogger' }));
    expect(onCta).toHaveBeenCalledTimes(1);
  });

  it('forwards ref to the heading so consumers can move focus on completion', () => {
    const ref = createRef<HTMLHeadingElement>();
    render(
      <CompletionPanel title="Setup complete" ctaLabel="Open Plogger" onCta={vi.fn()} ref={ref} />,
    );

    const heading = screen.getByRole('heading', { name: 'Setup complete' });
    expect(ref.current).toBe(heading);
    expect(heading).toHaveAttribute('tabindex', '-1');

    ref.current?.focus();
    expect(heading).toHaveFocus();
  });

  it('disables the CTA while busy', () => {
    render(
      <CompletionPanel title="Setup complete" ctaLabel="Open Plogger" onCta={vi.fn()} ctaBusy />,
    );

    expect(screen.getByRole('button', { name: 'Open Plogger' })).toBeDisabled();
  });

  it('omits the summary list when no items are provided', () => {
    render(<CompletionPanel title="Setup complete" ctaLabel="Open Plogger" onCta={vi.fn()} />);

    expect(screen.queryByRole('term')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Setup complete' })).toBeInTheDocument();
  });
});

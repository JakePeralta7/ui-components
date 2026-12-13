import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SetupStep } from './SetupStep';
import { SetupWizard, type SetupWizardProps } from './SetupWizard';

const steps: SetupWizardProps['steps'] = [
  { id: 'account', label: 'Account' },
  { id: 'config', label: 'Configuration' },
  { id: 'review', label: 'Review' },
];

const headings: Record<string, string> = {
  account: 'Create admin account',
  config: 'Required configuration',
  review: 'Finish setup',
};

function wizard(currentStepId: string, overrides: Partial<SetupWizardProps> = {}) {
  const props: SetupWizardProps = {
    steps,
    currentStepId,
    onContinue: vi.fn(),
    onBack: vi.fn(),
    primaryAction: { label: 'Continue' },
    children: (
      <SetupStep heading={headings[currentStepId] ?? 'Unknown step'} intro="Intro copy.">
        Step body
      </SetupStep>
    ),
    ...overrides,
  };
  return render(<SetupWizard {...props} />);
}

describe('SetupWizard step indicator', () => {
  it('renders steps with aria-current, derived states and "Step n of x"', () => {
    wizard('config');

    const nav = screen.getByRole('navigation', { name: 'Setup steps' });
    expect(within(nav).getByText('Account (complete)')).toBeInTheDocument();
    expect(within(nav).getByText('Configuration')).toBeInTheDocument();
    expect(within(nav).getByText('Review')).toBeInTheDocument();
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();

    const items = within(nav).getAllByRole('listitem');
    expect(items[0]).not.toHaveAttribute('aria-current');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[2]).not.toHaveAttribute('aria-current');
  });

  it('shows explicit error state for a step', () => {
    wizard('config', {
      steps: [
        { id: 'account', label: 'Account', status: 'complete' },
        { id: 'config', label: 'Configuration', status: 'error' },
        { id: 'review', label: 'Review' },
      ],
    });

    expect(screen.getByText('Configuration (error)')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
  });

  it('never makes the indicator clickable', () => {
    wizard('account');

    const nav = screen.getByRole('navigation', { name: 'Setup steps' });
    expect(within(nav).queryByRole('button')).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link')).not.toBeInTheDocument();
  });

  it('hides the indicator for a single-step wizard', () => {
    wizard('account', { steps: [{ id: 'account', label: 'Account' }] });

    expect(screen.queryByRole('navigation', { name: 'Setup steps' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Step 1 of/)).not.toBeInTheDocument();
  });

  it('omits the "Step n of x" counter when the current step is unknown', () => {
    wizard('missing');

    expect(screen.queryByText(/Step \d+ of/)).not.toBeInTheDocument();
  });
});

describe('SetupWizard focus management', () => {
  it('focuses the step heading on step change, not on initial mount', () => {
    const { rerender } = wizard('account');
    const firstHeading = screen.getByRole('heading', { name: 'Create admin account' });
    expect(firstHeading).not.toHaveFocus();

    rerender(
      <SetupWizard
        steps={steps}
        currentStepId="config"
        onContinue={vi.fn()}
        onBack={vi.fn()}
        primaryAction={{ label: 'Continue' }}
      >
        <SetupStep heading="Required configuration" intro="Intro copy.">
          Step body
        </SetupStep>
      </SetupWizard>,
    );

    expect(screen.getByRole('heading', { name: 'Required configuration' })).toHaveFocus();
  });
});

describe('SetupWizard navigation', () => {
  it('hides Back on the first step and shows it afterwards', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const { rerender } = wizard('account', { onBack });

    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();

    rerender(
      <SetupWizard
        steps={steps}
        currentStepId="config"
        onContinue={vi.fn()}
        onBack={onBack}
        primaryAction={{ label: 'Continue' }}
      >
        <SetupStep heading="Required configuration">Step body</SetupStep>
      </SetupWizard>,
    );

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('fires onContinue from the primary button', async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    wizard('account', { onContinue });

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('renders Skip only when onSkip is provided', async () => {
    const user = userEvent.setup();
    const onSkip = vi.fn();
    const { rerender } = wizard('account');

    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeInTheDocument();

    rerender(
      <SetupWizard
        steps={steps}
        currentStepId="account"
        onContinue={vi.fn()}
        onSkip={onSkip}
        primaryAction={{ label: 'Continue' }}
      >
        <SetupStep heading="Create admin account">Step body</SetupStep>
      </SetupWizard>,
    );

    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('disables the primary button when primaryAction.disabled is set, without busy state', async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    wizard('account', {
      onContinue,
      primaryAction: { label: 'Continue', disabled: true },
    });

    const primary = screen.getByRole('button', { name: 'Continue' });
    expect(primary).toBeDisabled();
    expect(primary).not.toHaveAttribute('aria-busy');

    await user.click(primary);
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('shows busyLabel, disables actions and sets aria-busy while busy', () => {
    wizard('config', {
      onSkip: vi.fn(),
      primaryAction: { label: 'Continue', busy: true, busyLabel: 'Saving…' },
    });

    const primary = screen.getByRole('button', { name: 'Saving…' });
    expect(primary).toBeDisabled();
    expect(primary).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Skip' })).toBeDisabled();
  });
});

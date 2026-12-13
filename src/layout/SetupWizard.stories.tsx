import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { SetupStep } from './SetupStep';
import { SetupWizard, type SetupWizardStep } from './SetupWizard';

const steps: SetupWizardStep[] = [
  { id: 'account', label: 'Account' },
  { id: 'config', label: 'Configuration' },
  { id: 'review', label: 'Review' },
];

const headings: Record<string, string> = {
  account: 'Create admin account',
  config: 'Required configuration',
  review: 'Finish setup',
};

const meta = {
  title: 'Layout/SetupWizard',
  component: SetupWizard,
  args: {
    steps,
    currentStepId: 'account',
    onContinue: () => {},
    primaryAction: { label: 'Continue' },
    children: (
      <SetupStep heading="Create admin account" intro="Choose a username and password.">
        <p className="text-body text-fg-muted">Step fields go here.</p>
      </SetupStep>
    ),
  },
  decorators: [(Story) => <div className="max-w-lg">{Story()}</div>],
} satisfies Meta<typeof SetupWizard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SecondStepWithError: Story = {
  args: {
    currentStepId: 'config',
    steps: [
      { id: 'account', label: 'Account', status: 'complete' },
      { id: 'config', label: 'Configuration', status: 'error' },
      { id: 'review', label: 'Review' },
    ],
    onBack: () => {},
    onSkip: () => {},
    primaryAction: { label: 'Save and continue' },
    children: (
      <SetupStep heading="Required configuration" intro="These settings are required to continue.">
        <p className="text-body text-fg-muted">Step fields go here.</p>
      </SetupStep>
    ),
  },
};

export const Busy: Story = {
  args: {
    currentStepId: 'review',
    primaryAction: { label: 'Finish setup', busy: true, busyLabel: 'Finishing…' },
    onBack: () => {},
    children: (
      <SetupStep heading="Finish setup" intro="Review the summary, then finish.">
        <p className="text-body text-fg-muted">Summary goes here.</p>
      </SetupStep>
    ),
  },
};

/** Interactive demo: Continue/Back advance local state and focus moves to the new heading. */
export const Interactive: Story = {
  render: () => {
    const [currentStepId, setCurrentStepId] = useState('account');
    const index = steps.findIndex((step) => step.id === currentStepId);
    return (
      <SetupWizard
        steps={steps}
        currentStepId={currentStepId}
        onBack={() => setCurrentStepId(steps[Math.max(0, index - 1)]?.id ?? 'account')}
        onContinue={() =>
          setCurrentStepId(steps[Math.min(steps.length - 1, index + 1)]?.id ?? 'review')
        }
        primaryAction={{
          label: currentStepId === 'review' ? 'Finish setup' : 'Continue',
        }}
      >
        <SetupStep heading={headings[currentStepId] ?? 'Setup'} intro="Use Continue and Back.">
          <p className="text-body text-fg-muted">Step fields go here.</p>
        </SetupStep>
      </SetupWizard>
    );
  },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { FlaskConical } from 'lucide-react';
import { ErrorSummary } from './ErrorSummary';
import { FirstRunShell } from './FirstRunShell';

const meta = {
  title: 'Layout/FirstRunShell',
  component: FirstRunShell,
  args: {
    appName: 'Plogger',
    title: 'Set up Plogger',
    icon: <FlaskConical size={20} />,
    footerMeta: <span>First access is protected by a single-use setup token.</span>,
    children: <p className="text-body text-fg-muted">Setup form goes here.</p>,
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof FirstRunShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Embedded: Story = {
  args: { variant: 'embedded' },
  decorators: [
    (Story) => (
      <div className="bg-bg-app p-6">
        <div className="mx-auto max-w-lg">
          <p className="mb-4 text-small text-fg-muted">
            Embedded in an existing settings page — no page background or brand row.
          </p>
          {Story()}
        </div>
      </div>
    ),
  ],
};

export const WithErrorSummary: Story = {
  args: {
    errorRegion: (
      <ErrorSummary
        errors={[
          { fieldId: 'setup-token', message: 'Setup token is invalid or expired' },
          { message: 'Check the token in the server logs and try again' },
        ]}
      />
    ),
    children: (
      <div>
        <label htmlFor="setup-token" className="mb-1 block text-sm font-medium text-fg-muted">
          Setup token
        </label>
        <input
          id="setup-token"
          className="w-full rounded-lg border border-border bg-bg-surface px-3 py-2 text-sm text-fg"
          placeholder="Paste the token from the server logs"
        />
      </div>
    ),
  },
};

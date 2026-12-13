import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorSummary } from './ErrorSummary';

const meta = {
  title: 'Layout/ErrorSummary',
  component: ErrorSummary,
  args: {
    errors: [
      { fieldId: 'password', message: 'Password must be at least 15 characters' },
      { message: 'Setup token is invalid or expired' },
    ],
  },
  decorators: [
    (Story) => (
      <div className="max-w-lg space-y-4">
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-fg-muted">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="w-full rounded-lg border border-border bg-bg-surface px-3 py-2 text-sm text-fg"
          />
        </div>
        {Story()}
      </div>
    ),
  ],
} satisfies Meta<typeof ErrorSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SingleProblem: Story = {
  args: { errors: [{ message: 'Setup token is invalid or expired' }] },
};
export const NoErrors: Story = { args: { errors: [] } };

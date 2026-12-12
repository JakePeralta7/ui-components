import type { Meta, StoryObj } from '@storybook/react-vite';
import { Loading, LoadingSpinner, Spinner } from './LoadingSpinner';

const meta = {
  title: 'UI/LoadingSpinner',
  component: LoadingSpinner,
} satisfies Meta<typeof LoadingSpinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inline: Story = {
  args: { text: 'Loading events…' },
};

export const NoMessage: Story = {};

export const FullPage: Story = {
  args: { fullPage: true, text: 'Signing in…' },
  parameters: { layout: 'fullscreen' },
};

/** `label` is a gateway-compatible alias for `text`. */
export const LabelAlias: Story = {
  args: { label: 'Loading rows' },
};

export const LoadingAlias: Story = {
  render: () => <Loading />,
  args: {},
};

export const SpinnerOnly: Story = {
  name: 'Spinner',
  render: () => <Spinner className="text-accent-500" />,
  args: {},
};

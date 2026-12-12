import type { Meta, StoryObj } from '@storybook/react-vite';
import { CopyButton } from './CopyButton';

const meta = {
  title: 'UI/CopyButton',
  component: CopyButton,
  args: { value: 'destination-8f42c1' },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IconOnly: Story = {};

export const WithLabel: Story = {
  args: { showLabel: true },
};

export const CustomLabel: Story = {
  args: { label: 'Copy destination ID', showLabel: true },
};

/** Icon-only buttons fade in when a surrounding `group` is hovered. */
export const InsideHoverGroup: Story = {
  render: () => (
    <div className="group flex items-center gap-2 rounded-md border border-border p-3">
      <code className="text-small text-fg">abc123</code>
      <CopyButton value="abc123" />
    </div>
  ),
  args: {},
};

/** The component renders nothing when there is no value to copy. */
export const EmptyValue: Story = {
  render: () => (
    <p className="text-small text-fg-muted">
      With an empty <code>value</code> the CopyButton renders nothing.
    </p>
  ),
  args: { value: '' },
};

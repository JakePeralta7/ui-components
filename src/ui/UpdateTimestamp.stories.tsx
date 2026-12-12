import type { Meta, StoryObj } from '@storybook/react-vite';
import { UpdateTimestamp } from './UpdateTimestamp';

function ago(minutes: number) {
  return new Date(Date.now() - minutes * 60_000);
}

const meta = {
  title: 'UI/UpdateTimestamp',
  component: UpdateTimestamp,
  args: { lastUpdated: null },
} satisfies Meta<typeof UpdateTimestamp>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NeverUpdated: Story = {};

export const JustNow: Story = {
  render: () => <UpdateTimestamp lastUpdated={new Date()} />,
};

export const MinutesAgo: Story = {
  render: () => <UpdateTimestamp lastUpdated={ago(12)} />,
};

export const HoursAgo: Story = {
  render: () => <UpdateTimestamp lastUpdated={ago(3 * 60)} />,
};

export const DaysAgo: Story = {
  render: () => <UpdateTimestamp lastUpdated={ago(2 * 24 * 60)} />,
};

export const Styled: Story = {
  render: () => <UpdateTimestamp lastUpdated={ago(5)} className="text-caption text-fg-subtle" />,
};

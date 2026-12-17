import type { Meta, StoryObj } from '@storybook/react-vite';
import { Database, ShieldCheck } from 'lucide-react';
import { SectionCard } from './SectionCard';

const meta = {
  title: 'UI/SectionCard',
  component: SectionCard,
  decorators: [(Story) => <div className="w-full max-w-160">{Story()}</div>],
  args: {
    icon: <Database size={18} />,
    title: 'Delivery',
    description: 'How events reach your destinations.',
    children: <p className="text-small text-fg-muted">All systems operational.</p>,
  },
} satisfies Meta<typeof SectionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutDescription: Story = {
  render: () => (
    <SectionCard icon={<ShieldCheck size={18} />} title="Access">
      <p className="text-small text-fg-muted">Only workspace admins can edit these settings.</p>
    </SectionCard>
  ),
  args: {},
};

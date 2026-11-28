import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from './Card';

const meta = {
  title: 'UI/Card',
  component: Card,
  args: {
    children: (
      <div>
        <h3 className="font-semibold text-fg">Card title</h3>
        <p className="mt-1 text-sm text-fg-muted">A little supporting copy.</p>
      </div>
    ),
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'bordered'] },
    padding: { control: 'inline-radio', options: ['none', 'sm', 'md', 'lg'] },
  },
  decorators: [(Story) => <div className="w-[420px]">{Story()}</div>],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Bordered: Story = { args: { variant: 'bordered' } };
export const Compact: Story = { args: { padding: 'sm' } };

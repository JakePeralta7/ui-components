import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

const meta = {
  title: 'UI/Badge',
  component: Badge,
  args: { children: 'Active', variant: 'success' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['success', 'danger', 'warning', 'neutral'] },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};
export const Danger: Story = { args: { variant: 'danger', children: 'Failed' } };
export const Warning: Story = { args: { variant: 'warning', children: 'Retrying' } };
export const Neutral: Story = { args: { variant: 'neutral', children: 'Idle' } };

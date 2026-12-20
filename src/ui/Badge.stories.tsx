import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

const meta = {
  title: 'UI/Badge',
  component: Badge,
  args: { children: 'Active', variant: 'success' },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['success', 'danger', 'warning', 'info', 'neutral'],
    },
    dot: { control: 'boolean' },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};
export const Danger: Story = { args: { variant: 'danger', children: 'Failed' } };
export const Warning: Story = { args: { variant: 'warning', children: 'Retrying' } };
export const Info: Story = { args: { variant: 'info', children: 'Synced' } };
export const Neutral: Story = { args: { variant: 'neutral', children: 'Idle' } };

/** Additive `dot` prop: a 6px tone dot before the label. */
export const WithDot: Story = {
  args: { variant: 'success', dot: true, children: 'Connected' },
};

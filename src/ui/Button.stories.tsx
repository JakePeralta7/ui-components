import type { Meta, StoryObj } from '@storybook/react-vite';
import { Download, Plus } from 'lucide-react';
import { Button } from './Button';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Save changes' },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'brand', 'danger', 'ghost', 'outline'],
    },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'icon'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
/** Uses --accent-* only; no app `!` overrides required. */
export const Brand: Story = { args: { variant: 'brand' } };
export const Danger: Story = { args: { variant: 'danger' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Loading: Story = { args: { loading: true } };
export const WithIcons: Story = {
  args: { startIcon: <Plus size={16} />, endIcon: <Download size={16} /> },
};
export const Small: Story = { args: { size: 'sm' } };

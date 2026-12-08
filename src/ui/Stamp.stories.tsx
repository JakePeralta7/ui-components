import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stamp } from './Stamp';

const meta = {
  title: 'UI/Stamp',
  component: Stamp,
  args: { label: 'Approved', tone: 'neutral' },
  argTypes: {
    tone: {
      control: 'inline-radio',
      options: ['neutral', 'info', 'success', 'warning', 'danger'],
    },
    rotate: { control: 'inline-radio', options: ['none', 'left', 'right'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
} satisfies Meta<typeof Stamp>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};

export const Danger: Story = { args: { tone: 'danger', label: 'Rejected' } };

export const Warning: Story = { args: { tone: 'warning', label: 'Needs review' } };

export const Success: Story = { args: { tone: 'success', label: 'Verified' } };

export const Rotated: Story = {
  args: { tone: 'danger', rotate: 'left', label: 'Void' },
};

export const Animated: Story = {
  args: { tone: 'success', animate: true, label: 'Filed' },
};

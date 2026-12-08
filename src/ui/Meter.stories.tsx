import type { Meta, StoryObj } from '@storybook/react-vite';
import { Meter } from './Meter';

const meta = {
  title: 'UI/Meter',
  component: Meter,
  args: { label: 'Storage used', value: 62 },
  argTypes: {
    tone: {
      control: 'inline-radio',
      options: ['neutral', 'info', 'success', 'warning', 'danger'],
    },
  },
} satisfies Meta<typeof Meter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Simple: Story = {};

export const Segmented: Story = {
  args: {
    label: 'Review results',
    value: 18,
    max: 24,
    segments: [
      { value: 12, tone: 'success', label: 'Approved' },
      { value: 4, tone: 'warning', label: 'Needs review' },
      { value: 2, tone: 'danger', label: 'Rejected' },
    ],
  },
};

export const Labelled: Story = {
  args: {
    label: 'Monthly quota',
    value: 74,
    max: 100,
    showValue: true,
    tone: 'warning',
  },
};

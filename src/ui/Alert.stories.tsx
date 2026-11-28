import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './Alert';

const meta = {
  title: 'UI/Alert',
  component: Alert,
  args: { children: 'Something went wrong. Please try again.' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['error', 'success', 'warning'] },
  },
  decorators: [(Story) => <div className="w-[420px]">{Story()}</div>],
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Error: Story = {};
export const Success: Story = {
  args: { variant: 'success', children: 'Destination saved successfully.' },
};
export const Warning: Story = {
  args: { variant: 'warning', children: 'Delivery is delayed. Retrying in the background.' },
};

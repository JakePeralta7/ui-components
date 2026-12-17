import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './Alert';

const meta = {
  title: 'UI/Alert',
  component: Alert,
  args: { children: 'Something went wrong. Please try again.' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['error', 'success', 'warning'] },
    flush: { control: 'boolean' },
  },
  decorators: [(Story) => <div className="w-full max-w-105">{Story()}</div>],
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

// biome-ignore lint/suspicious/noShadowRestrictedNames: Storybook story name shadows the global in this module only; no global Error use here
export const Error: Story = {};
export const Success: Story = {
  args: { variant: 'success', children: 'Destination saved successfully.' },
};
export const Warning: Story = {
  args: { variant: 'warning', children: 'Delivery is delayed. Retrying in the background.' },
};
export const Flush: Story = {
  args: {
    flush: true,
    variant: 'warning',
    children: 'Flush band: full width, no rounding, bottom hairline only.',
  },
};

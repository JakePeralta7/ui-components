import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConfirmDialog } from './ConfirmDialog';

const meta = {
  title: 'UI/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    open: true,
    title: 'Delete source?',
    message: 'Events already received will be kept, but this token will stop working.',
    onConfirm: () => {},
    onCancel: () => {},
  },
  argTypes: { variant: { control: 'inline-radio', options: ['danger', 'primary'] } },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Danger: Story = {};
export const Primary: Story = {
  args: { variant: 'primary', confirmLabel: 'Confirm', title: 'Apply settings?' },
};
export const Loading: Story = { args: { loading: true } };

import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Modal } from './Modal';

const meta = {
  title: 'UI/Modal',
  component: Modal,
  args: {
    isOpen: true,
    onClose: () => {},
    title: 'Edit destination',
    subtitle: 'Changes apply to new events only.',
    children: (
      <div className="space-y-4">
        <p className="text-sm text-fg-muted">Update the connection details for this sink.</p>
        <Button>Save</Button>
      </div>
    ),
  },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl'] } },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Small: Story = {};
export const Large: Story = { args: { size: 'lg' } };

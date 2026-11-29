import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { CheckboxField, FormActions, FormField } from './FormField';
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

export const Form: Story = {
  name: 'Form (New flow)',
  args: {
    title: 'New flow',
    subtitle: undefined,
    children: (
      <form className="space-y-5">
        <FormField id="story-flow-name" label="Name" value="" onChange={() => {}} required />
        <FormField
          id="story-flow-description"
          label="Description"
          type="textarea"
          rows={2}
          value=""
          onChange={() => {}}
        />
        <CheckboxField id="story-flow-enabled" label="Enabled" checked onChange={() => {}} />
        <FormActions onCancel={() => {}} saveLabel="Create flow" />
      </form>
    ),
  },
};

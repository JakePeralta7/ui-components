import type { Meta, StoryObj } from '@storybook/react-vite';
import { Link2, UserRound } from 'lucide-react';
import { FormFooter, FormSection, RemoveButton } from './Form';
import { Field, Input } from './FormField';

const meta = {
  title: 'UI/Form building blocks',
  component: FormSection,
  decorators: [(Story) => <div className="w-full max-w-105">{Story()}</div>],
  args: {
    title: 'Connection',
    children: (
      <Field id="endpoint" label="Endpoint URL" hint="Where events are delivered.">
        <Input placeholder="https://example.com/webhook" />
      </Field>
    ),
  },
} satisfies Meta<typeof FormSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Section: Story = {};

export const SectionWithIconAndAction: Story = {
  args: {
    title: 'Destination',
    icon: <Link2 size={16} />,
    action: <RemoveButton onClick={() => {}} />,
  },
};

export const RemoveButtons: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <RemoveButton onClick={() => {}} />
      <RemoveButton onClick={() => {}} title="Remove destination" />
      <RemoveButton onClick={() => {}} disabled />
    </div>
  ),
  args: {},
};

export const Footer: Story = {
  render: () => (
    <form
      id="demo-form"
      className="flex justify-end gap-2"
      onSubmit={(event) => event.preventDefault()}
    >
      <FormFooter formId="demo-form" onCancel={() => {}} submitLabel="Save destination" />
    </form>
  ),
  args: {},
};

export const FooterSaving: Story = {
  render: () => (
    <form
      id="demo-form-saving"
      className="flex justify-end gap-2"
      onSubmit={(event) => event.preventDefault()}
    >
      <FormFooter
        formId="demo-form-saving"
        onCancel={() => {}}
        submitLabel="Save destination"
        saving
      />
    </form>
  ),
  args: {},
};

export const IdentitySection: Story = {
  args: {
    title: 'Identity',
    icon: <UserRound size={16} />,
    children: (
      <Field id="display-name" label="Display name">
        <Input defaultValue="Ada Lovelace" />
      </Field>
    ),
  },
};

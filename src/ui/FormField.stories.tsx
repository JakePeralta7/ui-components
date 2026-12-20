import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormField,
  RadioGroup,
  SelectField,
} from './FormField';

const meta = {
  title: 'UI/Form fields',
  component: FormField,
  args: {
    id: 'endpoint',
    label: 'Endpoint URL',
    value: '',
    onChange: () => {},
    placeholder: 'https://example.com/webhook',
  },
  decorators: [(Story) => <div className="w-full max-w-105">{Story()}</div>],
} satisfies Meta<typeof FormField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {};
export const WithHint: Story = {
  args: { hint: 'Called once per saved destination.' },
};
export const Invalid: Story = {
  args: { error: 'Enter a valid URL.', hint: 'Include the scheme, for example https://.' },
};
export const Disabled: Story = {
  args: { disabled: true, value: 'https://example.com/webhook' },
};
export const PasswordWithSavedSecret: Story = {
  args: { id: 'token', label: 'Token', type: 'password', secretSet: true },
};
export const Textarea: Story = {
  args: { id: 'notes', label: 'Notes', type: 'textarea', hint: 'Shown only to admins.' },
};
export const TextareaInvalid: Story = {
  name: 'Textarea (invalid)',
  args: {
    id: 'notes',
    label: 'Notes',
    type: 'textarea',
    value: 'Too long',
    error: 'Keep it under 500 characters.',
  },
};
export const Select: Story = {
  render: () => (
    <SelectField
      id="region"
      label="Region"
      value="eu"
      onChange={() => {}}
      options={[
        { value: 'eu', label: 'Europe' },
        { value: 'us', label: 'United States' },
      ]}
    />
  ),
};
export const Checkbox: Story = {
  render: () => (
    <CheckboxField id="enabled" label="Enabled" checked onChange={() => {}} hint="Accept events" />
  ),
};
export const CheckboxGroupStory: Story = {
  name: 'Checkbox group',
  render: () => (
    <CheckboxGroup
      legend="Sinks"
      options={[
        { value: 'a', label: 'Analytics' },
        { value: 'b', label: 'Audit' },
      ]}
      selected={['a']}
      onChange={() => {}}
    />
  ),
};
export const RadioGroupStory: Story = {
  name: 'Radio group',
  render: () => (
    <RadioGroup
      legend="Delivery"
      options={[
        { value: 'email', label: 'Email' },
        { value: 'sms', label: 'SMS' },
      ]}
      value="email"
      onChange={() => {}}
    />
  ),
};
export const Actions: Story = {
  render: () => <FormActions onCancel={() => {}} saveLabel="Save destination" />,
};

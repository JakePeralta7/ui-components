import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Combobox, type ComboboxOption } from './Combobox';

const options: ComboboxOption[] = [
  { value: 'all', label: 'All targets', description: 'Every configured destination' },
  { value: 'lambda', label: 'AWS Lambda', description: 'us-east-1' },
  { value: 'http', label: 'HTTP endpoint' },
  { value: 'disabled', label: 'Legacy relay', disabled: true },
];

const meta = {
  title: 'UI/Combobox',
  component: Combobox,
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

function MultiSelectDemo() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <div className="w-full max-w-105">
      <Combobox
        multiple
        label="Targets"
        options={options}
        value={value}
        onChange={setValue}
        placeholder="Choose targets"
      />
    </div>
  );
}

function SingleSelectDemo() {
  const [value, setValue] = useState('all');
  return (
    <div className="w-full max-w-105">
      <Combobox options={options} value={value} onChange={setValue} label="Default target" />
    </div>
  );
}

function SelectedChipsDemo() {
  return (
    <div className="w-full max-w-105">
      <Combobox
        multiple
        label="Targets"
        options={options}
        value={['lambda', 'http']}
        onChange={() => {}}
        placeholder="Choose targets"
      />
    </div>
  );
}

export const WithSelectedChips: Story = {
  name: 'Selected chips',
  args: { options },
  render: () => <SelectedChipsDemo />,
};

export const MultiSelectStory: Story = {
  name: 'Multi select',
  args: { options },
  render: () => <MultiSelectDemo />,
};
export const SingleSelectStory: Story = {
  name: 'Single select',
  args: { options },
  render: () => <SingleSelectDemo />,
};

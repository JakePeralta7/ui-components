import type { Meta, StoryObj } from '@storybook/react-vite';
import { SettingsSaveBar } from './SettingsSaveBar';

const meta = {
  title: 'Layout/SettingsSaveBar',
  component: SettingsSaveBar,
  args: {
    dirty: true,
    saveLabel: 'Save changes',
    discardLabel: 'Discard changes',
    summary: '3 unsaved changes',
    onSave: () => {},
    onDiscard: () => {},
  },
  decorators: [
    (Story) => (
      <div className="flex h-64 w-full max-w-2xl flex-col justify-end rounded-card border border-border bg-bg-app">
        {Story()}
      </div>
    ),
  ],
} satisfies Meta<typeof SettingsSaveBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithDiscardAll: Story = {
  args: { onDiscardAll: () => {}, discardAllLabel: 'Discard all changes' },
};

export const Saving: Story = { args: { saving: true } };

export const Clean: Story = { args: { dirty: false } };

export const NonSticky: Story = { args: { sticky: false } };

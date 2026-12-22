import type { Meta, StoryObj } from '@storybook/react-vite';
import { SettingsNavSelect } from './SettingsNavSelect';

const GENERAL = { value: 'general', label: 'General' };
const OPTIONS = [
  GENERAL,
  { value: 'authentication', label: 'Authentication' },
  { value: 'network', label: 'Network' },
];

const meta = {
  title: 'Layout/SettingsNavSelect',
  component: SettingsNavSelect,
  args: {
    options: OPTIONS,
    value: 'general',
    onChange: () => {},
  },
  decorators: [(Story) => <div className="w-full max-w-sm">{Story()}</div>],
} satisfies Meta<typeof SettingsNavSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomLabel: Story = { args: { label: 'Jump to section' } };

export const HiddenForSingleOption: Story = {
  args: { options: [GENERAL] },
  decorators: [
    (Story) => (
      <div className="space-y-2">
        <p className="text-small text-fg-muted">With one option the selector renders nothing:</p>
        {Story()}
      </div>
    ),
  ],
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { CompletionPanel } from './CompletionPanel';

const meta = {
  title: 'Layout/CompletionPanel',
  component: CompletionPanel,
  args: {
    title: 'Setup complete',
    description: 'You can change these later in Settings.',
    summaryItems: [
      { label: 'Username', value: 'operator' },
      { label: 'Password', value: 'never-rendered-raw', masked: true },
    ],
    ctaLabel: 'Open Plogger',
    onCta: () => {},
  },
  decorators: [(Story) => <div className="max-w-lg">{Story()}</div>],
} satisfies Meta<typeof CompletionPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutSummary: Story = {
  render: () => <CompletionPanel title="Setup complete" ctaLabel="Open Plogger" onCta={() => {}} />,
};
export const BusyCta: Story = { args: { ctaBusy: true } };

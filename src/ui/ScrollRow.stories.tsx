import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScrollRow } from './ScrollRow';

const cardLabels = Array.from({ length: 9 }, (_, index) => `Item ${index + 1}`);
const cards = cardLabels.map((label) => (
  <div key={label} className="w-44">
    <div className="aspect-square w-full rounded-lg bg-bg-muted" />
    <p className="mt-2 truncate text-sm font-semibold text-fg">{label}</p>
    <p className="truncate text-xs text-fg-muted">Supporting copy</p>
  </div>
));

const meta = {
  title: 'UI/ScrollRow',
  component: ScrollRow,
  args: {
    label: 'Featured items',
    children: cards,
  },
  argTypes: {
    gap: { control: 'inline-radio', options: ['sm', 'md'] },
  },
  decorators: [(Story) => <div className="w-full min-w-0 max-w-105">{Story()}</div>],
} satisfies Meta<typeof ScrollRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Narrow viewport: controls appear on hover or keyboard focus, fades mark the hidden side. */
export const Narrow: Story = {
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
};

export const Snap: Story = {
  args: { gap: 'sm', snap: true },
  decorators: [(Story) => <div className="w-96">{Story()}</div>],
};

export const WithoutControls: Story = {
  args: { controls: false },
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
};

export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl" className="w-80">
        {Story()}
      </div>
    ),
  ],
};

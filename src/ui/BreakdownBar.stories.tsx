import type { Meta, StoryObj } from '@storybook/react-vite';
import { BreakdownBar } from './BreakdownBar';

const meta = {
  title: 'UI/BreakdownBar',
  component: BreakdownBar,
  args: {
    segments: [
      { label: 'Backlog', count: 12, tone: 'neutral' },
      { label: 'In progress', count: 5, tone: 'info' },
      { label: 'Blocked', count: 2, tone: 'danger' },
      { label: 'Done', count: 21, tone: 'success' },
    ],
  },
} satisfies Meta<typeof BreakdownBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Every tone omitted: all rows render with the default `neutral` tone. */
export const UntoggledTones: Story = {
  args: {
    segments: [
      { label: 'Backlog', count: 3 },
      { label: 'Done', count: 7 },
    ],
  },
};

/** All counts zero: every bar renders at 0% width instead of `NaN%`. */
export const AllZero: Story = {
  args: {
    segments: [
      { label: 'Backlog', count: 0 },
      { label: 'Done', count: 0 },
    ],
  },
};

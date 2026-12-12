import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from './Skeleton';

const meta = {
  title: 'UI/Skeleton',
  component: Skeleton,
  args: { lines: 2 },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SingleLine: Story = {
  args: { lines: 1 },
};

export const HeaderOnly: Story = {
  args: { lines: 0 },
};

export const TallHeader: Story = {
  args: { height: 'h-12' },
};

export const Constrained: Story = {
  args: { className: 'w-80' },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { Inbox } from 'lucide-react';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'UI/EmptyState',
  component: EmptyState,
  args: {
    title: 'No sources configured',
    description: 'Add a source to start receiving events.',
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FullComposition: Story = {
  args: {
    media: <Inbox size={32} aria-hidden />,
    action: <Button variant="primary">Add a source</Button>,
  },
};

export const Minimal: Story = {
  args: { description: undefined, action: undefined },
};

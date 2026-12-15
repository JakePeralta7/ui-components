import type { Meta, StoryObj } from '@storybook/react-vite';
import { Database } from 'lucide-react';
import { CopyButton } from './CopyButton';
import { ErrorBoundary } from './ErrorBoundary';
import { LoadingSpinner } from './LoadingSpinner';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from './Popover';
import { SectionCard } from './SectionCard';
import { Skeleton } from './Skeleton';
import { StatCard } from './StatCard';
import { Tabs } from './Tabs';
import { Tooltip } from './Tooltip';
import { UpdateTimestamp } from './UpdateTimestamp';

const meta = {
  title: 'UI/Primitives',
  component: Tabs,
  args: {
    tabs: [
      { id: 'all', label: 'All' },
      { id: 'failed', label: 'Failed' },
    ],
    activeTab: 'all',
    onChange: () => {},
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TabsStory: Story = {
  name: 'Tabs',
  args: {
    tabs: [
      { id: 'all', label: 'All' },
      { id: 'failed', label: 'Failed' },
    ],
    activeTab: 'all',
    onChange: () => {},
  },
};

export const TooltipStory: Story = {
  name: 'Tooltip',
  args: {},
  render: () => (
    <Tooltip content="Copies the full event payload">
      <button type="button" className="rounded bg-bg-muted px-3 py-2 text-sm text-fg">
        Hover me
      </button>
    </Tooltip>
  ),
};

export const PopoverStory: Story = {
  name: 'Popover',
  args: {},
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger className="rounded bg-bg-muted px-3 py-2 text-sm text-fg">
        Event details
      </PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Payload</PopoverTitle>
        <PopoverDescription>The full event payload is copied to the clipboard.</PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};

export const Spinner: Story = {
  args: {},
  render: () => <LoadingSpinner text="Loading events…" />,
};

export const SkeletonLoading: Story = {
  name: 'Skeleton',
  args: {},
  render: () => <Skeleton lines={3} />,
};

export const Stat: Story = {
  name: 'StatCard',
  args: {},
  render: () => (
    <StatCard icon={<Database size={18} />} label="Events today">
      12,480
    </StatCard>
  ),
};

export const Section: Story = {
  name: 'SectionCard',
  args: {},
  render: () => (
    <SectionCard
      icon={<Database size={18} />}
      title="Delivery"
      description="How events reach your destinations."
    >
      <p className="text-sm text-fg-muted">All systems operational.</p>
    </SectionCard>
  ),
};

export const Copy: Story = {
  name: 'CopyButton',
  args: {},
  render: () => (
    <div className="group flex items-center gap-2">
      <code className="text-sm text-fg">abc123</code>
      <CopyButton value="abc123" showLabel />
    </div>
  ),
};

export const Timestamp: Story = {
  name: 'UpdateTimestamp',
  args: {},
  render: () => <UpdateTimestamp lastUpdated={new Date(Date.now() - 90_000)} />,
};

export const CaughtError: Story = {
  name: 'ErrorBoundary',
  args: {},
  render: () => (
    <ErrorBoundary>
      <p className="text-sm text-fg">Children render normally until an error is thrown.</p>
    </ErrorBoundary>
  ),
};

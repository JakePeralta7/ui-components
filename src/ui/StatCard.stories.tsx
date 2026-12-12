import type { Meta, StoryObj } from '@storybook/react-vite';
import { Database } from 'lucide-react';
import { type RouterAdapter, UiRouterProvider } from '../router';
import { StatCard } from './StatCard';

// Demo adapter: plain anchors so the linked story needs no react-router.
const demoRouter: RouterAdapter = {
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  navigate: () => {},
};

const meta = {
  title: 'UI/StatCard',
  component: StatCard,
  decorators: [
    (Story) => (
      <UiRouterProvider adapter={demoRouter} pathname="/dashboard">
        <div className="w-80">
          <Story />
        </div>
      </UiRouterProvider>
    ),
  ],
  args: { label: 'Events today', value: '12,480' },
} satisfies Meta<typeof StatCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithIconAndHint: Story = {
  args: {
    icon: <Database size={18} />,
    hint: '12% more than yesterday',
  },
};

export const Loading: Story = {
  args: { loading: true },
};

export const ErrorStateStory: Story = {
  name: 'Error',
  args: { error: new Error('HTTP 503: temporarily unavailable') },
};

export const ErrorWithRetry: Story = {
  args: { error: new Error('HTTP 503: temporarily unavailable'), onRetry: () => {} },
};

export const Linked: Story = {
  args: { to: '/events' },
};

/** `children` remains supported for existing call sites. */
export const ChildrenApi: Story = {
  render: () => <StatCard label="Events today">12,480</StatCard>,
  args: {},
};

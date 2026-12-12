import type { Meta, StoryObj } from '@storybook/react-vite';
import { House, Settings } from 'lucide-react';
import { type RouterAdapter, UiRouterProvider } from '../router';
import { Breadcrumbs } from './Breadcrumbs';

// Demo adapter: plain anchors with in-place navigation so the story needs no
// react-router dependency. Real apps pass their router adapter the same way.
const demoRouter: RouterAdapter = {
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  navigate: () => {},
};

const meta = {
  title: 'UI/Breadcrumbs',
  component: Breadcrumbs,
  decorators: [
    (Story) => (
      <UiRouterProvider adapter={demoRouter} pathname="/settings/profile">
        <Story />
      </UiRouterProvider>
    ),
  ],
  args: {
    items: [
      { label: 'Home', to: '/' },
      { label: 'Settings', to: '/settings' },
      { label: 'Profile' },
    ],
  },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithIcons: Story = {
  args: {
    items: [
      { label: 'Workspace', to: '/workspace', icon: <House size={14} /> },
      { label: 'Settings', to: '/settings', icon: <Settings size={14} /> },
      { label: 'Profile' },
    ],
  },
};

export const ExternalLink: Story = {
  args: {
    items: [
      { label: 'Home', to: '/' },
      { label: 'Docs', href: 'https://example.com/docs' },
      { label: 'Current page' },
    ],
  },
};

export const CustomLabel: Story = {
  args: {
    label: 'Case trail',
    items: [{ label: 'Cases', to: '/cases' }, { label: 'Case #1042' }],
  },
};

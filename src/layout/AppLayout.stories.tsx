import type { Meta, StoryObj } from '@storybook/react-vite';
import { BookOpen, Cog, ExternalLink, LayoutDashboard, Radio, Users } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { ReactRouterUiProvider } from '../adapters/react-router';
import { Button } from '../ui/Button';
import { AppLayout } from './AppLayout';
import { PageLayout } from './PageLayout';

const avatarUrl = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%237c3aed'/%3E%3C/svg%3E`;

const meta = {
  title: 'Layout/AppLayout',
  component: AppLayout,
  args: {
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard },
      { path: '/sources', label: 'Sources', icon: Radio },
      { path: '/settings', label: 'Settings', icon: Cog },
    ],
    title: 'Demo app',
    subtitle: 'Component library',
    user: 'admin',
    onLogout: () => {},
    children: (
      <PageLayout title="Dashboard" subtitle="An example page inside the shared layout">
        <p className="text-sm text-fg-muted">Page content goes here.</p>
      </PageLayout>
    ),
  },
  decorators: [
    (Story, context) => (
      <MemoryRouter initialEntries={[String(context.parameters.initialEntry ?? '/')]}>
        <ReactRouterUiProvider>
          <div className="h-160 bg-bg-app">{Story()}</div>
        </ReactRouterUiProvider>
      </MemoryRouter>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSubNavigationAndFooterLinks: Story = {
  parameters: { initialEntry: '/settings/sources' },
  args: {
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard },
      {
        path: '/settings',
        label: 'Settings',
        icon: Cog,
        sub: [
          { path: '/settings/sources', label: 'Sources', icon: Radio },
          { path: '/settings/advanced', label: 'Advanced' },
        ],
      },
    ],
    userAvatar: avatarUrl,
    footerLinks: [
      {
        href: 'https://example.com/docs',
        label: 'Documentation',
        icon: <ExternalLink size={16} />,
        title: 'Open documentation',
      },
    ],
    children: (
      <PageLayout title="Sources" subtitle="Nested route inside the shared layout">
        <p className="text-sm text-fg-muted">Sub-navigation and footer links are active here.</p>
      </PageLayout>
    ),
  },
};

export const WithGroupedNavigationAndInternalFooter: Story = {
  parameters: { initialEntry: '/users' },
  args: {
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard },
      {
        path: '/workspaces',
        label: 'Access',
        icon: Users,
        sub: [
          { path: '/workspaces', label: 'Workspaces', icon: Users },
          { path: '/users', label: 'Users', icon: Users },
          { path: '/groups', label: 'Groups' },
          { path: '/policies', label: 'Policies' },
        ],
      },
    ],
    footerLinks: [
      {
        href: '/docs',
        label: 'Documentation',
        title: 'Open documentation',
        internal: true,
        icon: <BookOpen size={16} />,
      },
      {
        href: 'https://example.com',
        label: 'External link',
        icon: <ExternalLink size={16} />,
      },
    ],
    children: (
      <PageLayout title="Users" subtitle="Grouped navigation can point at unrelated child paths">
        <p className="text-sm text-fg-muted">The Access group stays open on /users.</p>
      </PageLayout>
    ),
  },
};

export const WithCommandPaletteTrigger: Story = {
  args: { showCommandPaletteTrigger: true },
};

export const WithUnifiedHeader: Story = {
  args: {
    showCommandPaletteTrigger: true,
    header: (
      <Button variant="ghost" size="sm">
        Theme
      </Button>
    ),
  },
};

export const WithCollapsibleGroupedNavigation: Story = {
  parameters: { initialEntry: '/goals' },
  args: {
    items: [],
    groups: [
      {
        id: 'work',
        label: 'Work',
        items: [
          { path: '/', label: 'Dashboard', icon: LayoutDashboard },
          { path: '/sources', label: 'Sources', icon: Radio },
        ],
      },
      {
        id: 'planning',
        label: 'Planning',
        items: [{ path: '/goals', label: 'Goals', icon: Users }],
      },
      {
        id: 'account',
        label: 'Account',
        items: [{ path: '/settings', label: 'Settings', icon: Cog }],
      },
    ],
    showCommandPaletteTrigger: true,
    children: (
      <PageLayout title="Goals" subtitle="Collapsible navigation is scoped to the shared layout">
        <p className="text-sm text-fg-muted">
          The Planning group is expanded automatically on /goals.
        </p>
      </PageLayout>
    ),
  },
};

export const HiddenNav: Story = {
  parameters: { initialEntry: '/login' },
  args: {
    hideNavOn: ['/login'],
    children: (
      <PageLayout title="Login">
        <p className="text-sm text-fg-muted">The sidebar is hidden on this route.</p>
      </PageLayout>
    ),
  },
};

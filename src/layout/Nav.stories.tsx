import type { Meta, StoryObj } from '@storybook/react-vite';
import { BookOpen, Cog, ExternalLink, LayoutDashboard, Radio } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { ReactRouterUiProvider } from '../adapters/react-router';
import { Nav } from './Nav';

const avatarUrl = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%237c3aed'/%3E%3C/svg%3E`;

function CustomIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" fill="currentColor" />
    </svg>
  );
}

const meta = {
  title: 'Layout/Nav',
  component: Nav,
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
  },
  decorators: [
    (Story, context) => (
      <MemoryRouter initialEntries={[String(context.parameters.initialEntry ?? '/')]}>
        <ReactRouterUiProvider>
          <div className="h-130 bg-bg-app">{Story()}</div>
        </ReactRouterUiProvider>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Nav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSubNavigation: Story = {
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
          { path: '/settings/advanced', label: 'Advanced', icon: CustomIcon },
        ],
      },
    ],
  },
};

export const Grouped: Story = {
  args: {
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard, group: 'Workspace' },
      { path: '/sources', label: 'Sources', icon: Radio, group: 'Workspace' },
      { path: '/settings', label: 'Settings', icon: Cog, group: 'Administration' },
    ],
  },
};

export const CollapsibleGroups: Story = {
  parameters: { initialEntry: '/sources' },
  args: {
    items: [],
    groups: [
      {
        id: 'workspace',
        label: 'Workspace',
        items: [
          { path: '/', label: 'Dashboard', icon: LayoutDashboard },
          { path: '/sources', label: 'Sources', icon: Radio },
        ],
      },
      {
        id: 'administration',
        label: 'Administration',
        items: [{ path: '/settings', label: 'Settings', icon: Cog }],
      },
    ],
  },
};

export const WithAvatarAndFooterLinks: Story = {
  args: {
    userAvatar: avatarUrl,
    footerLinks: [
      {
        href: '/docs',
        label: 'Documentation',
        icon: <BookOpen size={16} />,
        title: 'Open documentation',
        internal: true,
      },
      {
        href: 'https://example.com/docs',
        label: 'External documentation',
        icon: <ExternalLink size={16} />,
        title: 'Open external documentation',
      },
    ],
  },
};

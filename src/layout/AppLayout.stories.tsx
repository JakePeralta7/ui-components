import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cog, LayoutDashboard, Radio } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { PageLayout } from './PageLayout';
import { AppLayout } from './AppLayout';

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
    (Story) => (
      <MemoryRouter initialEntries={['/']}>
        <div className="h-[640px] bg-bg-app">{Story()}</div>
      </MemoryRouter>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

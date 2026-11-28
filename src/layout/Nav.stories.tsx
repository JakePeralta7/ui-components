import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cog, LayoutDashboard, Radio } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { Nav } from './Nav';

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
    (Story) => (
      <MemoryRouter initialEntries={['/']}>
        <div className="h-[520px] bg-bg-app">{Story()}</div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Nav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

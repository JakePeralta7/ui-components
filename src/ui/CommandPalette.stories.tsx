import { Cog, LayoutDashboard, Radio } from 'lucide-react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CommandPalette } from './CommandPalette';

const meta = {
  title: 'UI/CommandPalette',
  component: CommandPalette,
  args: {
    open: true,
    onOpenChange: () => {},
    onNavigate: () => {},
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/sources', label: 'Sources', icon: Radio },
      { to: '/settings', label: 'Settings', icon: Cog, parentLabel: 'Admin' },
    ],
  },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

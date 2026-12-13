import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cog, LayoutDashboard, Radio } from 'lucide-react';
import { useState } from 'react';
import { CommandPalette, CommandPaletteTrigger } from './CommandPalette';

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

export const WithTrigger: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <CommandPaletteTrigger onOpen={() => setOpen(true)} />
        <CommandPalette
          open={open}
          onOpenChange={setOpen}
          onNavigate={() => {}}
          items={[
            { to: '/', label: 'Dashboard', icon: LayoutDashboard },
            { to: '/sources', label: 'Sources', icon: Radio },
            { to: '/settings', label: 'Settings', icon: Cog, parentLabel: 'Admin' },
          ]}
        />
      </div>
    );
  },
};

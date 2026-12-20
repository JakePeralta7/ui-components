import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cog, LayoutDashboard, Radio, Users } from 'lucide-react';
import { useState } from 'react';
import { CommandPalette, CommandPaletteTrigger, type PaletteItem } from './CommandPalette';

const items: PaletteItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sources', label: 'Sources', icon: Radio },
  { to: '/settings', label: 'Settings', icon: Cog, parentLabel: 'Admin' },
  { to: '/members', label: 'Members', icon: Users, parentLabel: 'Admin' },
];

const manyItems: PaletteItem[] = Array.from({ length: 25 }, (_, index) => ({
  to: `/item-${index}`,
  label: `Command ${index + 1}`,
  icon: index % 2 === 0 ? LayoutDashboard : Radio,
  ...(index % 5 === 4 ? { parentLabel: 'More commands' } : {}),
}));

const meta = {
  title: 'UI/CommandPalette',
  component: CommandPalette,
  args: {
    open: true,
    onOpenChange: () => {},
    onNavigate: () => {},
    items,
  },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  args: { items: [] },
};

export const LongList: Story = {
  args: { items: manyItems },
};

export const WithTrigger: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <CommandPaletteTrigger onOpen={() => setOpen(true)} />
        <CommandPalette open={open} onOpenChange={setOpen} onNavigate={() => {}} items={items} />
      </div>
    );
  },
};

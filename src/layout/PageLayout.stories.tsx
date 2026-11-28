import { Plus } from 'lucide-react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { Button } from '../ui/Button';
import { PageLayout } from './PageLayout';

const meta = {
  title: 'Layout/PageLayout',
  component: PageLayout,
  args: {
    title: 'Sources',
    subtitle: 'Manage webhook sources',
    actions: (
      <Button size="sm" startIcon={<Plus size={14} />}>
        New source
      </Button>
    ),
    children: <p className="text-body text-fg-muted">Page content goes here.</p>,
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Narrow: Story = { args: { maxWidth: 'md' } };
export const WideTables: Story = { args: { maxWidth: 'xl' } };
export const WithBreadcrumbs: Story = {
  args: {
    breadcrumbs: (
      <Breadcrumbs
        items={[
          { label: 'Settings', to: '/settings' },
          { label: 'Sources' },
        ]}
      />
    ),
  },
};

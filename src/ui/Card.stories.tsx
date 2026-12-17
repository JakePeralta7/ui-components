import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Card, CardHeader } from './Card';

const meta = {
  title: 'UI/Card',
  component: Card,
  args: {
    children: (
      <div>
        <h3 className="font-semibold text-fg">Card title</h3>
        <p className="mt-1 text-sm text-fg-muted">A little supporting copy.</p>
      </div>
    ),
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'bordered'] },
    padding: { control: 'inline-radio', options: ['none', 'sm', 'md', 'lg'] },
  },
  decorators: [(Story) => <div className="w-full max-w-105">{Story()}</div>],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Bordered: Story = { args: { variant: 'bordered' } };
export const Compact: Story = { args: { padding: 'sm' } };

export const HeaderWithActions: Story = {
  render: () => (
    <Card padding="none">
      <CardHeader
        title="Configured MCPs"
        description="5 MCPs"
        actions={
          <>
            <Button size="sm" variant="secondary">
              Browse catalog
            </Button>
            <Button size="sm">Add MCP</Button>
          </>
        }
      />
      <div className="p-card text-sm text-fg-muted">Card body</div>
    </Card>
  ),
};

/** Demonstrates the wrap behaviour used when the viewport is narrow. */
export const HeaderActionsWrap: Story = {
  decorators: [(Story) => <div className="w-80">{Story()}</div>],
  render: () => (
    <Card padding="none">
      <CardHeader
        title="Skills"
        description="Showing global skills and skills owned by default."
        actions={
          <>
            <Button size="sm" variant="secondary">
              Reload
            </Button>
            <Button size="sm">New skill</Button>
          </>
        }
      />
    </Card>
  ),
};

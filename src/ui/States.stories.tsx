import type { Meta, StoryObj } from '@storybook/react-vite';
import { type CSSProperties, useState } from 'react';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { CopyButton } from './CopyButton';
import { ErrorState } from './ErrorState';
import { PageHeader } from './PageHeader';
import { Tabs } from './Tabs';

const meta = {
  title: 'UI/Shared states',
  component: ErrorState,
  args: { error: 'Example error' },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Typography: Story = {
  render: () => (
    <div className="w-full max-w-160 space-y-2">
      <h1 className="text-page-title text-fg">Page title (24/32 semibold)</h1>
      <h2 className="text-section-title text-fg">Section title (18/28 semibold)</h2>
      <p className="text-body text-fg">Body (16/24)</p>
      <p className="text-small text-fg-muted">Small (14/20)</p>
      <p className="text-caption text-fg-subtle">Caption (12/16)</p>
    </div>
  ),
};

export const ErrorFormats: Story = {
  render: () => (
    <div className="w-full max-w-160 space-y-4">
      <ErrorState error={{ status: 500, detail: 'upstream timeout' }} onRetry={() => {}} />
      <ErrorState
        error={{ code: 'CUSTOM' }}
        formatError={() => ({ message: 'App-specific message', detail: 'Short detail' })}
      />
    </div>
  ),
};

function SegmentedTabsDemo() {
  const [active, setActive] = useState('list');
  return (
    <Tabs
      variant="segmented"
      label="View"
      activeTab={active}
      onChange={setActive}
      tabs={[
        { id: 'list', label: 'List' },
        { id: 'grid', label: 'Grid' },
      ]}
    />
  );
}

export const SegmentedTabs: Story = {
  render: () => <SegmentedTabsDemo />,
};

export const ToneMatrix: Story = {
  render: () => (
    <div className="w-full max-w-160 space-y-3">
      <div className="flex flex-wrap gap-2">
        <Badge variant="neutral">Neutral</Badge>
        <Badge variant="info">Info</Badge>
        <Badge variant="success">Success</Badge>
        <Badge variant="warning">Warning</Badge>
        <Badge variant="danger">Danger</Badge>
      </div>
      <Alert variant="info">Informational notice</Alert>
      <Alert variant="warning">Warning notice</Alert>
      <Alert variant="danger">Danger notice</Alert>
    </div>
  ),
};

export const SectionChrome: Story = {
  render: () => (
    <Card padding="md" className="w-full max-w-160">
      <PageHeader
        title="Section"
        description="Uses the section title scale"
        actions={<Button size="sm">Action</Button>}
      />
      <p className="mt-4 text-body text-fg-muted">Cards use the 16/24/32px spacing scale.</p>
      <div className="group mt-4 flex items-center gap-2">
        <code className="text-small text-fg">abc123</code>
        <CopyButton value="abc123" showLabel />
      </div>
    </Card>
  ),
};

/** Demonstrates that only accent tokens need to change for a branded app. */
export const AccentOverride: Story = {
  render: () => (
    <div
      className="w-full max-w-160 space-y-3 rounded-md border border-border p-6"
      style={{ '--accent-500': '35 92% 34%', '--accent-600': '32 90% 28%' } as CSSProperties}
    >
      <Button variant="brand">Branded action</Button>
      <Badge variant="info">Accent badge</Badge>
    </div>
  ),
};

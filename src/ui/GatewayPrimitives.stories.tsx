import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { EmptyState } from './EmptyState';
import { ConflictPanel, ErrorState } from './ErrorState';
import { FormFooter, FormSection, RemoveButton } from './Form';
import { Field, Input } from './FormField';
import { PageHeader } from './PageHeader';
import { RevisionBadge, StatusBadge } from './StatusBadge';
import { Switch } from './Switch';

const meta = {
  title: 'UI/Gateway primitives',
  component: EmptyState,
  args: {
    title: 'No sources configured',
    description: 'Add a source to start receiving events.',
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const ErrorStateStory: Story = {
  name: 'ErrorState',
  render: () => (
    <ErrorState
      error={new Error('HTTP 503: temporarily unavailable')}
      title="Could not load sources"
      onRetry={() => {}}
    />
  ),
};

export const Conflict: Story = {
  render: () => <ConflictPanel>The draft was replaced by the latest server values.</ConflictPanel>,
};

export const Badges: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <StatusBadge status="connected" />
      <StatusBadge status="degraded" />
      <RevisionBadge revision={4} />
      <RevisionBadge revision={5} pending />
    </div>
  ),
};

export const Toggle: Story = {
  render: () => (
    <Field label="Enabled" hint="Show this item in the sidebar." className="w-64">
      <Switch aria-label="Enabled" defaultChecked />
    </Field>
  ),
};

export const SwitchStates: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Field label="Off" className="w-64">
        <Switch aria-label="Off" />
      </Field>
      <Field label="On" className="w-64">
        <Switch aria-label="On" defaultChecked />
      </Field>
      <Field label="Disabled" className="w-64">
        <Switch aria-label="Disabled" disabled />
      </Field>
    </div>
  ),
};

export const Header: Story = {
  render: () => (
    <PageHeader
      title="Agents"
      description="Keys and policies for machine clients."
      actions={<Button size="sm">New agent</Button>}
    />
  ),
};

export const FormBits: Story = {
  render: () => (
    <div className="w-full max-w-105 space-y-4">
      <FormSection title="General" action={<RemoveButton onClick={() => {}} />}>
        <Field label="Name" hint="Shown in the admin UI.">
          <Input placeholder="my-agent" />
        </Field>
      </FormSection>
      <div className="flex justify-end gap-2">
        <FormFooter formId="demo-form" onCancel={() => {}} saving={false} submitLabel="Save" />
      </div>
    </div>
  ),
};

export const DialogStory: Story = {
  name: 'Dialog',
  render: () => (
    <Dialog
      open
      onOpenChange={() => {}}
      title="Edit agent"
      description="Changes are saved to the server."
      footer={<Button size="sm">Done</Button>}
    >
      <p className="text-sm text-fg-muted">Dialog content goes here.</p>
    </Dialog>
  ),
};

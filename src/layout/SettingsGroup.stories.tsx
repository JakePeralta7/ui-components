import type { Meta, StoryObj } from '@storybook/react-vite';
import { Field, Input } from '../ui/FormField';
import { SettingsGroup } from './SettingsGroup';

const meta = {
  title: 'Layout/SettingsGroup',
  component: SettingsGroup,
  args: {
    id: 'general',
    title: 'General',
    description: 'Basic application behaviour.',
    children: (
      <div className="space-y-3">
        <Field id="app-name" label="Application name">
          <Input id="app-name" defaultValue="Plogger" />
        </Field>
        <Field id="log-level" label="Log level">
          <Input id="log-level" defaultValue="info" />
        </Field>
      </div>
    ),
  },
  decorators: [(Story) => <div className="w-full max-w-xl">{Story()}</div>],
} satisfies Meta<typeof SettingsGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Expanded: Story = { args: { defaultOpen: true } };

export const AdvancedWithSummary: Story = {
  args: {
    id: 'tuning',
    title: 'Advanced: timeouts, caching, retention',
    description: 'Rarely changed limits. Draft values are kept while collapsed.',
    summary: '3 settings',
    badges: (
      <span className="rounded-full bg-warning-100 px-2 py-0.5 text-caption text-warning-800">
        2 unsaved
      </span>
    ),
    forceOpen: true,
  },
};

export const PlainInsideCard: Story = {
  args: { variant: 'plain' },
  decorators: [
    (Story) => (
      <div className="w-full max-w-xl rounded-card border border-border bg-bg-surface p-5">
        {Story()}
      </div>
    ),
  ],
};

export const SectionHeadingWithRegion: Story = {
  args: { headingLevel: 2, region: true, defaultOpen: true },
};

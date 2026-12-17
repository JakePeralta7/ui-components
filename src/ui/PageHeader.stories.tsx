import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { PageHeader } from './PageHeader';

const meta = {
  title: 'UI/PageHeader',
  component: PageHeader,
  decorators: [(Story) => <div className="w-full max-w-160">{Story()}</div>],
  args: {
    title: 'Agents',
    description: 'Keys and policies for machine clients.',
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithActions: Story = {
  args: {
    actions: (
      <>
        <Button size="sm" variant="secondary">
          Refresh
        </Button>
        <Button size="sm">New agent</Button>
      </>
    ),
  },
};

/** `as="h1"` is available for standalone legacy screens. */
export const StandaloneH1: Story = {
  args: { as: 'h1', title: 'Destination detail', description: 'Everything sent to this sink.' },
};

export const TitleOnly: Story = {
  render: () => <PageHeader title="Section title" />,
  args: {},
};

export const DescriptionOnly: Story = {
  render: () => <PageHeader description="Supporting copy without a heading." />,
  args: {},
};

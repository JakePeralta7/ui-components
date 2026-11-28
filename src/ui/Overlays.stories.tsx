import type { Meta, StoryObj } from '@storybook/react-vite';
import { Overlay } from './Overlay';
import { Slideover } from './Slideover';

const meta = {
  title: 'UI/Overlays',
  component: Overlay,
  args: {
    isOpen: true,
    onClose: () => {},
    title: 'Overlay title',
    children: <p className="text-sm text-fg-muted">Overlay content goes here.</p>,
  },
} satisfies Meta<typeof Overlay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BareOverlay: Story = {
  name: 'Overlay',
  args: {
    panelClassName:
      'fixed inset-4 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full max-w-md bg-bg-surface rounded-lg shadow-lg flex flex-col',
  },
};

export const SlideoverStory: Story = {
  name: 'Slideover',
  args: { panelClassName: '' },
  render: () => (
    <Slideover isOpen onClose={() => {}} title="Event details" subtitle="Event #4821">
      <p className="text-sm text-fg-muted">Payload details appear here.</p>
    </Slideover>
  ),
};

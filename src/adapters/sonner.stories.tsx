import type { Meta, StoryObj } from '@storybook/react-vite';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { Toaster } from './sonner';

const meta = {
  title: 'Adapters/Sonner',
  component: Toaster,
  parameters: { layout: 'fullscreen' },
  args: { closeButton: true },
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fires one toast per tone so the icon + 3px tone rail can be compared. */
export const ToneRails: Story = {
  render: (args) => (
    <div className="flex min-h-screen flex-wrap items-center justify-center gap-2">
      <Button
        variant="secondary"
        onClick={() =>
          toast.success('Source connected', {
            description: 'Events will appear in a few seconds.',
          })
        }
      >
        Success toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.error('Upload failed', { description: 'The file could not be parsed.' })
        }
      >
        Error toast
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.info('Heads up', { description: 'A new version is available.' })}
      >
        Info toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.warning('Quota almost full', { description: '80% of storage is in use.' })
        }
      >
        Warning toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast('Saved', {
            description: 'Plain toast with an action.',
            action: { label: 'Undo', onClick: () => {} },
          })
        }
      >
        Plain + action
      </Button>
      <Toaster {...args} />
    </div>
  ),
};

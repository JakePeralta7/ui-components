import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { KONAMI_SEQUENCE, KonamiBomb } from './KonamiBomb';

const KEY_FOR_TOKEN = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  b: 'b',
  a: 'a',
} as const;

const meta = {
  title: 'UI/KonamiBomb',
  component: KonamiBomb,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Shared Konami-code easter egg, mounted once by AppLayout. Enter Up, Up, Down, Down, Left, Right, Left, Right, B, A anywhere outside form controls (or press the button) to drop and detonate the bomb. The sequence still calls onTrigger under prefers-reduced-motion, but the animated overlay is skipped.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="flex min-h-96 flex-col items-center justify-center gap-4 bg-bg-app p-8 text-fg">
        <p className="max-w-md text-center text-small text-fg-muted">
          Press <kbd>↑</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>{' '}
          <kbd>←</kbd> <kbd>→</kbd> <kbd>B</kbd> <kbd>A</kbd> anywhere on the page, or press the
          button.
        </p>
        <Button
          type="button"
          onClick={() => {
            for (const token of KONAMI_SEQUENCE) {
              document.dispatchEvent(
                new KeyboardEvent('keydown', { key: KEY_FOR_TOKEN[token], bubbles: true }),
              );
            }
          }}
        >
          Trigger Konami code
        </Button>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof KonamiBomb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Button } from './Button';

const accentSteps = [
  {
    label: 'accent-50',
    className: 'bg-accent-50 text-accent-700',
    swatchClassName: 'bg-accent-50',
  },
  {
    label: 'accent-100',
    className: 'bg-accent-100 text-accent-700',
    swatchClassName: 'bg-accent-100',
  },
  {
    label: 'accent-500',
    className: 'bg-accent-500 text-fg-on-accent',
    swatchClassName: 'bg-accent-500',
  },
  {
    label: 'accent-600',
    className: 'bg-accent-600 text-fg-on-accent',
    swatchClassName: 'bg-accent-600',
  },
  {
    label: 'accent-700',
    className: 'bg-accent-700 text-fg-on-accent',
    swatchClassName: 'bg-accent-700',
  },
];

const meta = {
  title: 'Theme/Host accent matrix',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const AccentMatrix: Story = {
  render: () => (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <h2 className="text-page-title">Host accent matrix</h2>
        <p className="mt-1 text-sm text-fg-muted">
          Switch the Host accent and Theme toolbar controls to preview each host accent in light and
          dark. Accent collisions between hosts should be visible here before they ship.
        </p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {accentSteps.map((step) => (
          <div key={step.label}>
            <div
              className={`${step.className} flex h-20 items-end rounded-md border border-border p-2 text-xs font-medium`}
            >
              {step.label}
            </div>
            <div className="mt-1 text-center text-xs text-fg-muted">{step.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary">Primary action</Button>
        <Button variant="brand">Brand action</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="danger">Delete source</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="info">info</Badge>
        <Badge variant="success">success</Badge>
        <Badge variant="warning">warning</Badge>
        <Badge variant="danger">danger</Badge>
        <Badge variant="neutral">neutral</Badge>
      </div>

      <p className="text-sm text-fg">
        An{' '}
        <a href="#host-accent-matrix" className="text-accent-700 underline underline-offset-2">
          accent link (accent-700)
        </a>{' '}
        and <span className="bg-selection text-selection-fg px-1">selected text</span> following the
        accent steps. Tab to the secondary button above to see the focus ring.
      </p>
    </div>
  ),
};

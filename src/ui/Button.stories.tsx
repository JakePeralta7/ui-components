import type { Meta, StoryObj } from '@storybook/react-vite';
import { Download, Plus } from 'lucide-react';
import { Button, type ButtonSize, type ButtonVariant } from './Button';

const variants: ButtonVariant[] = [
  'primary',
  'secondary',
  'brand',
  'danger',
  'danger-outline',
  'ghost',
  'outline',
];
const sizes: ButtonSize[] = ['xs', 'sm', 'md', 'lg', 'icon'];

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Save changes' },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
/** Uses --accent-* only; no app `!` overrides required. */
export const Brand: Story = { args: { variant: 'brand' } };
export const Danger: Story = { args: { variant: 'danger' } };
export const DangerOutline: Story = { args: { variant: 'danger-outline' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Loading: Story = { args: { loading: true } };
export const WithIcons: Story = {
  args: { startIcon: <Plus size={16} />, endIcon: <Download size={16} /> },
};
export const ExtraSmall: Story = { args: { size: 'xs' } };
export const Small: Story = { args: { size: 'sm' } };
export const Large: Story = { args: { size: 'lg' } };
export const Icon: Story = {
  render: () => (
    <Button size="icon" aria-label="Add item">
      <Plus size={16} />
    </Button>
  ),
};

/** Every variant at the default size, for light/dark visual review. */
export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {variants.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
};

/** Every size, including the additive `lg` and the 36px icon button. */
export const AllSizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {sizes.map((size) =>
        size === 'icon' ? (
          <Button key={size} size={size} aria-label={`Add item (${size})`}>
            <Plus size={16} />
          </Button>
        ) : (
          <Button key={size} size={size}>
            {size}
          </Button>
        ),
      )}
    </div>
  ),
};

/** Loading spinner per size: 14px on xs/sm, 16px on md/lg/icon. */
export const LoadingSizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {sizes.map((size) =>
        size === 'icon' ? (
          <Button key={size} size={size} loading aria-label="Loading" />
        ) : (
          <Button key={size} size={size} loading>
            Loading
          </Button>
        ),
      )}
    </div>
  ),
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorBoundary } from './ErrorBoundary';

function ThrowingChild(): never {
  throw new Error('Storybook demo: this child always throws during render.');
}

const meta = {
  title: 'UI/ErrorBoundary',
  component: ErrorBoundary,
  args: {
    children: <p className="text-small text-fg">Healthy children render normally.</p>,
  },
} satisfies Meta<typeof ErrorBoundary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const HealthyChildren: Story = {};

export const DefaultFallback: Story = {
  render: () => (
    <ErrorBoundary>
      <ThrowingChild />
    </ErrorBoundary>
  ),
};

export const CustomFallback: Story = {
  render: () => (
    <ErrorBoundary fallback={<p className="text-small text-fg-muted">Custom fallback surface.</p>}>
      <ThrowingChild />
    </ErrorBoundary>
  ),
};

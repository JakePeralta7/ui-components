import type { Meta, StoryObj } from '@storybook/react-vite';
import { SetupStep } from './SetupStep';

const meta = {
  title: 'Layout/SetupStep',
  component: SetupStep,
  args: {
    heading: 'Create admin account',
    intro: 'This account administers the app. Choose a password of at least 15 characters.',
    children: <p className="text-body text-fg-muted">Step fields go here.</p>,
  },
} satisfies Meta<typeof SetupStep>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const HeadingOnly: Story = { args: { intro: undefined, children: undefined } };

import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileDropZone } from './FileDropZone';

const meta = {
  title: 'UI/FileDropZone',
  component: FileDropZone,
  args: {
    onFiles: () => {},
    title: 'Drop a skill ZIP here or click to browse',
    hint: 'ZIP only, up to 16 MiB',
  },
  decorators: [(Story) => <div className="w-full max-w-120">{Story()}</div>],
} satisfies Meta<typeof FileDropZone>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithError: Story = { args: { error: 'The archive has no SKILL.md.' } };
export const Disabled: Story = { args: { disabled: true } };

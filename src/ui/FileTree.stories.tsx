import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileTree } from './FileTree';

const meta = {
  title: 'UI/FileTree',
  component: FileTree,
  args: {
    files: [
      { path: 'SKILL.md', size: 1840 },
      { path: 'references/checklist.md', size: 2400 },
      { path: 'references/deep/note.md', size: 310 },
      { path: 'scripts/verify.sh', size: 122 },
    ],
    selectedPath: 'SKILL.md',
  },
  decorators: [(Story) => <div className="w-full max-w-100">{Story()}</div>],
} satisfies Meta<typeof FileTree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithRemoval: Story = { args: { onRemove: () => {} } };
export const Empty: Story = { args: { files: [], emptyLabel: 'No files in this skill' } };

import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { FileTree } from './FileTree';
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from './Menu';

const meta = {
  title: 'UI/RTL layout',
  component: FileTree,
  args: {
    files: [
      { path: 'SKILL.md', size: 1840 },
      { path: 'references/checklist.md', size: 2400 },
      { path: 'references/deep/note.md', size: 310 },
    ],
    selectedPath: 'SKILL.md',
  },
} satisfies Meta<typeof FileTree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FlippedTreeAndMenu: Story = {
  render: (args) => (
    <div dir="rtl" className="w-80 space-y-4">
      <Menu dir="rtl">
        <MenuTrigger asChild>
          <Button variant="secondary">Actions</Button>
        </MenuTrigger>
        <MenuContent align="start">
          <MenuLabel>Workspace</MenuLabel>
          <MenuItem inset>
            Edit name
            <MenuShortcut>⌘E</MenuShortcut>
          </MenuItem>
          <MenuSeparator />
          <MenuItem inset variant="danger">
            Delete workspace
          </MenuItem>
        </MenuContent>
      </Menu>
      <FileTree {...args} />
    </div>
  ),
};

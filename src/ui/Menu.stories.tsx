import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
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
  title: 'UI/Menu',
  component: Menu,
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="secondary">Actions</Button>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuLabel>Workspace</MenuLabel>
        <MenuItem>Edit name</MenuItem>
        <MenuItem disabled>Archived view</MenuItem>
        <MenuSeparator />
        <MenuItem variant="danger">
          Delete workspace
          <MenuShortcut>⌘⌫</MenuShortcut>
        </MenuItem>
      </MenuContent>
    </Menu>
  ),
};

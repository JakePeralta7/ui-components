import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from './Popover';

const meta = {
  title: 'UI/Popover',
  component: Popover,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger asChild>
        <Button variant="secondary">Filters</Button>
      </PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Filters</PopoverTitle>
        <PopoverDescription className="mt-1">
          Narrow results by status, owner or date.
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};

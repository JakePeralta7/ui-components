import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TabItem, TabList, TabPanel, Tabs } from './Tabs';

const meta = {
  title: 'UI/Tabs',
  component: Tabs,
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

function CompoundDemo() {
  const [active, setActive] = useState('summary');
  return (
    <Tabs activeTab={active} onChange={setActive}>
      <TabList label="Case record">
        <TabItem id="summary">Summary</TabItem>
        <TabItem id="evidence">Evidence</TabItem>
        <TabItem id="history">History</TabItem>
      </TabList>
      <TabPanel id="summary">Subject summary and status.</TabPanel>
      <TabPanel id="evidence">Linked exhibits and statements.</TabPanel>
      <TabPanel id="history">Audit trail for this case.</TabPanel>
    </Tabs>
  );
}

export const Compound: Story = {
  render: () => <CompoundDemo />,
};

export const Segmented: Story = {
  args: {
    tabs: [
      { id: 'all', label: 'All' },
      { id: 'failed', label: 'Failed' },
    ],
    activeTab: 'all',
    variant: 'segmented',
    onChange: () => {},
  },
};

export const Vertical: Story = {
  render: () => (
    <Tabs activeTab="summary" orientation="vertical">
      <TabList label="Record" className="flex-col items-stretch border-b-0">
        <TabItem id="summary">Summary</TabItem>
        <TabItem id="details">Details</TabItem>
      </TabList>
      <TabPanel id="summary">Summary body</TabPanel>
      <TabPanel id="details">Details body</TabPanel>
    </Tabs>
  ),
};

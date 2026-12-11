import { fireEvent, render, screen } from '@testing-library/react';
import { House } from 'lucide-react';
import { describe, it } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { Combobox } from './Combobox';
import { CommandPalette } from './CommandPalette';
import { Dialog } from './Dialog';
import { TabItem, TabList, TabPanel, Tabs } from './Tabs';
import { Tooltip } from './Tooltip';

const comboboxOptions = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', description: 'second target' },
];

describe('axe', () => {
  it('finds no serious or critical violations in Combobox', async () => {
    render(<Combobox options={comboboxOptions} label="Targets" />);
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in CommandPalette', async () => {
    render(
      <CommandPalette
        open
        onOpenChange={() => {}}
        onNavigate={() => {}}
        items={[
          { to: '/', label: 'Dashboard', icon: House },
          { to: '/settings', label: 'Settings', icon: House, parentLabel: 'Admin' },
        ]}
      />,
    );
    screen.getByRole('dialog');
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Tooltip while it is open', async () => {
    render(
      <Tooltip content="Copies the payload" delay={0}>
        <button type="button">Copy</button>
      </Tooltip>,
    );
    fireEvent.focus(screen.getByRole('button', { name: 'Copy' }));
    await screen.findByRole('tooltip');
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Tabs', async () => {
    render(
      <Tabs activeTab="summary" onChange={() => {}}>
        <TabList label="Case record">
          <TabItem id="summary">Summary</TabItem>
          <TabItem id="evidence">Evidence</TabItem>
        </TabList>
        <TabPanel id="summary">Summary body</TabPanel>
        <TabPanel id="evidence">Evidence body</TabPanel>
      </Tabs>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Dialog', async () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Axe dialog">
        <p>Body</p>
      </Dialog>,
    );
    screen.getByRole('dialog');
    await expectNoSeriousAxeViolations(document.body);
  });
});

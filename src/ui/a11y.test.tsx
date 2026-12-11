import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House } from 'lucide-react';
import { describe, it } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { Combobox } from './Combobox';
import { CommandPalette } from './CommandPalette';
import { Dialog } from './Dialog';
import { TabItem, TabList, TabPanel, Tabs } from './Tabs';
import { Menu, MenuContent, MenuItem, MenuTrigger } from './Menu';
import { Meter } from './Meter';
import { Modal } from './Modal';
import { Stamp } from './Stamp';
import { Switch } from './Switch';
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

  it('finds none in an open Menu', async () => {
    render(
      <Menu>
        <MenuTrigger asChild>
          <button type="button">Actions</button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Delete</MenuItem>
        </MenuContent>
      </Menu>,
    );
    // Radix menus open on pointerdown; user-event dispatches the full
    // pointer sequence (fireEvent.click alone does not open the menu).
    await userEvent.setup().click(screen.getByRole('button', { name: 'Actions' }));
    await screen.findByRole('menu');
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Switch', async () => {
    render(<Switch aria-label="Notifications" />);
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Meter with segments', async () => {
    render(
      <Meter
        label="Storage"
        value={40}
        max={100}
        showValue
        segments={[{ value: 40, tone: 'success', label: 'Used' }]}
      />,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Modal', async () => {
    render(
      <Modal isOpen onClose={() => {}} title="Confirm rename" description="This cannot be undone.">
        <p>New name</p>
      </Modal>,
    );
    screen.getByRole('dialog');
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Stamp', async () => {
    render(<Stamp label="Verified" tone="success" />);
    await expectNoSeriousAxeViolations(document.body);
  });
});

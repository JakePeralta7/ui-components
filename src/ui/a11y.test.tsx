import { fireEvent, render, screen } from '@testing-library/react';
import { House } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { Combobox } from './Combobox';
import { CommandPalette } from './CommandPalette';
import { Dialog } from './Dialog';
import { FileTree } from './FileTree';
import { TabItem, TabList, TabPanel, Tabs } from './Tabs';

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

  it('finds none in Combobox with chips and in select-only mode', async () => {
    const { unmount } = render(
      <Combobox multiple options={comboboxOptions} label="Targets" value={['a']} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    await expectNoSeriousAxeViolations(document.body);
    unmount();

    render(<Combobox options={comboboxOptions} label="Targets" searchable={false} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Targets' }));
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

  it('finds none in FileTree and keeps tree ownership after the div rewrite', async () => {
    render(
      <FileTree
        files={[
          { path: 'SKILL.md', size: 120 },
          { path: 'references/checklist.md', size: 2400 },
          { path: 'references/deep/note.md', size: 10 },
        ]}
        selectedPath="references/checklist.md"
        onRemove={() => {}}
      />,
    );

    const tree = screen.getByRole('tree', { name: 'Files' });
    const directory = screen.getByRole('treeitem', { name: /references/ });
    expect(tree).toContainElement(directory);

    // The group must stay the treeitem's own container (sibling in its wrapper)
    // so expanding a directory owns its child treeitems instead of flattening
    // them into the root tree.
    const group = directory.nextElementSibling;
    expect(group).toHaveAttribute('role', 'group');
    expect(screen.getByRole('treeitem', { name: /checklist.md/ }).parentElement).toBe(group);
    const nestedDirectory = screen.getByRole('treeitem', { name: /deep/ });
    const nestedGroup = nestedDirectory.nextElementSibling;
    expect(nestedGroup).toHaveAttribute('role', 'group');
    expect(screen.getByRole('treeitem', { name: /note.md/ }).parentElement).toBe(nestedGroup);

    await expectNoSeriousAxeViolations(document.body);
  });
});

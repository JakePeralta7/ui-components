import { fireEvent, render, screen } from '@testing-library/react';
import { Database, House } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type RouterAdapter, UiRouterProvider } from '../router';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { Breadcrumbs } from './Breadcrumbs';
import { Combobox } from './Combobox';
import { CommandPalette } from './CommandPalette';
import { CopyButton } from './CopyButton';
import { Dialog } from './Dialog';
import { ErrorBoundary } from './ErrorBoundary';
import { FileTree } from './FileTree';
import { FormFooter, FormSection, RemoveButton } from './Form';
import { Field, Input } from './FormField';
import { LoadingSpinner } from './LoadingSpinner';
import { PageHeader } from './PageHeader';
import { SectionCard } from './SectionCard';
import { Skeleton } from './Skeleton';
import { StatCard } from './StatCard';
import { Switch } from './Switch';
import { TabItem, TabList, TabPanel, Tabs } from './Tabs';
import { UpdateTimestamp } from './UpdateTimestamp';

const comboboxOptions = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', description: 'second target' },
];

const routerAdapter: RouterAdapter = {
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  navigate: () => {},
};

afterEach(() => vi.restoreAllMocks());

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
});

// Story-parity sweep: mirrors the states added in the new colocated stories.
// This is the documented fallback for the optional @storybook/test-runner gate.
describe('axe (story parity)', () => {
  it('finds none in Breadcrumbs', async () => {
    render(
      <UiRouterProvider adapter={routerAdapter} pathname="/settings/profile">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/', icon: <House size={14} /> },
            { label: 'Settings', to: '/settings' },
            { label: 'Profile' },
          ]}
        />
      </UiRouterProvider>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in CopyButton', async () => {
    render(
      <div className="group flex items-center gap-2">
        <code className="text-small text-fg">abc123</code>
        <CopyButton value="abc123" showLabel />
      </div>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in the ErrorBoundary fallback', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function Boom(): never {
      throw new Error('axe boom');
    }
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    screen.getByRole('heading', { name: "Couldn't load this page" });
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

  it('finds none in form building blocks', async () => {
    render(
      <div>
        <FormSection
          title="Connection"
          icon={<House size={16} />}
          action={<RemoveButton onClick={() => {}} />}
        >
          <Field id="endpoint" label="Endpoint URL" hint="Where events are delivered.">
            <Input placeholder="https://example.com/webhook" />
          </Field>
        </FormSection>
        <form id="axe-form" onSubmit={(event) => event.preventDefault()}>
          <FormFooter formId="axe-form" onCancel={() => {}} submitLabel="Save destination" />
        </form>
      </div>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in LoadingSpinner', async () => {
    render(<LoadingSpinner text="Loading events…" />);
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in PageHeader', async () => {
    render(
      <PageHeader
        title="Agents"
        description="Keys and policies for machine clients."
        actions={
          <button type="button" className="text-small text-accent-500">
            New agent
          </button>
        }
      />,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in SectionCard', async () => {
    render(
      <SectionCard
        icon={<Database size={18} />}
        title="Delivery"
        description="How events reach your destinations."
      >
        <p className="text-small text-fg-muted">All systems operational.</p>
      </SectionCard>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Skeleton', async () => {
    render(<Skeleton lines={2} />);
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in StatCard', async () => {
    render(
      <UiRouterProvider adapter={routerAdapter} pathname="/dashboard">
        <StatCard
          icon={<Database size={18} />}
          label="Events today"
          value="12,480"
          hint="12% more than yesterday"
          to="/events"
        />
      </UiRouterProvider>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in Switch', async () => {
    render(<Switch aria-label="Notifications" defaultChecked />);
    await expectNoSeriousAxeViolations(document.body);
  });

  it('finds none in UpdateTimestamp', async () => {
    render(
      <div>
        <UpdateTimestamp lastUpdated={new Date()} />
        <UpdateTimestamp lastUpdated={null} />
      </div>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });
});

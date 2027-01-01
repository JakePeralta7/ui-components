import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactNode, useState } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { type Column, DataTable } from './DataTable';

interface Row {
  id: string;
  name: string;
  status: string;
  count: number;
}

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name, sortable: true, filterable: true },
  {
    id: 'status',
    header: 'Status',
    cell: (r) => <Badge variant={r.status === 'active' ? 'success' : 'neutral'}>{r.status}</Badge>,
    filterValue: (r) => r.status,
  },
  { id: 'count', header: 'Events', cell: (r) => r.count, sortable: true },
];

const data: Row[] = [
  { id: '1', name: 'Primary', status: 'active', count: 1284 },
  { id: '2', name: 'Audit', status: 'active', count: 342 },
  { id: '3', name: 'Archive', status: 'paused', count: 17 },
];

// Pin the generic to a concrete row type for Storybook's args inference.
const TypedDataTable = DataTable as (props: {
  columns: Column<Row>[];
  data: Row[];
  keyExtractor: (item: Row) => string | number;
  loading?: boolean;
  emptyMessage?: string;
  caption?: string;
  density?: 'comfortable' | 'compact';
  containerClassName?: string;
  onRowClick?: (item: Row) => void;
  isRowExpanded?: (item: Row) => boolean;
  renderExpandedRow?: (item: Row) => ReactNode;
  expandable?: boolean;
  globalSearch?: boolean;
  globalSearchPlaceholder?: string;
  globalSearchLabel?: string;
  defaultSort?: { columnId: string; direction?: 'asc' | 'desc' };
  onProcessedRowsChange?: (rows: Row[]) => void;
  selectedKeys?: ReadonlySet<string | number>;
  onSelectionChange?: (keys: Set<string | number>) => void;
  selectionLabel?: (item: Row) => string;
  refreshing?: boolean;
  pageSize?: number;
}) => ReactNode;

const meta = {
  title: 'UI/DataTable',
  component: TypedDataTable,
  args: { columns, data, keyExtractor: (r: Row) => r.id },
} satisfies Meta<typeof TypedDataTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = { args: { loading: true } };
export const Empty: Story = { args: { data: [], emptyMessage: 'No sources configured yet' } };

export const Compact: Story = {
  args: { caption: 'Sources', density: 'compact' },
};

const manyRows: Row[] = Array.from({ length: 24 }, (_, index) => ({
  id: String(index + 1),
  name: `Source ${index + 1}`,
  status: index % 3 === 0 ? 'paused' : 'active',
  count: (index + 1) * 128,
}));

export const StickyHeader: Story = {
  args: {
    caption: 'Sources (scroll the container — the header stays)',
    containerClassName: 'max-h-64 overflow-y-auto',
    data: manyRows,
  },
};

export const GlobalSearch: Story = {
  args: {
    caption: 'Sources',
    globalSearch: true,
    globalSearchPlaceholder: 'Search sources…',
    data: manyRows,
  },
};

export const DefaultSortDescending: Story = {
  args: {
    caption: 'Sources (sorted by events, descending, on mount)',
    defaultSort: { columnId: 'count', direction: 'desc' },
    data: manyRows,
  },
};

const describedColumns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name, sortable: true },
  {
    id: 'count',
    header: 'Events',
    headerDescription: 'lifetime events ingested',
    cell: (r) => r.count,
    sortable: true,
  },
  { id: 'status', header: 'Status', cell: (r) => r.status },
];

export const HeaderDescription: Story = {
  args: { columns: describedColumns, data, caption: 'Sources' },
};

export const Refreshing: Story = {
  args: { caption: 'Sources (refreshing in the background)', refreshing: true, data },
};

function SelectableTable() {
  const [selected, setSelected] = useState<ReadonlySet<string | number>>(new Set());
  return (
    <div>
      {selected.size > 0 ? (
        <p className="mb-2 text-sm text-fg-muted">{selected.size} selected</p>
      ) : null}
      <DataTable
        columns={columns}
        data={data}
        keyExtractor={(r) => r.id}
        caption="Sources (selectable — shift-click selects a range)"
        selectedKeys={selected}
        onSelectionChange={setSelected}
        selectionLabel={(r) => `Select ${r.name}`}
      />
    </div>
  );
}

export const Selectable: Story = {
  render: () => <SelectableTable />,
};

function PreselectedTable() {
  const [selected, setSelected] = useState<ReadonlySet<string | number>>(new Set(['1', '3']));
  return (
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(r) => r.id}
      caption="Sources (preselected rows)"
      selectedKeys={selected}
      onSelectionChange={setSelected}
      selectionLabel={(r) => `Select ${r.name}`}
    />
  );
}

export const SelectedRows: Story = {
  render: () => <PreselectedTable />,
};

function ExpandableTable() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  return (
    <DataTable
      columns={columns}
      data={data}
      keyExtractor={(r) => r.id}
      caption="Sources (expandable)"
      expandable
      isRowExpanded={(r) => expandedId === r.id}
      onRowClick={(r) => setExpandedId((current) => (current === r.id ? null : r.id))}
      renderExpandedRow={(r) => (
        <p className="text-sm text-fg-muted">
          {r.name} has ingested {r.count} events.
        </p>
      )}
    />
  );
}

export const Expandable: Story = {
  render: () => <ExpandableTable />,
};

function ExportableTable() {
  const [visibleRows, setVisibleRows] = useState<Row[]>([]);
  const [exported, setExported] = useState<string | null>(null);
  return (
    <div>
      <div className="mb-2 flex items-center gap-3">
        <Button
          size="sm"
          variant="secondary"
          disabled={visibleRows.length === 0}
          onClick={() => setExported(visibleRows.map((r) => r.name).join(', '))}
        >
          Export visible rows
        </Button>
        <span className="text-sm text-fg-muted">{visibleRows.length} rows visible</span>
      </div>
      <DataTable
        columns={columns}
        data={manyRows}
        keyExtractor={(r) => r.id}
        caption="Sources (export exactly what is filtered and sorted)"
        globalSearch
        defaultSort={{ columnId: 'count', direction: 'desc' }}
        onProcessedRowsChange={setVisibleRows}
      />
      {exported ? <p className="mt-2 text-sm text-fg-muted">Exported: {exported}</p> : null}
    </div>
  );
}

export const ExportProcessedRows: Story = {
  render: () => <ExportableTable />,
};

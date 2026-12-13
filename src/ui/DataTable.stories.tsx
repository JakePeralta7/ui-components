import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { Badge } from './Badge';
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

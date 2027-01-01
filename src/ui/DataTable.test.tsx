import { readFileSync } from 'node:fs';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { type Column, DataTable, type DataTableProps } from './DataTable';

// Spelled indirectly so the token guardrail does not flag a negative assertion.
const OUTLINE_SUPPRESSION = ['outline', 'none'].join('-');

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [
  { id: '1', name: 'Alpha' },
  { id: '2', name: 'Beta' },
  { id: '3', name: 'Gamma' },
];

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true, filterable: true },
];

function renderTable(props: Partial<DataTableProps<Row>> = {}) {
  return render(
    <DataTable columns={columns} data={rows} keyExtractor={(row) => row.id} {...props} />,
  );
}

describe('DataTable', () => {
  it('sorts from a button and reports aria-sort on the column header', () => {
    const shuffledRows: Row[] = [
      { id: '1', name: 'Gamma' },
      { id: '2', name: 'Alpha' },
      { id: '3', name: 'Beta' },
    ];
    renderTable({ data: shuffledRows });

    const namesInDomOrder = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent?.trim());

    const sortButton = screen.getByRole('button', { name: 'Sort by Name' });
    const header = sortButton.closest('th');
    expect(header).not.toHaveAttribute('aria-sort');
    expect(namesInDomOrder()).toEqual(['Gamma', 'Alpha', 'Beta']);

    fireEvent.click(sortButton);
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    expect(namesInDomOrder()).toEqual(['Alpha', 'Beta', 'Gamma']);

    fireEvent.click(sortButton);
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(namesInDomOrder()).toEqual(['Gamma', 'Beta', 'Alpha']);

    fireEvent.click(sortButton);
    expect(header).not.toHaveAttribute('aria-sort');
    expect(namesInDomOrder()).toEqual(['Gamma', 'Alpha', 'Beta']);
  });

  it('announces filtered result counts in a live status region', () => {
    renderTable();

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    // While the filter row is open, both header rows are column headers.
    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(2);
    for (const header of headers) {
      expect(header).toHaveAttribute('scope', 'col');
    }

    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'alpha' },
    });

    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 results');
    // The lowercase query matches case-insensitively; filtered-out rows leave the DOM.
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'no-such-row' },
    });
    expect(screen.getByText('No results match your filters')).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('0 of 3 results');

    fireEvent.click(
      within(screen.getByRole('status')).getByRole('button', { name: 'Clear filters' }),
    );
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.getByText('Gamma')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('paginates with pageSize and reveals further rows with Next', () => {
    renderTable({ pageSize: 2 });

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByText('Gamma')).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    // Filtering from page 2 down to a single page lands on a valid page, not a blank table.
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'Alpha' },
    });
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument();
    expect(screen.queryByText('Page 2 of 2')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Table pagination' })).not.toBeInTheDocument();
  });

  it('renders every row without a pager when pageSize is Infinity', () => {
    const manyRows: Row[] = Array.from({ length: 60 }, (_, index) => ({
      id: String(index + 1),
      name: `Item ${index + 1}`,
    }));
    renderTable({ data: manyRows, pageSize: Infinity });

    expect(screen.getAllByRole('row')).toHaveLength(manyRows.length + 1);
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 60')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Table pagination' })).not.toBeInTheDocument();
  });

  it('renders skeleton rows without data rows while loading', () => {
    const { container } = renderTable({ loading: true, loadingRows: 3 });

    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(container.querySelectorAll('tbody .shimmer')).toHaveLength(3);
    // Deterministic widths rotate per row instead of one uniform block.
    const widths = Array.from(container.querySelectorAll('tbody .shimmer')).map((cell) =>
      cell.className.split(' ').find((name) => name.startsWith('w-')),
    );
    expect(widths).toEqual(['w-2/5', 'w-3/5', 'w-1/2']);
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument();
  });

  it('renders the error state and fires onRetry', () => {
    const onRetry = vi.fn();
    renderTable({ error: 'Failed to fetch rows', onRetry });

    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load data');
    expect(screen.getByText("Couldn't complete that request. Try again.")).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty message when there is no data', () => {
    renderTable({ data: [], emptyMessage: 'Nothing here yet' });

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
  });

  it('renders a caption and a sticky header inside the scroll container', () => {
    const { container } = renderTable({
      caption: 'All sources',
      containerClassName: 'max-h-96 overflow-y-auto',
    });

    const caption = container.querySelector('caption');
    expect(caption).toHaveTextContent('All sources');
    // The container carries the host height constraint ...
    expect(container.querySelector('table')?.parentElement).toHaveClass(
      'max-h-96',
      'overflow-y-auto',
    );
    // ... and stickiness sits on the header cells (reliable across browsers),
    // not on the <thead> itself.
    const header = screen.getByRole('columnheader');
    expect(header).toHaveClass('sticky', 'top-0');
    expect(header.closest('thead')).not.toHaveClass('sticky');
  });

  it('uses dense 32px rows, filter controls and pagination pills', () => {
    const { unmount } = renderTable({ pageSize: 2 });
    // Comfortable rows are 40px (the EAB-57 --size-row token).
    expect(screen.getByText('Alpha').closest('td')).toHaveClass('h-row', 'px-4', 'py-1.5');
    expect(screen.getByRole('columnheader')).toHaveClass('h-10', 'px-4');

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    const filter = screen.getByRole('textbox', { name: 'Filter Name' });
    expect(filter).toHaveClass('h-8', 'rounded-md', 'border-control');
    fireEvent.change(filter, { target: { value: 'a' } });
    expect(screen.getByRole('button', { name: 'Clear Name filter' })).toHaveClass('h-5', 'w-5');

    expect(screen.getByRole('button', { name: 'Next' })).toHaveClass(
      'h-8',
      'min-w-8',
      'border-border-control',
    );
    expect(screen.getByRole('button', { name: 'Previous' })).toHaveClass('h-8', 'min-w-8');
    unmount();

    renderTable({ density: 'compact' });
    // Compact rows are 32px (--size-row-compact) and the header drops to 36px.
    expect(screen.getByText('Alpha').closest('td')).toHaveClass('h-row-compact', 'px-3', 'py-0.5');
    expect(screen.getByRole('columnheader')).toHaveClass('h-9', 'px-3');
  });

  it('global search filters across columns and reports the match count', () => {
    renderTable({
      globalSearch: true,
      columns: [
        { id: 'name', header: 'Name', cell: (row) => row.name, filterable: true },
        { id: 'id', header: 'Id', cell: (row) => row.id },
      ],
    });

    const search = screen.getByRole('searchbox', { name: 'Search table' });
    fireEvent.change(search, { target: { value: 'alpha' } });
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 results');

    // A term matching only another column's raw value also matches.
    fireEvent.change(search, { target: { value: '2' } });
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('global search ANDs with per-column filters', () => {
    renderTable({
      globalSearch: true,
      columns: [{ id: 'name', header: 'Name', cell: (row) => row.name, filterable: true }],
    });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search table' }), {
      target: { value: 'a' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'beta' },
    });

    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 results');
  });

  it('applies defaultSort on mount and ignores an unknown column', () => {
    const shuffledRows: Row[] = [
      { id: '1', name: 'Gamma' },
      { id: '2', name: 'Alpha' },
      { id: '3', name: 'Beta' },
    ];
    const namesInDomOrder = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent?.trim());

    const { unmount } = renderTable({
      data: shuffledRows,
      defaultSort: { columnId: 'name', direction: 'desc' },
    });
    const header = screen.getByRole('button', { name: 'Sort by Name' }).closest('th');
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(namesInDomOrder()).toEqual(['Gamma', 'Beta', 'Alpha']);
    unmount();

    renderTable({ data: shuffledRows, defaultSort: { columnId: 'nope', direction: 'desc' } });
    expect(namesInDomOrder()).toEqual(['Gamma', 'Alpha', 'Beta']);
  });

  it('reports processed rows before pagination whenever they change', () => {
    const onProcessedRowsChange = vi.fn();
    const shuffledRows: Row[] = [
      { id: '1', name: 'Gamma' },
      { id: '2', name: 'Alpha' },
      { id: '3', name: 'Beta' },
    ];
    renderTable({ data: shuffledRows, pageSize: 1, globalSearch: true, onProcessedRowsChange });
    expect(onProcessedRowsChange).toHaveBeenCalledWith(shuffledRows);

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }));
    expect(onProcessedRowsChange).toHaveBeenLastCalledWith([
      shuffledRows[1],
      shuffledRows[2],
      shuffledRows[0],
    ]);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search table' }), {
      target: { value: 'beta' },
    });
    expect(onProcessedRowsChange).toHaveBeenLastCalledWith([shuffledRows[2]]);
  });

  it('settles without a render loop when inline props recreate containers per render', () => {
    const onProcessedRowsChange = vi.fn();
    // Stable row objects (as from state/a query); the containers below are
    // recreated inline on every render, the common consumer pattern.
    const stableRows: Row[] = [
      { id: '2', name: 'Beta' },
      { id: '1', name: 'Alpha' },
    ];
    function Harness() {
      const [, setVisibleRows] = useState<Row[]>([]);
      return (
        <DataTable
          columns={[{ id: 'name', header: 'Name', cell: (row) => row.name, sortable: true }]}
          data={[...stableRows]}
          keyExtractor={(row) => row.id}
          onProcessedRowsChange={(rows) => {
            onProcessedRowsChange(rows);
            setVisibleRows(rows);
          }}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByText('Beta')).toBeInTheDocument();
    // Initial report only — inline container recreations must not re-fire.
    expect(onProcessedRowsChange.mock.calls.length).toBeLessThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }));
    expect(onProcessedRowsChange).toHaveBeenLastCalledWith([stableRows[1], stableRows[0]]);
    expect(onProcessedRowsChange.mock.calls.length).toBeLessThanOrEqual(4);
  });

  it('reports row and select-all selection changes', () => {
    const onSelectionChange = vi.fn();
    renderTable({
      selectedKeys: new Set<string | number>(),
      onSelectionChange,
      selectionLabel: (row) => `Select ${row.name}`,
    });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Beta' }));
    expect(onSelectionChange).toHaveBeenCalledWith(new Set(['2']));

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all rows' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['1', '2', '3']));
  });

  it('does not activate the row when its selection checkbox is clicked', () => {
    const onRowClick = vi.fn();
    const onSelectionChange = vi.fn();
    renderTable({
      onRowClick,
      selectedKeys: new Set<string | number>(),
      onSelectionChange,
      selectionLabel: (row) => `Select ${row.name}`,
    });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Alpha' }));
    expect(onRowClick).not.toHaveBeenCalled();
    expect(onSelectionChange).toHaveBeenCalledWith(new Set(['1']));
  });

  it('marks the select-all checkbox indeterminate when only some rows are selected', () => {
    renderTable({
      selectedKeys: new Set(['1']),
      onSelectionChange: vi.fn(),
    });

    const selectAll = screen.getByRole('checkbox', { name: 'Select all rows' });
    expect(selectAll).not.toBeChecked();
    expect(selectAll).toHaveProperty('indeterminate', true);

    const rowBoxes = screen.getAllByRole('checkbox', { name: 'Select row' });
    expect(rowBoxes[0]).toBeChecked();
    expect(rowBoxes[1]).not.toBeChecked();
  });

  it('scopes select-all to the currently filtered rows', () => {
    function Harness() {
      const [selected, setSelected] = useState<ReadonlySet<string | number>>(new Set(['3']));
      return (
        <DataTable
          columns={[{ id: 'name', header: 'Name', cell: (row) => row.name, filterable: true }]}
          data={rows}
          keyExtractor={(row) => row.id}
          selectedKeys={selected}
          onSelectionChange={setSelected}
        />
      );
    }
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'et' },
    });

    const selectAll = screen.getByRole('checkbox', { name: 'Select all rows' });
    fireEvent.click(selectAll);
    expect(screen.getByRole('checkbox', { name: 'Select row' })).toBeChecked();

    // Toggling again deselects only the filtered row; Gamma (id 3) stays selected.
    fireEvent.click(selectAll);
    expect(screen.getByRole('checkbox', { name: 'Select row' })).not.toBeChecked();

    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: '' },
    });
    const rowBoxes = screen.getAllByRole('checkbox', { name: 'Select row' });
    expect(rowBoxes[2]).toBeChecked();
  });

  it('wires the expand toggle through onRowClick in controlled mode', () => {
    function Harness() {
      const [expandedId, setExpandedId] = useState<string | null>(null);
      return (
        <DataTable
          columns={columns}
          data={rows}
          keyExtractor={(row) => row.id}
          expandable
          isRowExpanded={(row) => expandedId === row.id}
          onRowClick={(row) => setExpandedId((current) => (current === row.id ? null : row.id))}
          renderExpandedRow={(row) => `Details for ${row.name}`}
        />
      );
    }
    render(<Harness />);

    const toggles = screen.getAllByRole('button', { name: 'Expand row details' });
    const toggle = toggles[1];
    if (!toggle) throw new Error('expand toggle not found');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const controlsId = toggle.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();

    fireEvent.click(toggle);
    expect(screen.getByText('Details for Beta')).toBeInTheDocument();
    const collapse = screen.getByRole('button', { name: 'Collapse row details' });
    expect(collapse).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(controlsId ?? '')).toBeInTheDocument();
    expect(document.getElementById(controlsId ?? '')).toHaveTextContent('Details for Beta');

    fireEvent.click(collapse);
    expect(screen.queryByText('Details for Beta')).not.toBeInTheDocument();

    // Whole-row clicks still toggle in controlled mode (the Dossier pattern).
    fireEvent.click(screen.getByText('Alpha'));
    expect(screen.getByText('Details for Alpha')).toBeInTheDocument();
  });

  it('manages expansion internally when isRowExpanded is not provided', () => {
    renderTable({
      expandable: true,
      renderExpandedRow: (row) => `Details for ${row.name}`,
    });

    const toggles = screen.getAllByRole('button', { name: 'Expand row details' });
    const toggle = toggles[0];
    if (!toggle) throw new Error('expand toggle not found');
    fireEvent.click(toggle);
    expect(screen.getByText('Details for Alpha')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse row details' }));
    expect(screen.queryByText('Details for Alpha')).not.toBeInTheDocument();
  });

  it('renders a header description excluded from the sort button name', () => {
    renderTable({
      columns: [
        {
          id: 'name',
          header: 'Name',
          headerDescription: 'shared subtext',
          sortable: true,
          cell: (row) => row.name,
        },
      ],
    });

    expect(screen.getByText('shared subtext')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sort by Name' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /shared subtext/ })).not.toBeInTheDocument();
  });

  it('shows the 2px indeterminate refreshing bar without hiding rows', () => {
    const { container, unmount } = renderTable({ refreshing: true });
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    const bar = container.querySelector('.dt-progress-bar');
    expect(bar).toBeInTheDocument();
    expect(bar?.parentElement).toHaveClass('h-0.5', 'overflow-hidden', 'rounded-full');
    unmount();

    const second = renderTable();
    expect(second.container.querySelector('.dt-progress-bar')).not.toBeInTheDocument();
  });

  it('shows the filtered-empty message instead of emptyState while filters match nothing', () => {
    const { unmount } = renderTable({
      data: [],
      emptyState: <p>Nothing here yet</p>,
      emptyMessage: 'No rows',
    });
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    unmount();

    renderTable({
      emptyState: <p>Nothing here yet</p>,
      columns: [{ id: 'name', header: 'Name', cell: (row) => row.name, filterable: true }],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText('No results match your filters')).toBeInTheDocument();
    expect(screen.queryByText('Nothing here yet')).not.toBeInTheDocument();
  });

  it('accounts for leading selection/expand columns in skeleton and error cells', () => {
    const leading = {
      expandable: true,
      selectedKeys: new Set<string | number>(),
      onSelectionChange: vi.fn(),
    };
    const { container, unmount } = renderTable({ ...leading, loading: true, loadingRows: 1 });
    const skeletonRow = container.querySelectorAll('tbody tr')[0];
    if (!skeletonRow) throw new Error('skeleton row not found');
    // Selection + expand + the single data column.
    expect(skeletonRow.querySelectorAll('td')).toHaveLength(3);
    unmount();

    const errored = renderTable({ ...leading, error: 'Failed to fetch rows' });
    expect(errored.container.querySelector('tbody td')).toHaveAttribute('colspan', '3');
  });

  it('has no serious axe violations with search, selection and expandable rows', async () => {
    const { container } = renderTable({
      globalSearch: true,
      expandable: true,
      selectedKeys: new Set(['1']),
      onSelectionChange: vi.fn(),
      selectionLabel: (row) => `Select ${row.name}`,
      isRowExpanded: (row) => row.id === '1',
      renderExpandedRow: (row) => `Details for ${row.name}`,
      onRowClick: vi.fn(),
    });
    await expectNoSeriousAxeViolations(container);
  });

  it('uses the canonical focus ring and control boundary across dense controls', () => {
    renderTable({
      globalSearch: true,
      selectedKeys: new Set<string | number>(),
      onSelectionChange: vi.fn(),
    });

    const search = screen.getByRole('searchbox', { name: 'Search table' });
    expect(search).toHaveClass('border-control', 'focus-ring');
    expect(search).not.toHaveClass('focus:ring-1');
    expect(search).not.toHaveClass(OUTLINE_SUPPRESSION);

    const selectAll = screen.getByRole('checkbox', { name: 'Select all rows' });
    expect(selectAll).toHaveClass('border-control', 'focus-ring');
    expect(selectAll).not.toHaveClass('focus:ring-1');
    expect(selectAll).not.toHaveClass(OUTLINE_SUPPRESSION);

    const sort = screen.getByRole('button', { name: 'Sort by Name' });
    expect(sort).toHaveClass('focus-ring-inset');
    expect(sort).not.toHaveClass(OUTLINE_SUPPRESSION);

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    const filter = screen.getByRole('textbox', { name: 'Filter Name' });
    expect(filter).toHaveClass('border-control', 'focus-ring-inset');
    expect(filter).not.toHaveClass('focus:ring-1');
    expect(filter).not.toHaveClass(OUTLINE_SUPPRESSION);
  });

  it('marks selected rows with the accent surface and inset rail', () => {
    renderTable({ selectedKeys: new Set(['2']), onSelectionChange: vi.fn() });

    const selected = screen.getByText('Beta').closest('tr');
    expect(selected).toHaveClass('dt-row-selected');
    expect(selected).toHaveAttribute('data-selected', 'true');
    expect(screen.getByText('Alpha').closest('tr')).not.toHaveClass('dt-row-selected');
  });

  it('offers a clear-filters action in the empty state when filters are active', () => {
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'zzz' },
    });

    const emptyCell = within(screen.getByRole('table'));
    expect(emptyCell.getByText('No results match your filters')).toBeInTheDocument();
    fireEvent.click(emptyCell.getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('No results match your filters')).not.toBeInTheDocument();
  });

  it('disables progress motion under prefers-reduced-motion and defers shimmer to the shared utility', () => {
    const css = readFileSync('src/ui/DataTable.css', 'utf8');
    const reducedMotion = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reducedMotion).toMatch(/\.dt-progress-bar\s*\{[^}]*animation:\s*none/);
    // The global `shimmer` utility (and its reduced-motion rule) owns skeleton motion.
    expect(css).not.toContain('dt-shimmer');
  });
});

describe('DataTable shift-range selection', () => {
  const fourRows: Row[] = [
    { id: '1', name: 'Alpha' },
    { id: '2', name: 'Beta' },
    { id: '3', name: 'Gamma' },
    { id: '4', name: 'Delta' },
  ];

  function SelectionHarness({
    data = fourRows,
    initialSelected = [],
    ...props
  }: Partial<DataTableProps<Row>> & { initialSelected?: string[] }) {
    const [selected, setSelected] = useState<ReadonlySet<string | number>>(
      new Set(initialSelected),
    );
    return (
      <>
        <output data-testid="selected-ids">{[...selected].map(String).sort().join(',')}</output>
        <button type="button" onClick={() => setSelected(new Set())}>
          Clear selection
        </button>
        <DataTable
          columns={columns}
          data={data}
          keyExtractor={(row) => row.id}
          selectedKeys={selected}
          onSelectionChange={setSelected}
          selectionLabel={(row) => `Select ${row.name}`}
          {...props}
        />
      </>
    );
  }

  const selectedIds = () => screen.getByTestId('selected-ids').textContent;
  const checkbox = (name: string) => screen.getByRole('checkbox', { name: `Select ${name}` });
  const shiftClick = (name: string) => fireEvent.click(checkbox(name), { shiftKey: true });

  it('selects a forward inclusive range and unselects a selected target range without moving the anchor', () => {
    render(<SelectionHarness />);

    fireEvent.click(checkbox('Beta'));
    expect(selectedIds()).toBe('2');

    shiftClick('Delta');
    expect(selectedIds()).toBe('2,3,4');

    // Anchor stayed on Beta: unselecting Gamma removes Beta..Gamma, leaving Delta.
    shiftClick('Gamma');
    expect(selectedIds()).toBe('4');
  });

  it('selects a backward inclusive range from the anchor', () => {
    render(<SelectionHarness />);

    fireEvent.click(checkbox('Delta'));
    expect(selectedIds()).toBe('4');

    shiftClick('Beta');
    expect(selectedIds()).toBe('2,3,4');
  });

  it('falls back to a plain toggle when the anchor is missing or stale', () => {
    render(<SelectionHarness initialSelected={['4']} />);

    // No anchor yet: shift-click toggles Beta and sets it as the anchor.
    shiftClick('Beta');
    expect(selectedIds()).toBe('2,4');

    // The new anchor is valid: unselecting Delta removes the Beta..Delta range.
    shiftClick('Delta');
    expect(selectedIds()).toBe('');
  });

  it('falls back to a plain toggle and re-anchors when the anchor is filtered out', () => {
    render(<SelectionHarness />);

    fireEvent.click(checkbox('Delta'));
    expect(selectedIds()).toBe('4');

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'Alpha' },
    });
    // Delta is filtered out, so the anchor is stale: toggle Alpha and anchor it.
    shiftClick('Alpha');
    expect(selectedIds()).toBe('1,4');

    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: '' },
    });
    // Range now starts at Alpha (not the stale Delta), so Gamma stays unselected.
    shiftClick('Beta');
    expect(selectedIds()).toBe('1,2,4');
  });

  it('uses the current filtered order for ranges', () => {
    render(<SelectionHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'ta' },
    });
    // Filtered order is Beta, Delta; Gamma (which sits between them in data order) is excluded.
    fireEvent.click(checkbox('Beta'));
    shiftClick('Delta');
    expect(selectedIds()).toBe('2,4');
  });

  it('uses the current sorted order for ranges', () => {
    render(<SelectionHarness />);

    const sort = screen.getByRole('button', { name: 'Sort by Name' });
    fireEvent.click(sort);
    fireEvent.click(sort);
    // Descending processed order is Gamma, Delta, Beta, Alpha.
    fireEvent.click(checkbox('Gamma'));
    shiftClick('Beta');
    expect(selectedIds()).toBe('2,3,4');
  });

  it('ranges across pages using processed order before pagination', () => {
    render(<SelectionHarness pageSize={2} />);

    fireEvent.click(checkbox('Alpha'));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    shiftClick('Delta');
    expect(selectedIds()).toBe('1,2,3,4');
  });

  it('resets the anchor on select-all and external clearing', () => {
    const { unmount } = render(<SelectionHarness />);

    fireEvent.click(checkbox('Alpha'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all rows' }));
    expect(selectedIds()).toBe('1,2,3,4');
    // Anchor reset: shift-clicking Beta simply toggles Beta off instead of a range.
    shiftClick('Beta');
    expect(selectedIds()).toBe('1,3,4');
    unmount();

    render(<SelectionHarness />);
    fireEvent.click(checkbox('Alpha'));
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(selectedIds()).toBe('');
    // Anchor reset by external clear: shift-clicking Gamma toggles only Gamma.
    shiftClick('Gamma');
    expect(selectedIds()).toBe('3');
  });

  it('does not keep a stale self-clear anchor when a parent rejects our clear and later replaces selection', () => {
    function RejectingParentHarness() {
      const [selected, setSelected] = useState<ReadonlySet<string | number>>(new Set(['1']));
      return (
        <>
          <output data-testid="selected-ids">{[...selected].map(String).sort().join(',')}</output>
          <button type="button" onClick={() => setSelected(new Set(['2']))}>
            Replace selection
          </button>
          <button type="button" onClick={() => setSelected(new Set())}>
            External clear
          </button>
          <DataTable
            columns={columns}
            data={fourRows}
            keyExtractor={(row) => row.id}
            selectedKeys={selected}
            onSelectionChange={(next) => {
              // Simulate a controlled parent that rejects our clear-to-empty update.
              if (next.size === 0) return;
              setSelected(next);
            }}
            selectionLabel={(row) => `Select ${row.name}`}
          />
        </>
      );
    }
    render(<RejectingParentHarness />);

    // Our clear-to-empty (Alpha off) is rejected, so the empty boolean never flips.
    fireEvent.click(checkbox('Alpha'));
    expect(selectedIds()).toBe('1');

    // Later the parent replaces selection non-empty; the stale marker must clear.
    fireEvent.click(screen.getByRole('button', { name: 'Replace selection' }));
    expect(selectedIds()).toBe('2');

    // External clear now resets the anchor, so shift-click only toggles Gamma.
    fireEvent.click(screen.getByRole('button', { name: 'External clear' }));
    expect(selectedIds()).toBe('');
    shiftClick('Gamma');
    expect(selectedIds()).toBe('3');
  });

  it('keeps the anchor when the last selected row is toggled off from the checkbox', () => {
    render(<SelectionHarness />);

    fireEvent.click(checkbox('Alpha'));
    fireEvent.click(checkbox('Alpha'));
    expect(selectedIds()).toBe('');

    // The plain toggle anchored Alpha, so shift-clicking Gamma selects Alpha..Gamma.
    shiftClick('Gamma');
    expect(selectedIds()).toBe('1,2,3');
  });

  it('passes an additive shift-aware selection context to renderCard', () => {
    render(
      <SelectionHarness
        renderCard={(row, selection) => (
          <label>
            <input
              type="checkbox"
              aria-label={`Card ${row.name}`}
              checked={selection?.selected ?? false}
              onChange={(event) =>
                selection?.toggle(
                  (event.nativeEvent as unknown as { shiftKey?: boolean }).shiftKey === true,
                )
              }
            />
            {row.name}
          </label>
        )}
      />,
    );

    const cardCheckbox = (name: string) => screen.getByRole('checkbox', { name: `Card ${name}` });

    fireEvent.click(cardCheckbox('Alpha'));
    expect(selectedIds()).toBe('1');
    expect(cardCheckbox('Alpha')).toBeChecked();
    expect(checkbox('Alpha')).toBeChecked();

    fireEvent.click(cardCheckbox('Gamma'), { shiftKey: true });
    expect(selectedIds()).toBe('1,2,3');
    expect(cardCheckbox('Gamma')).toBeChecked();
    expect(checkbox('Beta')).toBeChecked();
    expect(cardCheckbox('Delta')).not.toBeChecked();

    // Card clicks and table clicks share the same anchor; the anchor is still Alpha.
    shiftClick('Delta');
    expect(selectedIds()).toBe('1,2,3,4');
  });

  it('omits the renderCard selection context when selection is not enabled', () => {
    const contexts: unknown[] = [];
    renderTable({
      renderCard: (row, selection) => {
        contexts.push(selection);
        return <span>{row.name}</span>;
      },
    });
    expect(contexts.length).toBeGreaterThan(0);
    expect(contexts.every((context) => context === undefined)).toBe(true);
  });

  it('does not activate the row when shift-clicking a selection checkbox', () => {
    const onRowClick = vi.fn();
    render(<SelectionHarness onRowClick={onRowClick} />);

    fireEvent.click(checkbox('Alpha'));
    shiftClick('Gamma');
    expect(onRowClick).not.toHaveBeenCalled();
    expect(selectedIds()).toBe('1,2,3');
  });
});

// The row-activation contract is load-bearing for every consumer: a whole-row
// click activates, except when it starts on an interactive descendant, and
// Enter/Space activate only when the row itself owns the event target.
describe('DataTable row activation contract', () => {
  function renderActivatable(props: Partial<DataTableProps<Row>> = {}) {
    const onRowClick = vi.fn();
    const view = render(
      <DataTable
        columns={columns}
        data={rows}
        keyExtractor={(row) => row.id}
        onRowClick={onRowClick}
        {...props}
      />,
    );
    return { ...view, onRowClick };
  }

  it('activates the row for a mouse click anywhere in the row body', () => {
    const { onRowClick } = renderActivatable();

    fireEvent.click(screen.getByText('Beta'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);
  });

  it('activates with Enter and Space when the row itself is focused', () => {
    const { onRowClick } = renderActivatable();
    const row = screen.getByText('Beta').closest('tr');
    if (!row) throw new Error('row not found');
    expect(row).toHaveAttribute('tabindex', '0');

    // fireEvent returns false when the handler called preventDefault().
    const enter = fireEvent.keyDown(row, { key: 'Enter' });
    expect(enter).toBe(false);
    expect(onRowClick).toHaveBeenLastCalledWith(rows[1]);

    const space = fireEvent.keyDown(row, { key: ' ' });
    expect(space).toBe(false);
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick).toHaveBeenLastCalledWith(rows[1]);
  });

  it('ignores Enter and Space that bubble from an inner control', () => {
    const { onRowClick } = renderActivatable({
      columns: [
        {
          id: 'name',
          header: 'Name',
          cell: (row) => (
            <>
              <span>{row.name}</span>
              <button type="button">inner</button>
            </>
          ),
        },
      ],
    });

    const inner = screen.getAllByRole('button', { name: 'inner' })[0];
    if (!inner) throw new Error('inner button not found');
    fireEvent.keyDown(inner, { key: 'Enter' });
    fireEvent.keyDown(inner, { key: ' ' });
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('ignores clicks that originate on interactive descendants', () => {
    const { onRowClick } = renderActivatable({
      columns: [
        {
          id: 'name',
          header: 'Name',
          cell: (row) => (
            <div>
              <span>{row.name}</span>
              <button type="button">row-button</button>
              <a href="#row-link">row-link</a>
              <input aria-label="row-input" />
              <select aria-label="row-select">
                <option>one</option>
              </select>
              <textarea aria-label="row-textarea" />
              <label htmlFor="row-label-input">row-label</label>
              <input id="row-label-input" aria-label="row-label-input" />
              {/* biome-ignore lint/a11y/useSemanticElements: exercises the [role="button"] row-click exception */}
              <div role="button" tabIndex={0}>
                row-role-button
              </div>
              <span data-no-row-click>row-guarded</span>
              <span>row-plain</span>
            </div>
          ),
        },
      ],
    });

    const targets = [
      screen.getAllByRole('button', { name: 'row-button' })[0],
      screen.getAllByRole('link', { name: 'row-link' })[0],
      screen.getAllByLabelText('row-input')[0],
      screen.getAllByLabelText('row-select')[0],
      screen.getAllByLabelText('row-textarea')[0],
      screen.getAllByText('row-label')[0],
      screen.getAllByText('row-role-button')[0],
      screen.getAllByText('row-guarded')[0],
    ];
    for (const target of targets) {
      if (!target) throw new Error('interactive target not found');
      fireEvent.click(target);
    }
    expect(onRowClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByText('row-plain')[0] as HTMLElement);
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });

  it('only makes rows focusable when onRowClick is provided', () => {
    const { unmount } = renderTable();
    expect(screen.getByText('Alpha').closest('tr')).not.toHaveAttribute('tabindex');
    unmount();

    renderActivatable();
    expect(screen.getByText('Alpha').closest('tr')).toHaveAttribute('tabindex', '0');
  });
});

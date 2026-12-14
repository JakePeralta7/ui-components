import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type Column, DataTable, type DataTableProps } from './DataTable';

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

  it('activates a row when a cell is clicked', () => {
    const onRowClick = vi.fn();
    renderTable({ onRowClick });

    fireEvent.click(screen.getByText('Alpha'));
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });

  it('does not activate a row when an interactive cell control is clicked', () => {
    const onRowClick = vi.fn();
    renderTable({
      onRowClick,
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

    const [firstInner] = screen.getAllByRole('button', { name: 'inner' });
    if (!firstInner) throw new Error('inner button not found');
    fireEvent.click(firstInner);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('activates a row with Enter when the row itself is focused', () => {
    const onRowClick = vi.fn();
    renderTable({ onRowClick });

    const row = screen.getByText('Beta').closest('tr');
    if (!row) throw new Error('row not found');
    fireEvent.keyDown(row, { key: 'Enter' });
    expect(onRowClick).toHaveBeenCalledWith(rows[1]);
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

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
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
    expect(container.querySelectorAll('tbody .animate-pulse')).toHaveLength(3);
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

  it('renders, sorts and filters through the gateway aliases', () => {
    const aliasRows: Row[] = [
      { id: '1', name: 'Gamma' },
      { id: '2', name: 'Alpha' },
      { id: '3', name: 'Beta' },
    ];
    render(
      <DataTable
        rows={aliasRows}
        rowKey={(row: Row) => row.id}
        columns={[
          {
            key: 'name',
            header: 'Name',
            render: (row: Row) => row.name,
            sortable: true,
            filterable: true,
          },
        ]}
      />,
    );

    expect(screen.getByText('Gamma')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }));
    const namesInDomOrder = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent?.trim());
    expect(namesInDomOrder()).toEqual(['Alpha', 'Beta', 'Gamma']);

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'beta' },
    });
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 results');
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
    expect(header).toHaveClass('sticky', 'top-0', 'bg-bg-muted');
    expect(header.closest('thead')).not.toHaveClass('sticky');
  });

  it('tightens cell padding in compact density and keeps comfortable padding by default', () => {
    const { unmount } = renderTable();
    expect(screen.getByText('Alpha').closest('td')).toHaveClass('px-4', 'py-3');
    unmount();

    renderTable({ density: 'compact' });
    expect(screen.getByText('Alpha').closest('td')).toHaveClass('px-3', 'py-1.5');
    expect(screen.getByRole('columnheader')).toHaveClass('px-3', 'py-2');
  });
});

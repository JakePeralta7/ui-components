import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type Column, type DataTableProps } from './DataTable';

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
  it('marks both header rows with scope="col"', () => {
    renderTable();
    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(2);
    for (const header of headers) {
      expect(header).toHaveAttribute('scope', 'col');
    }
  });

  it('sorts from a button and reports aria-sort on the column header', () => {
    renderTable();

    const sortButton = screen.getByRole('button', { name: 'Sort by Name' });
    const header = sortButton.closest('th');
    expect(header).not.toHaveAttribute('aria-sort');

    fireEvent.click(sortButton);
    expect(header).toHaveAttribute('aria-sort', 'ascending');

    fireEvent.click(sortButton);
    expect(header).toHaveAttribute('aria-sort', 'descending');
  });

  it('activates a row through a button in the first cell', () => {
    const onRowClick = vi.fn();
    renderTable({ onRowClick });

    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });

  it('announces filtered result counts in a live status region', () => {
    renderTable();

    fireEvent.click(screen.getByRole('button', { name: 'Show filters' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Name' }), {
      target: { value: 'Alpha' },
    });

    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 results');
  });

  it('paginates with pageSize and reveals further rows with Next', () => {
    renderTable({ pageSize: 2 });

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByText('Gamma')).toBeInTheDocument();
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
  });

  it('renders every row without a pager when pageSize is Infinity', () => {
    renderTable({ pageSize: Infinity });

    expect(screen.getAllByRole('row')).toHaveLength(rows.length + 1);
    expect(
      screen.queryByRole('navigation', { name: 'Table pagination' }),
    ).not.toBeInTheDocument();
  });
});

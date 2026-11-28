import { ChevronDown, ChevronUp, Filter, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ErrorState } from './ErrorState';

export interface Column<T> {
  /** Shared API identifier; `key` is accepted as a gateway-compatible alias. */
  id?: string;
  /** @deprecated Gateway alias for `id`. */
  key?: string;
  header: string;
  /** Shared API renderer; `render` is accepted as a gateway-compatible alias. */
  cell?: (item: T) => ReactNode;
  /** @deprecated Gateway alias for `cell`. */
  render?: (item: T) => ReactNode;
  sortable?: boolean;
  sortValue?: (item: T) => string | number;
  filterValue?: (item: T) => string;
  filterable?: boolean;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  /** Shared API rows. `rows` is accepted as a gateway-compatible alias. */
  data?: T[];
  /** @deprecated Gateway alias for `data`. */
  rows?: T[];
  /** Shared API row key. `rowKey` is accepted as a gateway-compatible alias. */
  keyExtractor?: (item: T) => string | number;
  /** @deprecated Gateway alias for `keyExtractor`. */
  rowKey?: (item: T) => string | number;
  onRowClick?: (item: T) => void;
  rowClassName?: (item: T) => string | undefined;
  loading?: boolean;
  loadingRows?: number;
  emptyMessage?: string;
  error?: unknown | string;
  onRetry?: () => void;
  /** Screen-reader-only table caption. */
  caption?: string;
  /** Replaces the default empty message cell. */
  emptyState?: ReactNode;
  isRowExpanded?: (item: T) => boolean;
  renderExpandedRow?: (item: T) => ReactNode;
}

type SortDir = 'asc' | 'desc' | null;

interface NormalizedColumn<T> {
  id: string;
  header: string;
  cell: (item: T) => ReactNode;
  sortable?: boolean;
  sortValue?: (item: T) => string | number;
  filterValue?: (item: T) => string;
  filterable?: boolean;
  className?: string;
  headerClassName?: string;
}

function normalizeColumn<T>(col: Column<T>): NormalizedColumn<T> {
  return {
    ...col,
    id: col.id ?? col.key ?? col.header,
    cell: col.cell ?? col.render ?? (() => null),
  };
}

function rawValue<T>(item: T, col: NormalizedColumn<T>): string {
  if (col.filterValue) return col.filterValue(item);
  if (col.sortValue) return String(col.sortValue(item));
  return String(item[col.id as keyof T] ?? '');
}

function SkeletonCell() {
  return <div className="h-4 bg-bg-muted rounded animate-pulse w-3/5" />;
}

function SkeletonRow({ columns }: { columns: NormalizedColumn<unknown>[] }) {
  return (
    <tr>
      {columns.map((col) => (
        <td key={col.id} className="px-4 py-3">
          <SkeletonCell />
        </td>
      ))}
    </tr>
  );
}

export function DataTable<T>({
  columns,
  data,
  rows,
  keyExtractor,
  rowKey,
  onRowClick,
  rowClassName,
  loading = false,
  loadingRows = 5,
  emptyMessage = 'No data',
  error,
  onRetry,
  caption,
  emptyState,
  isRowExpanded,
  renderExpandedRow,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [filtersVisible, setFiltersVisible] = useState(() =>
    Object.values(filters).some((v) => v.trim()),
  );

  const normalizedColumns = useMemo(() => columns.map(normalizeColumn), [columns]);
  const sourceRows = useMemo(() => data ?? rows ?? [], [data, rows]);
  const getRowKey = (keyExtractor ?? rowKey ?? ((_item: T, index: number) => index)) as (
    item: T,
    index: number,
  ) => string | number;

  const hasActiveFilters = Object.keys(filters).some((k) => filters[k]?.trim());

  useEffect(() => {
    if (hasActiveFilters) setFiltersVisible(true);
  }, [hasActiveFilters]);

  const handleSort = (col: NormalizedColumn<T>) => {
    if (!col.sortable) return;
    if (sortKey !== col.id) {
      setSortKey(col.id);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else if (sortDir === 'desc') {
      setSortKey(null);
      setSortDir(null);
    }
  };

  const setFilter = (colId: string, value: string) => {
    setFilters((prev) => {
      if (value) return { ...prev, [colId]: value };
      const next = { ...prev };
      delete next[colId];
      return next;
    });
  };

  const clearFilters = useCallback(() => {
    setFilters({});
    setFiltersVisible(false);
  }, []);

  const processed = useMemo(() => {
    let result = sourceRows;

    const activeFilters = Object.entries(filters).filter(([, v]) => v.trim());
    if (activeFilters.length > 0) {
      result = result.filter((item) =>
        activeFilters.every(([colId, q]) => {
          const col = normalizedColumns.find((c) => c.id === colId);
          if (!col) return true;
          return rawValue(item, col).toLowerCase().includes(q.trim().toLowerCase());
        }),
      );
    }

    if (sortKey && sortDir) {
      const col = normalizedColumns.find((c) => c.id === sortKey);
      if (col) {
        result = [...result].sort((a, b) => {
          const aVal = col.sortValue ? col.sortValue(a) : rawValue(a, col);
          const bVal = col.sortValue ? col.sortValue(b) : rawValue(b, col);
          if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
          if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }

    return result;
  }, [sourceRows, filters, sortKey, sortDir, normalizedColumns]);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-bg-muted sticky top-0">
            <tr>
              {normalizedColumns.map((col) => (
                <th
                  key={col.id}
                  onClick={() => handleSort(col)}
                  className={`px-4 py-3 text-left font-medium text-fg ${
                    col.sortable ? 'cursor-pointer select-none hover:bg-bg-inset' : ''
                  } ${col.headerClassName || ''}`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortable && sortKey === col.id && sortDir ? (
                      sortDir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                    ) : null}
                    {col.filterable ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFiltersVisible((v) => !v);
                        }}
                        className={`p-0.5 rounded transition-colors ${
                          filters[col.id]?.trim()
                            ? 'text-accent-500 bg-accent-500/10'
                            : 'text-fg-subtle hover:text-fg-muted'
                        }`}
                        title={filtersVisible ? 'Hide filters' : 'Show filters'}
                        aria-label={filtersVisible ? 'Hide filters' : 'Show filters'}
                      >
                        <Filter size={12} />
                      </button>
                    ) : null}
                  </span>
                </th>
              ))}
            </tr>
            {filtersVisible ? (
              <tr>
                {normalizedColumns.map((col) => (
                  <th key={col.id} className="px-4 py-2 text-left font-normal">
                    {col.filterable ? (
                      <div className="relative" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={filters[col.id] || ''}
                          onChange={(e) => setFilter(col.id, e.target.value)}
                          placeholder={`Filter ${col.header.toLowerCase()}...`}
                          aria-label={`Filter ${col.header}`}
                          className="w-full px-2.5 py-1.5 text-xs border border-border/60 rounded-md bg-bg-inset text-fg focus:outline-none focus:ring-1 focus:ring-accent-500/40 focus:border-accent-500/60 placeholder-fg-subtle transition-colors"
                        />
                        {filters[col.id] ? (
                          <button
                            type="button"
                            onClick={() => setFilter(col.id, '')}
                            aria-label={`Clear ${col.header} filter`}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg-muted"
                          >
                            <X size={12} />
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </th>
                ))}
              </tr>
            ) : null}
          </thead>
          <tbody className="divide-y divide-border">
            {error != null && error !== false ? (
              <tr>
                <td colSpan={normalizedColumns.length} className="px-4 py-6">
                  <ErrorState error={error} title="Unable to load data" onRetry={onRetry} />
                </td>
              </tr>
            ) : loading ? (
              Array.from({ length: loadingRows }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows have no stable identity
                <SkeletonRow key={i} columns={normalizedColumns as NormalizedColumn<unknown>[]} />
              ))
            ) : processed.length === 0 ? (
              <tr>
                <td colSpan={normalizedColumns.length} className="px-4 py-8 text-center text-fg-muted">
                  {emptyState ?? (hasActiveFilters ? 'No results match your filters' : emptyMessage)}
                </td>
              </tr>
            ) : (
              processed.map((item, index) => {
                const expanded = isRowExpanded?.(item) ?? false;
                return (
                  <Fragment key={getRowKey(item, index)}>
                    <tr
                      onClick={() => onRowClick?.(item)}
                      className={`${onRowClick ? 'cursor-pointer' : ''} hover:bg-bg-muted transition-colors duration-fast ${rowClassName?.(item) || ''}`}
                    >
                      {normalizedColumns.map((col) => (
                        <td key={col.id} className={`px-4 py-3 ${col.className || ''}`}>
                          {col.cell(item)}
                        </td>
                      ))}
                    </tr>
                    {expanded && renderExpandedRow ? (
                      <tr className="bg-bg-muted/40">
                        <td colSpan={normalizedColumns.length} className="px-4 py-3">
                          {renderExpandedRow(item)}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {hasActiveFilters && !loading && error == null ? (
        <div className="flex items-center gap-2 mt-2 text-xs text-fg-muted">
          <span>
            {processed.length} of {sourceRows.length} results
          </span>
          <button type="button" onClick={clearFilters} className="text-accent-500 hover:underline">
            Clear filters
          </button>
        </div>
      ) : null}
    </div>
  );
}

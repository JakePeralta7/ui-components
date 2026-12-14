import { ChevronDown, ChevronUp, Filter, X } from 'lucide-react';
import { Fragment, type ReactNode, useCallback, useMemo, useState } from 'react';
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
  /**
   * Optional mobile card renderer. When provided, the table is hidden below
   * `md` and each visible row is rendered through this function instead.
   */
  renderCard?: (item: T) => ReactNode;
  /** Rows per page; use `Infinity` to render every row at once. */
  pageSize?: number;
  /**
   * Cell padding density. `'comfortable'` (default) keeps the existing roomy
   * padding; `'compact'` tightens header and body cells for dense views.
   */
  density?: 'comfortable' | 'compact';
  /**
   * Classes for the table's scroll container. Constrain it (for example
   * `max-h-96 overflow-y-auto`) to give the sticky header row a scrolling
   * ancestor to stick within; without a height constraint the container
   * grows with the table and the sticky header simply sits at the top.
   */
  containerClassName?: string;
}

type SortDir = 'asc' | 'desc' | null;

const DEFAULT_PAGE_SIZE = 50;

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

function normalizePageSize(pageSize: number | undefined): number {
  if (pageSize === Infinity) return Infinity;
  if (pageSize != null && Number.isFinite(pageSize) && pageSize > 0) {
    return Math.max(1, Math.floor(pageSize));
  }
  return DEFAULT_PAGE_SIZE;
}

function SkeletonCell() {
  return <div className="h-6.5 bg-bg-muted rounded animate-pulse w-3/5" />;
}

function SkeletonRow({
  columns,
  cellClassName = 'px-4 py-3',
}: {
  columns: NormalizedColumn<unknown>[];
  cellClassName?: string;
}) {
  return (
    <tr>
      {columns.map((col) => (
        <td key={col.id} className={cellClassName}>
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
  renderCard,
  pageSize,
  density = 'comfortable',
  containerClassName,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [filtersVisible, setFiltersVisible] = useState(() =>
    Object.values(filters).some((v) => v.trim()),
  );
  const [page, setPage] = useState(1);

  const normalizedColumns = useMemo(() => columns.map(normalizeColumn), [columns]);
  const sourceRows = useMemo(() => data ?? rows ?? [], [data, rows]);
  const effectivePageSize = useMemo(() => normalizePageSize(pageSize), [pageSize]);
  const getRowKey = (keyExtractor ?? rowKey ?? ((_item: T, index: number) => index)) as (
    item: T,
    index: number,
  ) => string | number;

  const hasActiveFilters = Object.keys(filters).some((k) => filters[k]?.trim());

  const [prevHasActiveFilters, setPrevHasActiveFilters] = useState(hasActiveFilters);
  if (hasActiveFilters !== prevHasActiveFilters) {
    setPrevHasActiveFilters(hasActiveFilters);
    if (hasActiveFilters) setFiltersVisible(true);
  }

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
    setPage(1);
  };

  const setFilter = (colId: string, value: string) => {
    setPage(1);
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
    setPage(1);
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

  const pageCount = Math.max(1, Math.ceil(processed.length / effectivePageSize));

  // Clamp during render so first paint already shows the corrected page.
  if (page > pageCount) setPage(pageCount);

  const startIndex = effectivePageSize === Infinity ? 0 : (page - 1) * effectivePageSize;
  const visibleRows = processed.slice(startIndex, startIndex + effectivePageSize);
  const showCards = Boolean(renderCard) && !loading && error == null && processed.length > 0;

  const compact = density === 'compact';
  const headerCellClass = compact ? 'px-3 py-2' : 'px-4 py-3';
  const filterCellClass = compact ? 'px-3 py-1.5' : 'px-4 py-2';
  const bodyCellClass = compact ? 'px-3 py-1.5' : 'px-4 py-3';
  const scrollContainerClass = `${showCards ? 'hidden overflow-x-auto md:block' : 'overflow-x-auto'}${containerClassName ? ` ${containerClassName}` : ''}`;

  return (
    <div>
      <div className={scrollContainerClass}>
        <table className="w-full text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-bg-muted">
            <tr>
              {normalizedColumns.map((col) => {
                const activeSort = sortKey === col.id && sortDir ? sortDir : null;
                return (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={
                      activeSort ? (activeSort === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                    className={`sticky top-0 z-sticky bg-bg-muted ${headerCellClass} text-start font-medium text-fg ${col.headerClassName || ''}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.sortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col)}
                          aria-label={`Sort by ${col.header}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded hover:text-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500/40" /* ui-token-allow: outline-none */
                        >
                          {col.header}
                          {activeSort ? (
                            activeSort === 'asc' ? (
                              <ChevronUp size={14} />
                            ) : (
                              <ChevronDown size={14} />
                            )
                          ) : null}
                        </button>
                      ) : (
                        col.header
                      )}
                      {col.filterable ? (
                        <button
                          type="button"
                          onClick={() =>
                            setFiltersVisible((v) => !v)
                          } /* ui-token-allow: outline-none */
                          className={`flex h-11 w-11 items-center justify-center rounded transition-colors focus:outline-none focus:ring-1 focus:ring-accent-500/40 ${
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
                );
              })}
            </tr>
            {filtersVisible ? (
              <tr>
                {normalizedColumns.map((col) => (
                  <th
                    key={col.id}
                    scope="col"
                    className={`${filterCellClass} text-start font-normal`}
                  >
                    {col.filterable ? (
                      <div className="relative">
                        <input
                          type="text"
                          value={filters[col.id] || ''}
                          onChange={(e) => setFilter(col.id, e.target.value)}
                          placeholder={`Filter ${col.header.toLowerCase()}...`}
                          aria-label={`Filter ${col.header}`}
                          className="w-full px-2.5 py-1.5 text-base sm:text-xs border border-border/60 rounded-md bg-bg-inset text-fg focus:outline-none focus:ring-1 focus:ring-accent-500/40 focus:border-accent-500/60 placeholder-fg-faint transition-colors" /* ui-token-allow: outline-none */
                        />
                        {filters[col.id] ? (
                          <button
                            type="button"
                            onClick={() => setFilter(col.id, '')}
                            aria-label={`Clear ${col.header} filter`}
                            className="absolute end-1.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg-muted"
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
                  <ErrorState
                    error={error}
                    title="Unable to load data"
                    {...(onRetry !== undefined ? { onRetry } : {})}
                  />
                </td>
              </tr>
            ) : loading ? (
              Array.from({ length: loadingRows }, (_, i) => (
                <SkeletonRow
                  // biome-ignore lint/suspicious/noArrayIndexKey: skeleton rows have no stable identity
                  key={i}
                  columns={normalizedColumns as NormalizedColumn<unknown>[]}
                  cellClassName={bodyCellClass}
                />
              ))
            ) : processed.length === 0 ? (
              <tr>
                <td
                  colSpan={normalizedColumns.length}
                  className="px-4 py-8 text-center text-fg-muted"
                >
                  {emptyState ??
                    (hasActiveFilters ? 'No results match your filters' : emptyMessage)}
                </td>
              </tr>
            ) : (
              visibleRows.map((item, index) => {
                const expanded = isRowExpanded?.(item) ?? false;
                return (
                  <Fragment key={getRowKey(item, startIndex + index)}>
                    <tr
                      className={`hover:bg-bg-muted transition-colors duration-fast ${rowClassName?.(item) || ''}${onRowClick ? ' cursor-pointer' : ''}`}
                      tabIndex={onRowClick ? 0 : undefined}
                      onClick={
                        onRowClick
                          ? (e) => {
                              const target = e.target as HTMLElement;
                              if (
                                target.closest(
                                  'button, a, input, select, textarea, label, [role="button"], [data-no-row-click]',
                                )
                              )
                                return;
                              onRowClick(item);
                            }
                          : undefined
                      }
                      onKeyDown={
                        onRowClick
                          ? (e) => {
                              if (e.target !== e.currentTarget) return;
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onRowClick(item);
                              }
                            }
                          : undefined
                      }
                    >
                      {normalizedColumns.map((col) => {
                        const content = col.cell(item);
                        return (
                          <td key={col.id} className={`${bodyCellClass} ${col.className || ''}`}>
                            {content}
                          </td>
                        );
                      })}
                    </tr>
                    {expanded && renderExpandedRow ? (
                      <tr className="bg-bg-muted/40">
                        <td colSpan={normalizedColumns.length} className={bodyCellClass}>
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

      {showCards ? (
        <ul className="divide-y divide-border md:hidden">
          {visibleRows.map((item, index) => (
            <li key={getRowKey(item, startIndex + index)}>{renderCard?.(item)}</li>
          ))}
        </ul>
      ) : null}

      {hasActiveFilters && !loading && error == null ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 mt-2 text-xs text-fg-muted"
        >
          <span>
            {processed.length} of {sourceRows.length} results
          </span>
          <button type="button" onClick={clearFilters} className="text-accent-500 hover:underline">
            Clear filters
          </button>
        </div>
      ) : null}

      {pageCount > 1 ? (
        <nav
          aria-label="Table pagination"
          className="mt-2 flex items-center justify-end gap-2 text-xs text-fg-muted"
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1}
            className="inline-flex h-11 min-w-11 items-center justify-center rounded-md border border-border px-2 disabled:opacity-40"
          >
            Previous
          </button>
          <span>
            Page {page} of {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
            disabled={page === pageCount}
            className="inline-flex h-11 min-w-11 items-center justify-center rounded-md border border-border px-2 disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      ) : null}
    </div>
  );
}

/**
 * DataTable — the estate-wide hybrid table (decision D13).
 *
 * A native <table> with client-side sort, per-column filters, an optional
 * global search, and pagination owned internally; expansion and row
 * selection are controlled by the caller (see `expandable` / `selectedKeys`),
 * with this component rendering the affordances and reporting toggles.
 *
 * Row activation is load-bearing for every consumer and must not change
 * casually: `onRowClick` fires for whole-row clicks except clicks originating
 * on interactive elements (button, link, input, select, textarea, label,
 * [role="button"], [data-no-row-click]), and on Enter/Space when the row
 * itself is focused.
 */
import { ChevronDown, ChevronRight, ChevronUp, Filter, X } from 'lucide-react';
import {
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ErrorState } from './ErrorState';

export interface Column<T> {
  /** Column identifier used for sort/filter state; falls back to `header`. */
  id?: string;
  header: string;
  /** Optional subtext rendered under the header label (excluded from sort/filter names). */
  headerDescription?: ReactNode;
  cell?: (item: T) => ReactNode;
  sortable?: boolean;
  sortValue?: (item: T) => string | number;
  filterValue?: (item: T) => string;
  filterable?: boolean;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data?: T[];
  keyExtractor?: (item: T) => string | number;
  onRowClick?: (item: T) => void;
  rowClassName?: (item: T) => string | undefined;
  loading?: boolean;
  loadingRows?: number;
  emptyMessage?: string;
  error?: unknown | string;
  onRetry?: () => void;
  /** Screen-reader-only table caption. */
  caption?: string;
  /** Replaces the default empty message cell (not shown while filters match nothing). */
  emptyState?: ReactNode;
  isRowExpanded?: (item: T) => boolean;
  renderExpandedRow?: (item: T) => ReactNode;
  /**
   * Render a chevron toggle column for expanded rows, with `aria-expanded`
   * and `aria-controls` wired to the expanded row. In controlled mode
   * (`isRowExpanded` set) a toggle calls `onRowClick` — wire it to flip your
   * expanded state. Without `isRowExpanded`, expansion is managed internally.
   */
  expandable?: boolean;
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
  /**
   * Show a single search box above the table. A row matches when any column
   * matches — via the column's `filterValue`, else `sortValue`, else the raw
   * row value. Combines with (ANDs against) the per-column filters.
   */
  globalSearch?: boolean;
  /** Placeholder for the global search box. Defaults to `'Search…'`. */
  globalSearchPlaceholder?: string;
  /** Accessible label for the global search box. Defaults to `'Search table'`. */
  globalSearchLabel?: string;
  /**
   * Initial sort applied on mount, e.g. `{ columnId: 'ts', direction: 'desc' }`
   * for newest-first logs. Uncontrolled: header clicks take over from there.
   * An unknown `columnId` is ignored.
   */
  defaultSort?: { columnId: string; direction?: 'asc' | 'desc' };
  /**
   * Called with the rows after global/per-column filtering and sorting
   * (before pagination) whenever their contents change — e.g. to export
   * exactly the rows the user sees. Store the array as-is. The call is
   * contents-guarded: recreating `data` / `columns` inline per render (new
   * container identities, same row objects) does not re-fire while the rows
   * are unchanged, so storing the result in state cannot loop. Prefer stable
   * `data` / `columns` props (state/query/`useMemo` shapes) where practical.
   */
  onProcessedRowsChange?: (rows: T[]) => void;
  /**
   * Controlled row selection. Keys are the `keyExtractor` values of selected
   * rows (provide a stable `keyExtractor` — index keys shift under filtering).
   * When `selectedKeys` or `onSelectionChange` is provided, a checkbox column
   * is prepended, with a select-all header checkbox scoped to the currently
   * filtered rows.
   */
  selectedKeys?: ReadonlySet<string | number>;
  /** Called with the next selected-key set when a row or select-all checkbox changes. */
  onSelectionChange?: (keys: Set<string | number>) => void;
  /**
   * Accessible name for a row's selection checkbox, e.g. the row title.
   * Defaults to `'Select row'`.
   */
  selectionLabel?: (item: T) => string;
  /**
   * Show a slim pulsing bar above the table while keeping the current rows —
   * for background refetches that should not blank the table into loading
   * skeletons (leave `loading` false while refreshing).
   */
  refreshing?: boolean;
}

type SortDir = 'asc' | 'desc' | null;

const DEFAULT_PAGE_SIZE = 50;
const EMPTY_SELECTION: ReadonlySet<string | number> = new Set();

interface NormalizedColumn<T> {
  id: string;
  header: string;
  headerDescription?: ReactNode;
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
    id: col.id ?? col.header,
    cell: col.cell ?? (() => null),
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
  leadingCells = 0,
  cellClassName = 'px-4 py-3',
}: {
  columns: NormalizedColumn<unknown>[];
  leadingCells?: number;
  cellClassName?: string;
}) {
  return (
    <tr>
      {Array.from({ length: leadingCells }, (_, i) => (
        <td
          // biome-ignore lint/suspicious/noArrayIndexKey: skeleton cells have no stable identity
          key={`leading-${i}`}
          className={cellClassName}
        >
          <SkeletonCell />
        </td>
      ))}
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
  keyExtractor,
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
  expandable = false,
  renderCard,
  pageSize,
  density = 'comfortable',
  containerClassName,
  globalSearch = false,
  globalSearchPlaceholder,
  globalSearchLabel,
  defaultSort,
  onProcessedRowsChange,
  selectedKeys,
  onSelectionChange,
  selectionLabel,
  refreshing = false,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(defaultSort?.columnId ?? null);
  const [sortDir, setSortDir] = useState<SortDir>(
    defaultSort ? (defaultSort.direction ?? 'asc') : null,
  );
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [filtersVisible, setFiltersVisible] = useState(() =>
    Object.values(filters).some((v) => v.trim()),
  );
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [internalExpandedKeys, setInternalExpandedKeys] =
    useState<ReadonlySet<string | number>>(EMPTY_SELECTION);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const expandedIdPrefix = useId().replace(/:/g, '');

  const normalizedColumns = useMemo(() => columns.map(normalizeColumn), [columns]);
  const sourceRows = useMemo(() => data ?? [], [data]);
  const effectivePageSize = useMemo(() => normalizePageSize(pageSize), [pageSize]);
  const getRowKey = (keyExtractor ?? ((_item: T, index: number) => index)) as (
    item: T,
    index: number,
  ) => string | number;

  const hasColumnFilters = Object.keys(filters).some((k) => filters[k]?.trim());
  const hasGlobalFilter = globalSearchTerm.trim().length > 0;
  const hasActiveFilters = hasColumnFilters || hasGlobalFilter;

  const [prevHasColumnFilters, setPrevHasColumnFilters] = useState(hasColumnFilters);
  if (hasColumnFilters !== prevHasColumnFilters) {
    setPrevHasColumnFilters(hasColumnFilters);
    if (hasColumnFilters) setFiltersVisible(true);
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
    setGlobalSearchTerm('');
    setFiltersVisible(false);
    setPage(1);
  }, []);

  const clearGlobalSearch = useCallback(() => {
    setGlobalSearchTerm('');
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

    const term = globalSearchTerm.trim().toLowerCase();
    if (term) {
      result = result.filter((item) =>
        normalizedColumns.some((col) => rawValue(item, col).toLowerCase().includes(term)),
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
  }, [sourceRows, filters, globalSearchTerm, sortKey, sortDir, normalizedColumns]);

  // Report the processed (filtered/sorted, pre-pagination) rows so callers can
  // act on exactly what is visible — export being the motivating case. The
  // contents guard breaks the render -> effect -> setState cycle for callers
  // that store the reported rows while passing inline `data`/`columns` (new
  // container identities each render, same row objects): without it, every
  // recreation re-fires the effect into the storing parent.
  const lastReportedRowsRef = useRef<T[] | null>(null);
  useEffect(() => {
    const prev = lastReportedRowsRef.current;
    const unchanged =
      prev !== null &&
      prev.length === processed.length &&
      prev.every((row, index) => Object.is(row, processed[index]));
    if (unchanged) return;
    lastReportedRowsRef.current = processed;
    onProcessedRowsChange?.(processed);
  }, [processed, onProcessedRowsChange]);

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
  const selectionEnabled = onSelectionChange !== undefined || selectedKeys !== undefined;
  const leadingCellCount = (selectionEnabled ? 1 : 0) + (expandable ? 1 : 0);
  const totalColumns = normalizedColumns.length + leadingCellCount;
  const scrollContainerClass = `${showCards ? 'hidden overflow-x-auto md:block' : 'overflow-x-auto'}${containerClassName ? ` ${containerClassName}` : ''}`;

  const selectedKeySet = selectedKeys ?? EMPTY_SELECTION;
  // `processed` indices: visible rows are a slice of it (startIndex + i), so
  // these keys address the same rows the body renderer and toggles see.
  const processedRowKeys = processed.map((item, index) => getRowKey(item, index));
  const selectedProcessedCount = processedRowKeys.filter((key) => selectedKeySet.has(key)).length;
  const allProcessedSelected = processed.length > 0 && selectedProcessedCount === processed.length;
  const someProcessedSelected = selectedProcessedCount > 0;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someProcessedSelected && !allProcessedSelected;
    }
  }, [someProcessedSelected, allProcessedSelected]);

  const toggleRowSelection = (key: string | number) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedKeySet);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    onSelectionChange(next);
  };

  const toggleSelectAllRows = () => {
    if (!onSelectionChange) return;
    const next = new Set(selectedKeySet);
    if (allProcessedSelected) {
      for (const key of processedRowKeys) next.delete(key);
    } else {
      for (const key of processedRowKeys) next.add(key);
    }
    onSelectionChange(next);
  };

  const toggleExpanded = (item: T, key: string | number) => {
    if (isRowExpanded) {
      onRowClick?.(item);
      return;
    }
    setInternalExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const checkboxClassName =
    'h-4 w-4 cursor-pointer rounded border-border bg-bg-surface text-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500/40'; /* ui-token-allow: outline-none */

  return (
    <div>
      {globalSearch ? (
        <div className="mb-2">
          <div className="relative">
            <input
              type="search"
              value={globalSearchTerm}
              onChange={(e) => {
                setGlobalSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder={globalSearchPlaceholder ?? 'Search…'}
              aria-label={globalSearchLabel ?? 'Search table'}
              className="w-full px-2.5 py-1.5 text-base sm:text-xs border border-border/60 rounded-md bg-bg-inset text-fg focus:outline-none focus:ring-1 focus:ring-accent-500/40 focus:border-accent-500/60 placeholder-fg-faint transition-colors" /* ui-token-allow: outline-none */
            />
            {globalSearchTerm ? (
              <button
                type="button"
                onClick={clearGlobalSearch}
                aria-label="Clear search"
                className="absolute end-1.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg-muted"
              >
                <X size={12} />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {refreshing ? (
        <div aria-hidden="true" className="mb-2 h-1 animate-pulse rounded bg-accent-500/50" />
      ) : null}

      <div className={scrollContainerClass}>
        <table className="w-full text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-bg-muted">
            <tr>
              {selectionEnabled ? (
                <th
                  scope="col"
                  className={`sticky top-0 z-sticky bg-bg-muted ${headerCellClass} w-10 text-start`}
                >
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allProcessedSelected}
                    disabled={processed.length === 0 || loading}
                    onChange={toggleSelectAllRows}
                    className={checkboxClassName}
                  />
                </th>
              ) : null}
              {expandable ? (
                <th
                  scope="col"
                  className={`sticky top-0 z-sticky bg-bg-muted ${headerCellClass} w-10 text-start`}
                >
                  <span className="sr-only">Details</span>
                </th>
              ) : null}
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
                    {col.headerDescription ? (
                      <span className="block text-xs font-normal text-fg-muted">
                        {col.headerDescription}
                      </span>
                    ) : null}
                  </th>
                );
              })}
            </tr>
            {filtersVisible ? (
              <tr>
                {selectionEnabled ? <th scope="col" className={filterCellClass} /> : null}
                {expandable ? <th scope="col" className={filterCellClass} /> : null}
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
                <td colSpan={totalColumns} className="px-4 py-6">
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
                  leadingCells={leadingCellCount}
                  cellClassName={bodyCellClass}
                />
              ))
            ) : processed.length === 0 ? (
              <tr>
                <td colSpan={totalColumns} className="px-4 py-8 text-center text-fg-muted">
                  {hasActiveFilters
                    ? 'No results match your filters'
                    : (emptyState ?? emptyMessage)}
                </td>
              </tr>
            ) : (
              visibleRows.map((item, index) => {
                const rowKey = getRowKey(item, startIndex + index);
                const expanded =
                  isRowExpanded?.(item) ?? (expandable ? internalExpandedKeys.has(rowKey) : false);
                const expandedRowId = `${expandedIdPrefix}-expanded-${startIndex + index}`;
                return (
                  <Fragment key={rowKey}>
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
                      {selectionEnabled ? (
                        <td className={bodyCellClass}>
                          <input
                            type="checkbox"
                            aria-label={selectionLabel?.(item) ?? 'Select row'}
                            checked={selectedKeySet.has(rowKey)}
                            readOnly={onSelectionChange === undefined}
                            onChange={() => toggleRowSelection(rowKey)}
                            className={checkboxClassName}
                          />
                        </td>
                      ) : null}
                      {expandable ? (
                        <td className={bodyCellClass}>
                          <button
                            type="button"
                            aria-label={expanded ? 'Collapse row details' : 'Expand row details'}
                            aria-expanded={expanded}
                            aria-controls={expandedRowId}
                            onClick={() => toggleExpanded(item, rowKey)}
                            className="flex h-8 w-8 items-center justify-center rounded text-fg-muted hover:text-fg focus:outline-none focus:ring-1 focus:ring-accent-500/40" /* ui-token-allow: outline-none */
                          >
                            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                        </td>
                      ) : null}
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
                      <tr id={expandedRowId} className="bg-bg-muted/40">
                        <td colSpan={totalColumns} className={bodyCellClass}>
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

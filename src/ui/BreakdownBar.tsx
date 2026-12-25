import { cn } from '../lib/cn';
import { normalizeTone, type SemanticTone, toneSurfaceStyles } from './toneStyles';

export interface BreakdownBarSegment {
  label: string;
  count: number;
  /** Segment tone; defaults to `neutral` when omitted. */
  tone?: SemanticTone;
}

export interface BreakdownBarProps {
  segments: BreakdownBarSegment[];
  className?: string;
}

/**
 * Horizontal list of labeled rows: a label, a bar proportional to the
 * largest `count` among `segments`, and the count itself. Bars are colored
 * via the shared semantic tone system (`toneSurfaceStyles`/`normalizeTone`),
 * the same tokens `Badge` uses.
 */
export function BreakdownBar({ segments, className }: BreakdownBarProps) {
  const max = Math.max(0, ...segments.map((segment) => segment.count));

  const rows = segments.map((segment, index) => ({
    key: `${index}-${segment.label}`,
    label: segment.label,
    count: segment.count,
    tone: normalizeTone(segment.tone),
    // Guard against dividing by zero: render every bar at 0% rather than NaN%.
    width: max > 0 ? (segment.count / max) * 100 : 0,
  }));

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {rows.map((row) => (
        <div key={row.key} className="flex items-center gap-3 text-small">
          <span className="w-28 shrink-0 truncate text-fg-muted">{row.label}</span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-bg-muted">
            <span
              data-tone={row.tone}
              className={cn('block h-full rounded-full border', toneSurfaceStyles[row.tone])}
              style={{ width: `${row.width}%` }}
            />
          </span>
          <span className="w-10 shrink-0 text-right font-medium tabular-nums text-fg">
            {row.count}
          </span>
        </div>
      ))}
    </div>
  );
}

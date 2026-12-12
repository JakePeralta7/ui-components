import { useId } from 'react';
import { cn } from '../lib/cn';
import { normalizeTone, type SemanticTone } from './toneStyles';

export interface MeterSegment {
  value: number;
  /** Segment color; defaults to the meter tone (or the accent fill). */
  tone?: SemanticTone;
  /** Optional description, exposed as the segment tooltip. */
  label?: string;
}

export interface MeterProps {
  label?: string;
  value: number;
  /** Upper bound of the range. Defaults to 100. */
  max?: number;
  /** Semantic fill tone; omitted renders the accent fill. */
  tone?: SemanticTone;
  /** Ordered parts that make up the visual fill. */
  segments?: MeterSegment[];
  /** Show the clamped value next to the label. */
  showValue?: boolean;
  className?: string;
  /** Accessible name that wins over `label`. */
  ariaLabel?: string;
}

/** The fill can be accent (the default) or any shared semantic tone. */
type MeterTone = SemanticTone | 'accent';

const fillStyles: Record<MeterTone, string> = {
  accent: 'bg-accent-500',
  neutral: 'bg-fg-muted',
  info: 'bg-accent-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
};

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Labelled gauge meter (`role="meter"`): a value within a known range.
 * For determinate task progress use a native progress element instead.
 * `segments` draws an ordered, multi-tone fill while `value`/`max` stay the
 * accessible range reported to assistive technology.
 */
export function Meter({
  label,
  value,
  max = 100,
  tone,
  segments,
  showValue = false,
  className,
  ariaLabel,
}: MeterProps) {
  const labelId = useId();
  const total = Number.isFinite(max) && max > 0 ? max : 100;
  const current = clamp(finite(value), 0, total);
  const resolvedTone: MeterTone = tone ? normalizeTone(tone) : 'accent';

  // Widths are cumulative so one oversized segment cannot push later segments past the track.
  let remaining = total;
  const renderedSegments = segments?.map((segment, index) => {
    const segmentValue = clamp(finite(segment.value), 0, remaining);
    remaining -= segmentValue;
    return {
      key: `${index}-${segment.label ?? ''}`,
      width: (segmentValue / total) * 100,
      tone: segment.tone ? normalizeTone(segment.tone) : resolvedTone,
      label: segment.label,
    };
  });

  const nameProps = ariaLabel
    ? { 'aria-label': ariaLabel }
    : label
      ? { 'aria-labelledby': labelId }
      : {};

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label || showValue ? (
        <div className="flex items-baseline justify-between gap-2">
          {label ? (
            <span id={labelId} className="text-small text-fg-muted">
              {label}
            </span>
          ) : null}
          {showValue ? (
            <span className="ms-auto text-caption tabular-nums text-fg-muted">
              {current} / {total}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* biome-ignore lint/a11y/useSemanticElements: segmented fills and per-tone segments cannot render inside a native meter element (its children are fallback content), so the track needs role="meter" on a div */}
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={showValue ? `${current} / ${total}` : undefined}
        {...nameProps}
        className="h-2 w-full overflow-hidden rounded-full bg-bg-muted"
      >
        {renderedSegments ? (
          <div className="flex h-full w-full">
            {renderedSegments.map((segment) => (
              <div
                key={segment.key}
                data-segment=""
                data-tone={segment.tone}
                title={segment.label}
                className={cn('h-full', fillStyles[segment.tone])}
                style={{ width: `${segment.width}%` }}
              />
            ))}
          </div>
        ) : (
          <div
            data-tone={resolvedTone}
            className={cn('h-full rounded-full', fillStyles[resolvedTone])}
            style={{ width: `${(current / total) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

// biome-ignore-all lint/suspicious/noArrayIndexKey: skeleton placeholders are positional and never reorder
import { cn } from '../lib/cn';

interface SkeletonProps {
  lines?: number;
  height?: string;
  /** Additive shape hint; the default keeps the original block layout. */
  variant?: 'text' | 'block' | 'circle';
  className?: string;
}

const TEXT_WIDTHS = ['w-full', 'w-3/4', 'w-2/3', 'w-1/2'];

export function Skeleton({
  lines = 2,
  height = 'h-8',
  variant = 'block',
  className = '',
}: SkeletonProps) {
  if (variant === 'circle') {
    return <div aria-hidden="true" className={cn('shimmer size-10 rounded-full', className)} />;
  }

  if (variant === 'text') {
    const count = Math.max(lines, 1);
    return (
      <div aria-hidden="true" className={cn('space-y-2', className)}>
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className={cn('shimmer h-3 rounded-sm', TEXT_WIDTHS[i % TEXT_WIDTHS.length])}
          />
        ))}
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={cn('space-y-4', className)}>
      <div className={cn('shimmer w-48 rounded-md', height)} />
      {lines > 0
        ? Array.from({ length: lines }, (_, i) => (
            <div key={i} className="shimmer h-32 rounded-card" />
          ))
        : null}
    </div>
  );
}

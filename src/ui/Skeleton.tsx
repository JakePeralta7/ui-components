interface SkeletonProps {
  lines?: number;
  height?: string;
  className?: string;
}

export function Skeleton({ lines = 2, height = 'h-8', className = '' }: SkeletonProps) {
  return (
    <div className={`animate-pulse space-y-4 ${className}`}>
      <div className={`${height} w-48 bg-bg-muted rounded`} />
      {lines > 0
        ? Array.from({ length: lines }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders are positional and never reorder
            <div key={i} className="h-32 bg-bg-muted rounded-lg" />
          ))
        : null}
    </div>
  );
}

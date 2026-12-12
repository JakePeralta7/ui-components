interface UpdateTimestampProps {
  lastUpdated: Date | null;
  className?: string;
}

export function UpdateTimestamp({ lastUpdated, className }: UpdateTimestampProps) {
  if (!lastUpdated || !Number.isFinite(lastUpdated.getTime())) {
    return <span className={className}>Not updated yet</span>;
  }

  const diffSecs = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  let timeAgo: string;
  if (diffSecs < 60) timeAgo = 'just now';
  else if (diffMins < 60) timeAgo = `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  else if (diffHours < 24) timeAgo = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  else timeAgo = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return (
    <span className={className} title={lastUpdated.toLocaleString()}>
      Last updated: {timeAgo}
    </span>
  );
}

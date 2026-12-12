import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UpdateTimestamp } from './UpdateTimestamp';

function secondsAgo(seconds: number) {
  return new Date(Date.now() - seconds * 1000);
}

describe('UpdateTimestamp', () => {
  it('shows a placeholder when nothing has been updated', () => {
    render(<UpdateTimestamp lastUpdated={null} className="text-xs" />);
    expect(screen.getByText('Not updated yet')).toHaveClass('text-xs');
  });

  it.each([
    [5, 'just now'],
    [60, '1 minute ago'],
    [2 * 60, '2 minutes ago'],
    [3600, '1 hour ago'],
    [2 * 3600, '2 hours ago'],
    [24 * 3600, '1 day ago'],
    [2 * 24 * 3600, '2 days ago'],
  ])('formats %i seconds ago as %s', (seconds, expected) => {
    render(<UpdateTimestamp lastUpdated={secondsAgo(seconds)} />);
    expect(screen.getByText(`Last updated: ${expected}`)).toBeInTheDocument();
  });

  it('exposes the absolute timestamp in the title', () => {
    const date = new Date(Date.now() - 5_000);
    render(<UpdateTimestamp lastUpdated={date} />);
    expect(screen.getByText(/Last updated:/)).toHaveAttribute('title', date.toLocaleString());
  });

  it('renders the empty placeholder for an invalid date', () => {
    render(<UpdateTimestamp lastUpdated={new Date('not-a-date')} className="text-xs" />);
    expect(screen.getByText('Not updated yet')).toHaveClass('text-xs');
    expect(screen.queryByText(/Last updated:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });
});

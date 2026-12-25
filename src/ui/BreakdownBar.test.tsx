import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BreakdownBar } from './BreakdownBar';

describe('BreakdownBar', () => {
  it('renders one row per segment with its label and count', () => {
    render(
      <BreakdownBar
        segments={[
          { label: 'Backlog', count: 3 },
          { label: 'Done', count: 7 },
        ]}
      />,
    );
    expect(screen.getByText('Backlog')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('renders nothing visually broken when all counts are zero', () => {
    render(<BreakdownBar segments={[{ label: 'Backlog', count: 0 }]} />);
    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stamp } from './Stamp';

describe('Stamp', () => {
  it('renders the label as visible text', () => {
    render(<Stamp label="Approved" />);
    expect(screen.getByText('Approved')).toBeInTheDocument();
  });

  it('exposes the normalized tone and defaults to neutral', () => {
    const { rerender } = render(<Stamp label="Draft" />);
    expect(screen.getByText('Draft')).toHaveAttribute('data-tone', 'neutral');

    rerender(<Stamp label="Draft" tone="danger" />);
    expect(screen.getByText('Draft')).toHaveAttribute('data-tone', 'danger');
  });

  it('tilts left and right without rotating by default', () => {
    const { rerender } = render(<Stamp label="Seal" />);
    expect(screen.getByText('Seal')).not.toHaveClass('-rotate-3', 'rotate-3');

    rerender(<Stamp label="Seal" rotate="left" />);
    expect(screen.getByText('Seal')).toHaveClass('-rotate-3');

    rerender(<Stamp label="Seal" rotate="right" />);
    expect(screen.getByText('Seal')).toHaveClass('rotate-3');
  });

  it('only runs the entrance animation when animate is set', () => {
    const { rerender } = render(<Stamp label="Final" />);
    expect(screen.getByText('Final')).not.toHaveClass('animate-fade-in');

    rerender(<Stamp label="Final" animate />);
    expect(screen.getByText('Final')).toHaveClass('animate-fade-in');
  });
});

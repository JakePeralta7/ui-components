import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Loading, LoadingSpinner, Spinner } from './LoadingSpinner';

describe('LoadingSpinner', () => {
  it('renders an inline busy status with a message', () => {
    render(<LoadingSpinner text="Loading rows" />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status).toHaveTextContent('Loading rows');
    expect(status).toHaveClass('min-h-50');
    expect(status).not.toHaveClass('min-h-screen');
  });

  it('renders the full-page variant and accepts the label alias', () => {
    render(<LoadingSpinner fullPage label="Signing in" />);
    const status = screen.getByRole('status');
    expect(status).toHaveClass('min-h-screen');
    expect(status).toHaveTextContent('Signing in');
  });

  it('omits the message when none is provided', () => {
    render(<LoadingSpinner />);
    expect(screen.getByRole('status').querySelector('p')).toBeNull();
  });

  it('keeps the Loading default label and merges Spinner classes', () => {
    render(
      <>
        <Loading />
        <Spinner className="text-accent-500" />
      </>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    const spinner = document.querySelector('svg.text-accent-500');
    expect(spinner).not.toBeNull();
    expect(spinner).toHaveClass('animate-spin');
  });
});

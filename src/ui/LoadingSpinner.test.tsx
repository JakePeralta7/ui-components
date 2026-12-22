import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Loading, LoadingSpinner, Spinner } from './LoadingSpinner';

describe('LoadingSpinner', () => {
  it('renders an inline busy status with a message and the full-page variant with the label alias', () => {
    const { unmount } = render(<LoadingSpinner text="Loading rows" />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status).toHaveTextContent('Loading rows');
    expect(status).toHaveClass('min-h-50');
    expect(status).not.toHaveClass('min-h-screen');
    const icon = status.querySelector('svg');
    expect(icon).toHaveAttribute('data-size', 'sm');
    // Spinner keeps spinning under normal motion but respects reduced-motion.
    expect(icon).toHaveClass('animate-spin', 'motion-reduce:animate-none');
    unmount();

    render(<LoadingSpinner fullPage label="Signing in" />);
    const fullStatus = screen.getByRole('status');
    expect(fullStatus).toHaveClass('min-h-screen');
    expect(fullStatus).toHaveTextContent('Signing in');
    expect(fullStatus.querySelector('svg')).toHaveAttribute('data-size', 'lg');
  });

  it('omits the message when none is provided, keeps the Loading default label and merges Spinner classes', () => {
    const { unmount } = render(<LoadingSpinner />);
    expect(screen.getByRole('status').querySelector('p')).toBeNull();
    unmount();

    render(
      <>
        <Loading />
        <Spinner className="text-accent-500" />
      </>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    const spinner = document.querySelector('svg.text-accent-500');
    expect(spinner).not.toBeNull();
    expect(spinner).toHaveAttribute('data-size', 'md');
    expect(spinner).toHaveClass('animate-spin', 'motion-reduce:animate-none');
  });
});

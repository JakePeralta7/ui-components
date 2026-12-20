import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('keeps the block layout by default: a header plus the requested lines', () => {
    const { container } = render(<Skeleton lines={2} height="h-10" />);
    const root = container.firstElementChild;
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveClass('space-y-4');

    const placeholders = container.querySelectorAll('.shimmer');
    expect(placeholders).toHaveLength(3);
    expect(placeholders[0]).toHaveClass('h-10', 'w-48', 'rounded-md');
    expect(placeholders[1]).toHaveClass('h-32', 'rounded-card');
  });

  it('renders only the header when lines is zero', () => {
    const { container } = render(<Skeleton lines={0} />);
    expect(container.querySelectorAll('.shimmer')).toHaveLength(1);
  });

  it('renders stacked text lines with matching radius and deterministic widths', () => {
    const { container } = render(<Skeleton variant="text" lines={3} />);
    const lines = container.querySelectorAll('.shimmer');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toHaveClass('h-3', 'rounded-sm', 'w-full');
    expect(lines[1]).toHaveClass('w-3/4');
    expect(lines[2]).toHaveClass('w-2/3');
    expect(container.querySelector('.h-32')).toBeNull();
  });

  it('always renders at least one text line', () => {
    const { container } = render(<Skeleton variant="text" lines={0} />);
    expect(container.querySelectorAll('.shimmer')).toHaveLength(1);
  });

  it('renders a circular placeholder', () => {
    const { container } = render(<Skeleton variant="circle" className="ms-2" />);
    const circle = container.firstElementChild;
    expect(circle).toHaveClass('shimmer', 'size-10', 'rounded-full', 'ms-2');
    expect(circle?.childElementCount).toBe(0);
  });
});

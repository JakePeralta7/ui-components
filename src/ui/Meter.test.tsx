import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Meter } from './Meter';

describe('Meter', () => {
  it('clamps the value into the accessible range', () => {
    const { rerender } = render(<Meter label="Usage" value={150} />);
    const bar = screen.getByRole('meter');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', '100');

    rerender(<Meter label="Usage" value={-5} max={40} />);
    expect(bar).toHaveAttribute('aria-valuemax', '40');
    expect(bar).toHaveAttribute('aria-valuenow', '0');
  });

  it('names the meter from the label or an explicit aria label', () => {
    const { rerender } = render(<Meter label="Storage" value={30} />);
    expect(screen.getByRole('meter', { name: 'Storage' })).toBeInTheDocument();

    rerender(<Meter label="Storage" ariaLabel="Workspace storage" value={30} />);
    expect(screen.getByRole('meter', { name: 'Workspace storage' })).toBeInTheDocument();
  });

  it('renders segments in order and sizes them against max', () => {
    const { container } = render(
      <Meter
        label="Mix"
        value={50}
        max={100}
        segments={[
          { value: 20, tone: 'success', label: 'Passed' },
          { value: 30, tone: 'danger', label: 'Failed' },
        ]}
      />,
    );

    const segments = [...container.querySelectorAll('[data-segment]')];
    expect(segments).toHaveLength(2);
    expect(segments[0]).toHaveAttribute('data-tone', 'success');
    expect(segments[0]).toHaveAttribute('title', 'Passed');
    expect(segments[0]).toHaveStyle('width: 20%');
    expect(segments[1]).toHaveAttribute('data-tone', 'danger');
    expect(segments[1]).toHaveStyle('width: 30%');
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '50');
  });

  it('caps overflowing segments at the track', () => {
    const { container } = render(
      <Meter value={0} max={10} segments={[{ value: 8 }, { value: 8 }]} />,
    );

    const segments = [...container.querySelectorAll('[data-segment]')];
    expect(segments[0]).toHaveStyle('width: 80%');
    expect(segments[1]).toHaveStyle('width: 20%');
  });

  it('shows the label and value only when asked', () => {
    const { rerender } = render(<Meter label="Quota" value={25} max={50} />);
    expect(screen.getByText('Quota')).toBeInTheDocument();
    expect(screen.queryByText('25 / 50')).not.toBeInTheDocument();
    expect(screen.getByRole('meter')).not.toHaveAttribute('aria-valuetext');

    rerender(<Meter label="Quota" value={25} max={50} showValue />);
    expect(screen.getByText('25 / 50')).toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '25 / 50');
  });

  it('clamps the valuetext and visible value to max when value exceeds it', () => {
    render(<Meter label="Usage" value={150} max={100} showValue />);
    const bar = screen.getByRole('meter');
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(bar).toHaveAttribute('aria-valuetext', '100 / 100');
    expect(screen.getByText('100 / 100')).toBeInTheDocument();
  });

  it('falls back to a 100 range when max is not positive', () => {
    const { rerender } = render(<Meter label="Usage" value={25} max={0} />);
    const bar = screen.getByRole('meter');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', '25');

    rerender(<Meter label="Usage" value={25} max={-10} />);
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', '25');
    for (const attr of ['aria-valuemin', 'aria-valuemax', 'aria-valuenow']) {
      expect(Number.isFinite(Number(bar.getAttribute(attr)))).toBe(true);
    }
  });

  it('falls back to 0 when value is NaN', () => {
    render(<Meter label="Usage" value={Number.NaN} showValue />);
    const bar = screen.getByRole('meter');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar).toHaveAttribute('aria-valuetext', '0 / 100');
    expect(screen.getByText('0 / 100')).toBeInTheDocument();
    for (const attr of ['aria-valuemin', 'aria-valuemax', 'aria-valuenow']) {
      expect(Number.isFinite(Number(bar.getAttribute(attr)))).toBe(true);
    }
  });

  it('applies the tone to the single fill when no segments are given', () => {
    const { container } = render(<Meter label="Usage" value={40} tone="success" />);
    expect(container.querySelectorAll('[data-segment]')).toHaveLength(0);
    const fill = screen.getByRole('meter').querySelector('[data-tone]');
    expect(fill).toHaveAttribute('data-tone', 'success');
    expect(fill?.className).toContain('bg-success-500');
  });
});

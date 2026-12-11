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
});

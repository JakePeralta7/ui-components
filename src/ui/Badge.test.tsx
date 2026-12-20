import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('renders the compact caption surface for a semantic tone', () => {
    render(<Badge variant="info">Synced</Badge>);
    const badge = screen.getByText('Synced');

    expect(badge).toHaveAttribute('data-tone', 'info');
    expect(badge).toHaveClass('rounded-md', 'text-caption', 'px-1.5', 'py-0.5');
    expect(badge).toHaveClass('bg-accent-500/10', 'text-accent-700', 'border-accent-500/20');
  });

  it('renders an optional tone dot and omits it by default', () => {
    const view = render(
      <Badge variant="success" dot>
        Connected
      </Badge>,
    );
    const badge = screen.getByText('Connected');
    expect(badge).toHaveClass('gap-1.5');
    const dot = badge.querySelector('[aria-hidden="true"]');
    expect(dot).toHaveClass('size-1.5', 'rounded-full', 'bg-current');

    view.rerender(<Badge variant="success">Connected</Badge>);
    expect(screen.getByText('Connected').querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('keeps the deprecated tone aliases and the cleaned warning surface', () => {
    const view = render(<Badge tone="warn">Retrying</Badge>);
    expect(screen.getByText('Retrying')).toHaveAttribute('data-tone', 'warning');
    expect(screen.getByText('Retrying')).toHaveClass('bg-warning-500/10', 'border-warning-500/20');

    view.rerender(<Badge variant="error">Failed</Badge>);
    expect(screen.getByText('Failed')).toHaveAttribute('data-tone', 'danger');
  });

  it('lets a className override merge with the tone surface', () => {
    render(
      <Badge variant="neutral" className="uppercase">
        Idle
      </Badge>,
    );
    const badge = screen.getByText('Idle');
    expect(badge).toHaveClass('uppercase', 'bg-bg-muted');
  });
});

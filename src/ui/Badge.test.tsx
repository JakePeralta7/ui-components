import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('maps the semantic tone and renders the optional dot', () => {
    const view = render(<Badge variant="info">Synced</Badge>);
    expect(screen.getByText('Synced')).toHaveAttribute('data-tone', 'info');

    view.rerender(
      <Badge variant="success" dot>
        Connected
      </Badge>,
    );
    const badge = screen.getByText('Connected');
    expect(badge).toHaveAttribute('data-tone', 'success');
    const dot = badge.querySelector('[aria-hidden="true"]');
    expect(dot).toHaveClass('size-1.5', 'rounded-full', 'bg-current');

    view.rerender(<Badge variant="success">Connected</Badge>);
    expect(screen.getByText('Connected').querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('keeps the deprecated tone aliases and lets className merge', () => {
    const view = render(<Badge tone="warn">Retrying</Badge>);
    expect(screen.getByText('Retrying')).toHaveAttribute('data-tone', 'warning');

    view.rerender(<Badge variant="error">Failed</Badge>);
    expect(screen.getByText('Failed')).toHaveAttribute('data-tone', 'danger');

    view.rerender(
      <Badge variant="neutral" className="uppercase">
        Idle
      </Badge>,
    );
    expect(screen.getByText('Idle')).toHaveClass('uppercase', 'bg-bg-muted');
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title, description, icon and action', () => {
    render(
      <EmptyState
        title="No flows"
        description="Create one to get started."
        icon={<span data-testid="empty-icon">i</span>}
        action={<button type="button">New flow</button>}
        className="mt-4"
      />,
    );

    expect(screen.getByRole('heading', { name: 'No flows' })).toBeInTheDocument();
    expect(screen.getByText('Create one to get started.')).toBeInTheDocument();
    expect(screen.getByTestId('empty-icon')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New flow' })).toBeInTheDocument();

    const surface = screen.getByText('No flows').closest('div');
    expect(surface).toHaveClass(
      'mt-4',
      'rounded-card',
      'border-dashed',
      'border-border/70',
      'py-10',
      'text-center',
    );

    const iconSquare = screen.getByTestId('empty-icon').parentElement;
    expect(iconSquare).toHaveClass('size-10', 'rounded-card', 'bg-bg-muted', 'text-fg-muted');
    expect(screen.getByRole('heading', { name: 'No flows' })).toHaveClass(
      'text-small',
      'font-semibold',
    );
    expect(screen.getByText('Create one to get started.')).toHaveClass(
      'max-w-sm',
      'text-small',
      'text-fg-muted',
    );
    expect(screen.getByRole('button', { name: 'New flow' }).parentElement).toHaveClass('mt-3');
  });

  it('renders the preferred media slot and prefers it over the legacy icon', () => {
    const { rerender } = render(
      <EmptyState title="No flows" media={<span data-testid="empty-media">m</span>} />,
    );
    expect(screen.getByTestId('empty-media')).toBeInTheDocument();

    rerender(
      <EmptyState
        title="No flows"
        media={<span data-testid="empty-media">m</span>}
        icon={<span data-testid="empty-icon">i</span>}
      />,
    );
    expect(screen.getByTestId('empty-media')).toBeInTheDocument();
    expect(screen.queryByTestId('empty-icon')).not.toBeInTheDocument();
  });

  it('omits optional slots when they are not supplied', () => {
    render(<EmptyState title="Nothing here" />);
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('empty-icon')).not.toBeInTheDocument();
  });
});

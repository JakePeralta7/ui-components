import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card, CardBody, CardFooter, CardHeader } from './Card';

describe('Card', () => {
  it('renders as a plain container without button semantics or click affordances', () => {
    const { container } = render(<Card data-testid="card">Card content</Card>);

    const card = screen.getByTestId('card');
    expect(card).toBeInTheDocument();
    expect(card).not.toHaveAttribute('role', 'button');
    expect(card).not.toHaveAttribute('tabindex');
    expect(card).not.toHaveClass('cursor-pointer');
    expect(container.querySelector('button')).toBeNull();
  });

  it('defaults to the elevated surface treatment', () => {
    render(<Card data-testid="card">Card content</Card>);

    expect(screen.getByTestId('card')).toHaveClass(
      'rounded-card',
      'border',
      'border-border/60',
      'bg-bg-surface',
      'shadow-xs',
      'dark:shadow-sm',
      'p-5',
    );
  });

  it('renders the bordered variant flat, without elevation', () => {
    render(
      <Card data-testid="card" variant="bordered">
        Card content
      </Card>,
    );

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('rounded-card', 'border-border', 'bg-bg-surface');
    expect(card).not.toHaveClass('border-border/60');
    expect(card).not.toHaveClass('shadow-xs');
    expect(card).not.toHaveClass('dark:shadow-sm');
  });

  it('uses the tighter 16/20/24px padding scale', () => {
    const { rerender } = render(<Card data-testid="card" padding="sm" />);
    expect(screen.getByTestId('card')).toHaveClass('p-4');

    rerender(<Card data-testid="card" padding="md" />);
    expect(screen.getByTestId('card')).toHaveClass('p-5');

    rerender(<Card data-testid="card" padding="lg" />);
    expect(screen.getByTestId('card')).toHaveClass('p-6');

    rerender(<Card data-testid="card" padding="none" />);
    const card = screen.getByTestId('card');
    expect(card).not.toHaveClass('p-4');
    expect(card).not.toHaveClass('p-5');
    expect(card).not.toHaveClass('p-6');
  });

  it('styles the header title and description with the card type scale', () => {
    render(<CardHeader title="Configured MCPs" description="5 MCPs" />);

    expect(screen.getByRole('heading', { level: 2, name: 'Configured MCPs' })).toHaveClass(
      'text-base',
      'font-semibold',
      'tracking-display',
      'text-fg',
    );
    expect(screen.getByText('5 MCPs')).toHaveClass('text-small', 'text-fg-muted');
  });

  it('keeps body and footer aligned with the header padding', () => {
    render(
      <>
        <CardBody data-testid="body">Body</CardBody>
        <CardFooter data-testid="footer">Footer</CardFooter>
      </>,
    );

    expect(screen.getByTestId('body')).toHaveClass('px-5', 'pb-5', 'pt-0');
    expect(screen.getByTestId('footer')).toHaveClass(
      'flex',
      'items-center',
      'px-5',
      'pb-5',
      'pt-0',
    );
  });
});

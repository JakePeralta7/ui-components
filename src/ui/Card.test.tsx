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

  it('maps variant, padding and slot styles', () => {
    const { rerender } = render(<Card data-testid="card">Card content</Card>);

    expect(screen.getByTestId('card')).toHaveClass(
      'rounded-card',
      'border',
      'border-border/60',
      'bg-bg-surface',
      'shadow-xs',
      'dark:shadow-sm',
      'p-5',
    );

    rerender(
      <Card data-testid="card" variant="bordered">
        Card content
      </Card>,
    );
    const bordered = screen.getByTestId('card');
    expect(bordered).toHaveClass('rounded-card', 'border-border', 'bg-bg-surface');
    expect(bordered).not.toHaveClass('border-border/60');
    expect(bordered).not.toHaveClass('shadow-xs');
    expect(bordered).not.toHaveClass('dark:shadow-sm');

    for (const [padding, className] of [
      ['sm', 'p-4'],
      ['md', 'p-5'],
      ['lg', 'p-6'],
    ] as const) {
      rerender(<Card data-testid="card" padding={padding} />);
      expect(screen.getByTestId('card')).toHaveClass(className);
    }
    rerender(<Card data-testid="card" padding="none" />);
    expect(screen.getByTestId('card')).not.toHaveClass('p-4');
    expect(screen.getByTestId('card')).not.toHaveClass('p-5');
    expect(screen.getByTestId('card')).not.toHaveClass('p-6');

    rerender(
      <>
        <CardHeader title="Configured MCPs" description="5 MCPs" />
        <CardBody data-testid="body">Body</CardBody>
        <CardFooter data-testid="footer">Footer</CardFooter>
      </>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Configured MCPs' })).toHaveClass(
      'text-base',
      'font-semibold',
      'tracking-display',
      'text-fg',
    );
    expect(screen.getByText('5 MCPs')).toHaveClass('text-small', 'text-fg-muted');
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

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card } from './Card';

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
});

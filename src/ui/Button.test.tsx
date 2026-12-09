import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button asChild', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('merges styles and loading state onto the child element', () => {
    render(
      <Button asChild variant="secondary" loading>
        <a href="/next">Next</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'Next' });
    expect(link).toHaveAttribute('data-variant', 'secondary');
    expect(link).toHaveAttribute('data-loading', 'true');
    expect(link).toHaveAttribute('aria-busy', 'true');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('type');
    expect(link.className).toContain('bg-bg-surface');
  });

  it('warns in dev instead of silently dropping loading and icons', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Button asChild loading startIcon={<span data-testid="icon" />}>
        <a href="/next">Next</a>
      </Button>,
    );

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/asChild/);
    expect(screen.queryByTestId('icon')).not.toBeInTheDocument();
  });

  it('does not warn when asChild has no extra content to drop', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Button asChild>
        <a href="/next">Next</a>
      </Button>,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('reads NODE_ENV through globalThis: warns in development, silent in production', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const original = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'development';
      render(
        <Button asChild loading>
          <a href="/dev">Dev</a>
        </Button>,
      );
      expect(warn).toHaveBeenCalledTimes(1);

      warn.mockClear();
      process.env.NODE_ENV = 'production';
      render(
        <Button asChild loading>
          <a href="/prod">Prod</a>
        </Button>,
      );
      expect(warn).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = original;
    }
  });
});

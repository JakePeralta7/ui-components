import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorState, formatApiError } from './ErrorState';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error message sanitization', () => {
  it('does not expose raw string errors or bare Error messages', () => {
    const fromString = formatApiError('raw secret');
    expect(fromString.message).not.toContain('raw secret');
    expect(fromString.detail).toBeUndefined();

    const fromError = formatApiError(new Error('raw secret'));
    expect(fromError.message).not.toContain('raw secret');
    expect(fromError.detail).toBeUndefined();

    for (const error of ['raw secret', new Error('raw secret')]) {
      const view = render(<ErrorState error={error} />);
      expect(screen.queryByText(/raw secret/i)).not.toBeInTheDocument();
      expect(screen.queryByText('Technical details')).not.toBeInTheDocument();
      expect(screen.getByText(/try again/i)).toBeInTheDocument();
      view.unmount();
    }
  });
});

describe('formatApiError', () => {
  it.each([
    [403, "You don't have permission to do that."],
    [404, 'That item no longer exists. Refresh the page.'],
    [
      409,
      'Someone else changed this while you were editing. The latest server values were loaded.',
    ],
    [429, 'Too many attempts. Wait a moment and try again.'],
    [500, 'The server could not complete the request. Try again shortly.'],
  ])('maps status %s to a generic message', (status, message) => {
    expect(formatApiError({ status }).message).toBe(message);
  });

  it('keeps a safe detail while suppressing technical patterns', () => {
    const detail = 'Please quote reference REF-123 when contacting support.';
    const safe = formatApiError({ status: 500, detail });
    expect(safe.detail).toBe(detail);

    render(<ErrorState error={{ status: 500, detail }} />);
    expect(screen.getByText('Technical details')).toBeInTheDocument();
    expect(screen.getByText(detail)).toBeInTheDocument();
  });

  it('suppresses traceback, JWT-like and http_500 details', () => {
    for (const detail of [
      'Traceback (most recent call last):\n  File "app.py", line 1, in <module>',
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signature',
      'http_500 internal server failure',
    ]) {
      expect(formatApiError({ status: 500, detail }).detail).toBeUndefined();
    }
  });

  it('truncates details longer than 400 characters', () => {
    const formatted = formatApiError({
      status: 500,
      detail: 'x'.repeat(401),
    });
    expect(formatted.detail).toHaveLength(400);
    expect(formatted.detail).toBe('x'.repeat(400));
  });
});

describe('ErrorState', () => {
  it('announces failures with an alert, a danger icon, label-sized detail and a secondary retry', () => {
    render(
      <ErrorState error={{ status: 500, detail: 'Safe diagnostic REF-9' }} onRetry={() => {}} />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('data-tone', 'danger');
    expect(alert.querySelector('svg')).toHaveClass('text-danger-600');

    const details = screen.getByText('Technical details').closest('details');
    expect(details).toHaveClass('text-label', 'text-fg-faint');

    const retry = screen.getByRole('button', { name: /try again/i });
    expect(retry).toHaveAttribute('data-variant', 'secondary');
    expect(retry).toHaveClass('mt-1');
  });

  it('fires onRetry when Try again is clicked', () => {
    const onRetry = vi.fn();
    render(<ErrorState error="raw secret" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders both the title and the formatted message', () => {
    render(<ErrorState error={{ status: 404 }} title="Load failed" />);
    expect(screen.getByText('Load failed')).toBeInTheDocument();
    expect(screen.getByText('That item no longer exists. Refresh the page.')).toBeInTheDocument();
  });

  it('renders detail from a custom formatter in Technical details', () => {
    render(
      <ErrorState
        error={{ code: 'X' }}
        formatError={() => ({
          message: 'Custom failed',
          detail: 'Safe diagnostic REF-9',
        })}
      />,
    );
    expect(screen.getByText('Custom failed')).toBeInTheDocument();
    expect(screen.getByText('Technical details')).toBeInTheDocument();
    expect(screen.getByText('Safe diagnostic REF-9')).toBeInTheDocument();
  });

  it('falls back to the default formatter for an invalid formatter result', () => {
    render(
      <ErrorState error={{ status: 401 }} formatError={() => undefined as unknown as string} />,
    );
    expect(screen.getByText(/session has expired/i)).toBeInTheDocument();
  });
});

describe('ErrorBoundary', () => {
  it('renders a safe fallback and logs the error out of band', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    function Broken(): never {
      throw new Error('raw secret');
    }

    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: /couldn't load this page/i })).toBeInTheDocument();
    expect(screen.getByText(/could not finish loading/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    expect(screen.queryByText(/raw secret/i)).not.toBeInTheDocument();
    expect(consoleSpy).toHaveBeenCalledWith(
      'ErrorBoundary caught a render error',
      expect.objectContaining({ message: 'raw secret' }),
      expect.any(Object),
    );
  });

  it('recovers when Try again is clicked after healthy children replace the broken ones', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    function Broken(): never {
      throw new Error('raw secret');
    }

    const view = render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();

    view.rerender(
      <ErrorBoundary>
        <p>Healthy now</p>
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(screen.getByText('Healthy now')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /couldn't load this page/i }),
    ).not.toBeInTheDocument();
  });

  it('renders a custom fallback when one is supplied', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    function Broken(): never {
      throw new Error('raw secret');
    }

    render(
      <ErrorBoundary fallback={<p>Custom fallback</p>}>
        <Broken />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Custom fallback')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /couldn't load this page/i }),
    ).not.toBeInTheDocument();
  });
});

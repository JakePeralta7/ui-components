import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorState, formatApiError } from './ErrorState';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error message sanitization', () => {
  it('does not expose raw string errors', () => {
    const formatted = formatApiError('raw secret');
    expect(formatted.message).not.toContain('raw secret');
    expect(formatted.detail).toBeUndefined();

    render(<ErrorState error="raw secret" />);
    expect(screen.queryByText(/raw secret/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Technical details')).not.toBeInTheDocument();
    expect(screen.getByText(/try again/i)).toBeInTheDocument();
  });

  it('does not expose bare Error messages', () => {
    const error = new Error('raw secret');
    const formatted = formatApiError(error);
    expect(formatted.message).not.toContain('raw secret');
    expect(formatted.detail).toBeUndefined();

    render(<ErrorState error={error} />);
    expect(screen.queryByText(/raw secret/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Technical details')).not.toBeInTheDocument();
    expect(screen.getByText(/try again/i)).toBeInTheDocument();
  });

  it('renders a safe ErrorBoundary fallback and logs the error out of band', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    function Broken(): never {
      throw new Error('raw secret');
    }

    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );

    expect(
      screen.getByRole('heading', { name: /couldn't load this page/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/could not finish loading/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    expect(screen.queryByText(/raw secret/i)).not.toBeInTheDocument();
    expect(consoleSpy).toHaveBeenCalledWith(
      'ErrorBoundary caught a render error',
      expect.objectContaining({ message: 'raw secret' }),
      expect.any(Object),
    );
  });
});

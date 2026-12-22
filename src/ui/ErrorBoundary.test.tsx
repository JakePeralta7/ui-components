import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Boom(): never {
  throw new Error('boom');
}

afterEach(() => vi.restoreAllMocks());

describe('ErrorBoundary', () => {
  it('renders the default fallback on throw and recovers when the child stops failing', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    function MaybeBoom() {
      if (shouldThrow) throw new Error('boom');
      return <p>Recovered content</p>;
    }

    render(
      <ErrorBoundary>
        <MaybeBoom />
      </ErrorBoundary>,
    );

    const heading = screen.getByRole('heading', { name: "Couldn't load this page" });
    expect(heading).toBeInTheDocument();
    expect(screen.getByRole('alert')).toContainElement(heading);
    // The fallback is hard-coded: the thrown error's raw message must not leak.
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      'ErrorBoundary caught a render error',
      expect.objectContaining({ message: 'boom' }),
      expect.any(Object),
    );

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
  });

  it('renders a custom fallback instead of the default retry surface', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary fallback={<p>Custom fallback</p>}>
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Custom fallback')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('resets the error state when a reset key changes, but not when keys are equal', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    function MaybeBoom() {
      if (shouldThrow) throw new Error('boom');
      return <p>Recovered content</p>;
    }

    const { rerender } = render(
      <ErrorBoundary resetKeys={['content-a']}>
        <MaybeBoom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: "Couldn't load this page" })).toBeInTheDocument();

    shouldThrow = false;
    rerender(
      <ErrorBoundary resetKeys={['content-a']}>
        <MaybeBoom />
      </ErrorBoundary>,
    );
    // Same key contents (new array): the boundary keeps showing the fallback.
    expect(screen.getByRole('heading', { name: "Couldn't load this page" })).toBeInTheDocument();
    expect(screen.queryByText('Recovered content')).not.toBeInTheDocument();

    rerender(
      <ErrorBoundary resetKeys={['content-b']}>
        <MaybeBoom />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
  });
});

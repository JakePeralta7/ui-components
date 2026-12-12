import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useUiNavigate, useUiPathname, useUiRouter } from '../router';
import { ReactRouterUiProvider } from './react-router';

function Probe({ seen }: { seen: Array<(to: string) => void> }) {
  const { Link } = useUiRouter();
  const pathname = useUiPathname();
  const navigate = useUiNavigate();
  seen.push(navigate);
  return (
    <>
      <span data-testid="path">{pathname}</span>
      <Link to="/next">next</Link>
      <button type="button" onClick={() => navigate('/manual')}>
        manual
      </button>
    </>
  );
}

describe('ReactRouterUiProvider', () => {
  it('exposes the react-router link and a stable navigate closure through context', () => {
    const seen: Array<(to: string) => void> = [];
    render(
      <MemoryRouter initialEntries={['/start']}>
        <ReactRouterUiProvider>
          <Probe seen={seen} />
        </ReactRouterUiProvider>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('path')).toHaveTextContent('/start');

    fireEvent.click(screen.getByRole('link', { name: 'next' }));
    expect(screen.getByTestId('path')).toHaveTextContent('/next');

    fireEvent.click(screen.getByRole('button', { name: 'manual' }));
    expect(screen.getByTestId('path')).toHaveTextContent('/manual');

    // The adapter hands out one stable closure even as the router re-renders.
    expect(seen.length).toBeGreaterThan(2);
    expect(new Set(seen).size).toBe(1);
  });
});

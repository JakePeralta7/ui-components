import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReactRouterUiProvider } from './adapters/react-router';
import {
  PLAIN_ROUTER_WARNING,
  plainRouterAdapter,
  useUiNavigate,
  useUiPathname,
  useUiRouter,
} from './router';

afterEach(() => vi.restoreAllMocks());

describe('UI router', () => {
  it('warns once when the full-reload fallback is used', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    function Probe() {
      const router = useUiRouter();
      return <span>{router === plainRouterAdapter ? 'plain' : 'custom'}</span>;
    }
    render(<Probe />);
    expect(screen.getByText('plain')).toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(PLAIN_ROUTER_WARNING);
  });

  it('navigates through the react-router adapter and re-renders with the new pathname', () => {
    function Probe() {
      const pathname = useUiPathname();
      const navigate = useUiNavigate();
      return (
        <>
          <span data-testid="rr-path">{pathname}</span>
          <button type="button" onClick={() => navigate('/target')}>
            go
          </button>
        </>
      );
    }
    render(
      <MemoryRouter initialEntries={['/start']}>
        <ReactRouterUiProvider>
          <Probe />
        </ReactRouterUiProvider>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('rr-path')).toHaveTextContent('/start');
    fireEvent.click(screen.getByText('go'));
    expect(screen.getByTestId('rr-path')).toHaveTextContent('/target');
  });
});

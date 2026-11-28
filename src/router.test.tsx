import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ReactRouterUiProvider } from './adapters/react-router';
import {
  PLAIN_ROUTER_WARNING,
  UiRouterProvider,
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

  it('uses the provider pathname and lets explicit values override it', () => {
    function Probe() {
      return <span data-testid="path">{useUiPathname()}</span>;
    }
    const view = render(
      <UiRouterProvider pathname="/from-provider">
        <Probe />
      </UiRouterProvider>,
    );
    expect(screen.getByTestId('path')).toHaveTextContent('/from-provider');
    view.rerender(
      <UiRouterProvider adapter={plainRouterAdapter} pathname="/override">
        <Probe />
      </UiRouterProvider>,
    );
    expect(screen.getByTestId('path')).toHaveTextContent('/override');
  });

  it('keeps the react-router adapter navigate identity stable across navigation', () => {
    const navigators: Array<(to: string) => void> = [];
    function Probe() {
      const pathname = useUiPathname();
      const navigate = useUiNavigate();
      navigators.push(navigate);
      return (
        <>
          <span data-testid="rr-path">{pathname}</span>
          <button onClick={() => navigate('/target')}>go</button>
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
    fireEvent.click(screen.getByText('go'));
    expect(screen.getByTestId('rr-path')).toHaveTextContent('/target');
    expect(navigators.length).toBeGreaterThan(1);
    expect(navigators.every((navigate) => navigate === navigators[0])).toBe(true);
  });
});

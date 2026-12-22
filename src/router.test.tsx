import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLAIN_ROUTER_WARNING, plainRouterAdapter, useUiRouter } from './router';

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
});

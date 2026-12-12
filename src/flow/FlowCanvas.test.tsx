import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FlowCanvas } from './FlowCanvas';

// @xyflow/react observes its container with ResizeObserver, which jsdom lacks.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;

describe('FlowCanvas', () => {
  it('smoke renders an empty canvas with the palette and empty-state copy', () => {
    render(<FlowCanvas nodes={[]} edges={[]} layout={{}} />);

    expect(screen.getByRole('heading', { name: 'Components' })).toBeInTheDocument();
    expect(screen.getByText('Blank canvas')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Drag a source and a destination from Components, then connect their handles.',
      ),
    ).toBeInTheDocument();
  });
});

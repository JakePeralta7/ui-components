import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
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

  it('has no serious or critical axe violations with palette and routes rendered', async () => {
    render(
      <FlowCanvas
        nodes={[
          { id: 'src:1', kind: 'source', name: 'Postgres', typeLabel: 'Database' },
          { id: 'sink:archive', kind: 'sink', name: 'S3 archive', typeLabel: 'Object storage' },
        ]}
        edges={[{ id: '1::archive', source: 'src:1', target: 'sink:archive', status: 'active' }]}
        layout={{ 'src:1': { x: 40, y: 24 }, 'sink:archive': { x: 520, y: 24 } }}
        paletteItems={[
          { key: 'src:1', kind: 'source', name: 'Postgres' },
          { key: 'sink:archive', kind: 'sink', name: 'S3 archive' },
        ]}
      />,
    );
    await expectNoSeriousAxeViolations(document.body);
  });
});

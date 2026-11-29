import { describe, expect, it } from 'vitest';
import { autoLayout, edgeBend, edgeLayoutKey, sanitizeLayout, srcKey, sinkKey, routeKey } from './model';

describe('flow model', () => {
  it('builds deterministic auto layout', () => {
    expect(autoLayout([1, 2], ['a'])).toEqual({
      [srcKey(1)]: { x: 40, y: 24 },
      [srcKey(2)]: { x: 40, y: 156 },
      [sinkKey('a')]: { x: 520, y: 24 },
    });
  });

  it('sanitizes viewport and edge bends', () => {
    const layout = sanitizeLayout({
      'view:viewport': { x: 10.2, y: 20.8, zoom: 9 },
      [edgeLayoutKey(routeKey({ source_id: 1, sink_name: 'db' }))]: { x: 0, y: 999, bend: 999 },
      bad: { x: 1, y: 1 },
    }, [{ id: 1 }], [{ name: 'db' }], [{ source_id: 1, sink_name: 'db' }]);
    expect(layout['view:viewport']).toEqual({ x: 10, y: 21, zoom: 1.8 });
    expect(layout[edgeLayoutKey('1::db')].bend).toBe(180);
    expect(layout.bad).toBeUndefined();
  });

  it('reads edge bend fallback', () => {
    expect(edgeBend({ [edgeLayoutKey('1::db')]: { x: 0, y: 12 } }, '1::db')).toBe(12);
  });
});

import { describe, expect, it } from 'vitest';
import {
  autoLayout,
  edgeBend,
  edgeLayoutKey,
  routeKey,
  sanitizeLayout,
  sinkKey,
  srcKey,
} from './model';

describe('flow model', () => {
  it('builds deterministic auto layout', () => {
    expect(autoLayout([1, 2], ['a'])).toEqual({
      [srcKey(1)]: { x: 40, y: 24 },
      [srcKey(2)]: { x: 40, y: 156 },
      [sinkKey('a')]: { x: 520, y: 24 },
    });
  });

  it('sanitizes viewport and edge bends', () => {
    const layout = sanitizeLayout(
      {
        'view:viewport': { x: 10.2, y: 20.8, zoom: 9 },
        [edgeLayoutKey(routeKey({ source_id: 1, sink_name: 'db' }))]: { x: 0, y: 999, bend: 999 },
        bad: { x: 1, y: 1 },
      },
      [{ id: 1 }],
      [{ name: 'db' }],
      [{ source_id: 1, sink_name: 'db' }],
    );
    expect(layout['view:viewport']).toEqual({ x: 10, y: 21, zoom: 1.8 });
    expect(layout[edgeLayoutKey('1::db')]?.bend).toBe(180);
    expect(layout.bad).toBeUndefined();
  });

  it('drops stale node and edge keys and non-finite coordinates', () => {
    const layout = sanitizeLayout(
      {
        [srcKey(1)]: { x: 10.6, y: 20.4 },
        [srcKey(2)]: { x: Infinity, y: 10 },
        [srcKey(99)]: { x: 1, y: 1 },
        [sinkKey('db')]: { x: 520, y: 24 },
        [sinkKey('cache')]: { x: NaN, y: 5 },
        [sinkKey('gone')]: { x: 1, y: 1 },
        [edgeLayoutKey('1::db')]: { x: 0, y: 12, bend: 34 },
        [edgeLayoutKey('1::cache')]: { x: 0, y: NaN, bend: Infinity },
        [edgeLayoutKey('1::gone')]: { x: 0, y: 5, bend: 5 },
      },
      [{ id: 1 }, { id: 2 }],
      [{ name: 'db' }, { name: 'cache' }],
      [
        { source_id: 1, sink_name: 'db' },
        { source_id: 1, sink_name: 'cache' },
      ],
    );
    expect(layout[srcKey(1)]).toEqual({ x: 11, y: 20 });
    expect(layout[srcKey(2)]).toBeUndefined();
    expect(layout[srcKey(99)]).toBeUndefined();
    expect(layout[sinkKey('db')]).toEqual({ x: 520, y: 24 });
    expect(layout[sinkKey('cache')]).toBeUndefined();
    expect(layout[sinkKey('gone')]).toBeUndefined();
    expect(layout[edgeLayoutKey('1::db')]).toEqual({ x: 0, y: 34, bend: 34 });
    expect(layout[edgeLayoutKey('1::cache')]).toBeUndefined();
    expect(layout[edgeLayoutKey('1::gone')]).toBeUndefined();
  });

  it('reads edge bend fallback', () => {
    expect(edgeBend({ [edgeLayoutKey('1::db')]: { x: 0, y: 12 } }, '1::db')).toBe(12);
  });
});

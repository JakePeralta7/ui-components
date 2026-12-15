import { describe, expect, it } from 'vitest';
import { blockingViolations, partitionWaived, selectStories } from './check-storybook-a11y.mjs';

const index = {
  entries: {
    a: { id: 'ui-button--primary', type: 'story', title: 'UI/Button', name: 'Primary' },
    b: { id: 'ui-button--docs', type: 'docs', title: 'UI/Button', name: 'Docs' },
    c: { id: 'ui-badge--success', type: 'story', title: 'UI/Badge', name: 'Success' },
  },
};

describe('selectStories', () => {
  it('keeps only story entries', () => {
    expect(selectStories(index).map((s) => s.id)).toEqual([
      'ui-button--primary',
      'ui-badge--success',
    ]);
  });

  it('filters by id substring', () => {
    expect(selectStories(index, 'badge').map((s) => s.id)).toEqual(['ui-badge--success']);
    expect(selectStories(index, 'nope')).toEqual([]);
  });

  it('tolerates a missing entries map', () => {
    expect(selectStories({})).toEqual([]);
    expect(selectStories(undefined)).toEqual([]);
  });
});

describe('blockingViolations', () => {
  it('keeps serious/critical and drops moderate/minor', () => {
    const out = blockingViolations([
      { id: 'color-contrast', impact: 'serious', help: 'contrast', nodes: [{ target: ['.a'] }] },
      { id: 'x', impact: 'critical', help: 'x', nodes: [{ target: ['#y', '.z'] }] },
      { id: 'moderate-one', impact: 'moderate', help: 'm', nodes: [] },
      { id: 'minor-one', impact: 'minor', help: 'm', nodes: [] },
      { id: 'no-impact', impact: null, help: 'n', nodes: [] },
    ]);
    expect(out).toEqual([
      { id: 'color-contrast', impact: 'serious', help: 'contrast', nodes: ['.a'] },
      { id: 'x', impact: 'critical', help: 'x', nodes: ['#y .z'] },
    ]);
  });

  it('tolerates missing nodes and nullish input', () => {
    expect(blockingViolations(null)).toEqual([]);
    expect(blockingViolations([{ id: 'a', impact: 'serious', help: 'h' }])[0].nodes).toEqual([]);
  });
});
describe('partitionWaived', () => {
  it('waives only exact story+rule matches and annotates the reason', () => {
    const waivers = [{ storyId: 's1', rule: 'color-contrast', reason: 'known' }];
    const out = partitionWaived('s1', [{ id: 'color-contrast' }, { id: 'button-name' }], waivers);
    expect(out.waived).toHaveLength(1);
    expect(out.waived[0].reason).toBe('known');
    expect(out.blocking.map((v) => v.id)).toEqual(['button-name']);
    expect(
      partitionWaived('other-story', [{ id: 'color-contrast' }], waivers).blocking,
    ).toHaveLength(1);
  });
});

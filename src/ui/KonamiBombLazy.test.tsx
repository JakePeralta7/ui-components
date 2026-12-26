import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KonamiBomb } from './KonamiBomb';

const loaderState = vi.hoisted(() => ({
  attempts: 0,
  fail: false,
}));

vi.mock('./KonamiBombOverlay', async (importOriginal) => {
  loaderState.attempts += 1;
  if (loaderState.fail) {
    throw new Error('simulated overlay chunk load failure');
  }
  return importOriginal();
});

const KONAMI_KEYS = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const;

const originalMatchMedia = window.matchMedia;

function enterSequence() {
  for (const key of KONAMI_KEYS) fireEvent.keyDown(document, { key });
}

async function settleLazy() {
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  await act(async () => {
    await Promise.resolve();
  });
}

afterEach(() => {
  loaderState.fail = false;
  if (typeof originalMatchMedia === 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  } else {
    Reflect.deleteProperty(window, 'matchMedia');
  }
});

describe('KonamiBomb lazy overlay loader', () => {
  it('does not prefetch the overlay chunk under prefers-reduced-motion', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(() => true),
      })),
    });
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    await settleLazy();

    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(loaderState.attempts).toBe(0);
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
  });

  it('retries a failed dynamic import on a later trigger and mounts the overlay', async () => {
    loaderState.fail = true;
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    await settleLazy();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(loaderState.attempts).toBeGreaterThan(0);
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();

    loaderState.fail = false;
    enterSequence();
    await settleLazy();
    expect(onTrigger).toHaveBeenCalledTimes(2);
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
  });
});

import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppLayout } from './AppLayout';

const loaderState = vi.hoisted(() => ({ attempts: 0 }));

vi.mock('../ui/KonamiBomb', async (importOriginal) => {
  loaderState.attempts += 1;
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

async function settleImports() {
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  await act(async () => {
    await Promise.resolve();
  });
}

function enterSequence() {
  for (const key of KONAMI_KEYS) fireEvent.keyDown(document, { key });
}

describe('AppLayout lazy Konami listener loading', () => {
  it('does not load the Konami listener chunk when konamiBomb={false}', async () => {
    loaderState.attempts = 0;
    const view = render(
      <AppLayout items={[]} currentPath="/home" onNavigate={vi.fn()} konamiBomb={false}>
        <p>page body</p>
      </AppLayout>,
    );
    await settleImports();

    expect(loaderState.attempts).toBe(0);
    enterSequence();
    await settleImports();
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(loaderState.attempts).toBe(0);
  });

  it('loads the listener chunk once and attaches the Konami listener when enabled', async () => {
    loaderState.attempts = 0;
    const view = render(
      <AppLayout items={[]} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    await settleImports();

    expect(loaderState.attempts).toBe(1);
    enterSequence();
    await settleImports();
    expect(view.container.querySelectorAll('.ui-konami-overlay')).toHaveLength(1);
  });
});

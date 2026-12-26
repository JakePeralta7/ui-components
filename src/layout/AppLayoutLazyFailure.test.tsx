import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppLayout } from './AppLayout';

const loaderState = vi.hoisted(() => ({ attempts: 0, fail: false }));

vi.mock('../ui/KonamiBomb', async (importOriginal) => {
  loaderState.attempts += 1;
  if (loaderState.fail) throw new Error('simulated listener chunk failure');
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

describe('AppLayout lazy Konami listener failure', () => {
  it('degrades quietly on import failure and retries on a later render', async () => {
    loaderState.attempts = 0;
    loaderState.fail = true;
    const view = render(
      <AppLayout items={[]} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    await settleImports();

    expect(screen.getByText('page body')).toBeInTheDocument();
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(loaderState.attempts).toBeGreaterThan(0);
    const failedAttempts = loaderState.attempts;

    enterSequence();
    await settleImports();
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();

    loaderState.fail = false;
    view.rerender(
      <AppLayout items={[]} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    await settleImports();
    expect(loaderState.attempts).toBeGreaterThan(failedAttempts);

    enterSequence();
    await settleImports();
    expect(view.container.querySelectorAll('.ui-konami-overlay')).toHaveLength(1);
  });
});

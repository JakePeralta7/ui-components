import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { KONAMI_BOMB_DURATION_MS, KONAMI_SEQUENCE, KonamiBomb } from './KonamiBomb';
import {
  buildShakeFrames,
  KONAMI_CLEANUP_AT_MS,
  KONAMI_IMPACT_DELAY_MS,
  SCREEN_SHAKE_DURATION_MS,
} from './KonamiBombOverlay';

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
let reducedMotionMatches = false;
let motionListeners = new Set<(event: MediaQueryListEvent) => void>();

function mockReducedMotion(matches: boolean) {
  reducedMotionMatches = matches;
  motionListeners = new Set();
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => {
      const reduced = query.includes('prefers-reduced-motion');
      return {
        get matches() {
          return reduced ? reducedMotionMatches : false;
        },
        media: query,
        onchange: null,
        addEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
          if (reduced && type === 'change') motionListeners.add(listener);
        }),
        removeEventListener: vi.fn(
          (type: string, listener: (event: MediaQueryListEvent) => void) => {
            if (reduced && type === 'change') motionListeners.delete(listener);
          },
        ),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(() => true),
      };
    }),
  });
}

function flipReducedMotion(matches: boolean) {
  reducedMotionMatches = matches;
  for (const listener of [...motionListeners]) {
    listener({ matches } as MediaQueryListEvent);
  }
}

function installRootAnimate() {
  const animations: Array<{ cancel: ReturnType<typeof vi.fn> }> = [];
  const animateMock = vi.fn((_frames: Keyframe[], _options: KeyframeAnimationOptions) => {
    const animation = { cancel: vi.fn() };
    animations.push(animation);
    return animation as unknown as Animation;
  });
  Object.defineProperty(document.documentElement, 'animate', {
    configurable: true,
    writable: true,
    value: animateMock,
  });
  return { animateMock, animations };
}

function enterSequence(
  target: Document | Element = document,
  modifiers: KeyboardEventInit = {},
  keys: readonly string[] = KONAMI_KEYS,
) {
  for (const key of keys) fireEvent.keyDown(target, { key, ...modifiers });
}

async function settleOverlay() {
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  await act(async () => {
    await Promise.resolve();
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document.documentElement, 'animate');
  document.documentElement.style.transform = '';
  reducedMotionMatches = false;
  motionListeners = new Set();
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

describe('KonamiBomb', () => {
  it('exports the canonical sequence and duration and renders nothing before completion', () => {
    expect(KONAMI_SEQUENCE).toEqual([
      'up',
      'up',
      'down',
      'down',
      'left',
      'right',
      'left',
      'right',
      'b',
      'a',
    ]);
    expect(KONAMI_BOMB_DURATION_MS).toBe(4800);
    expect(KONAMI_IMPACT_DELAY_MS).toBe(1450);
    expect(KONAMI_CLEANUP_AT_MS).toBe(4650);
    expect(SCREEN_SHAKE_DURATION_MS).toBe(900);

    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);
    expect(container).toBeEmptyDOMElement();

    enterSequence(document, {}, KONAMI_KEYS.slice(0, 9));
    expect(onTrigger).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('triggers on the normalized Konami sequence with case-insensitive B/A', async () => {
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);
    enterSequence(document, {}, [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'B',
      'A',
    ]);
    await settleOverlay();

    expect(onTrigger).toHaveBeenCalledTimes(1);
    const overlay = container.querySelector('.ui-konami-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay?.querySelector('.ui-konami-bomb-fall .ui-konami-bomb svg')).not.toBeNull();
    expect(overlay?.querySelector('.ui-konami-flash')).not.toBeNull();
    expect(overlay?.querySelector('.ui-konami-shockwave--1')).not.toBeNull();
    expect(overlay?.querySelector('.ui-konami-shockwave--2')).not.toBeNull();
    expect(overlay?.querySelector('.ui-konami-fireball')).not.toBeNull();
    expect(overlay?.querySelectorAll('.ui-konami-debris-gravity').length).toBeGreaterThan(0);
    expect(overlay?.querySelectorAll('.ui-konami-debris-flight').length).toBeGreaterThan(0);
    expect(overlay?.querySelectorAll('.ui-konami-debris').length).toBeGreaterThan(0);
    expect(overlay?.querySelectorAll('.ui-konami-ember').length).toBeGreaterThan(0);
    expect(overlay?.querySelectorAll('.ui-konami-smoke').length).toBeGreaterThan(0);
  });

  it('resets progress on a mismatched key and lets the first key restart the sequence', async () => {
    const onTrigger = vi.fn();
    render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence(document, {}, ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown']);
    fireEvent.keyDown(document, { key: 'x' });
    expect(onTrigger).not.toHaveBeenCalled();

    // After a mismatch, the first key (Up) starts a fresh sequence.
    enterSequence(document, {}, [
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
    ]);
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('ignores the sequence from inputs, textareas, selects and contenteditable hosts', async () => {
    const onTrigger = vi.fn();
    const { container } = render(
      <>
        <KonamiBomb onTrigger={onTrigger} />
        <input aria-label="Name" />
        <textarea aria-label="Notes" />
        <select aria-label="Kind">
          <option value="one">One</option>
        </select>
        <div contentEditable suppressContentEditableWarning>
          Rich text
        </div>
      </>,
    );

    const targets = [
      screen.getByLabelText('Name'),
      screen.getByLabelText('Notes'),
      screen.getByLabelText('Kind'),
      container.querySelector('[contenteditable="true"]'),
    ];
    for (const target of targets) {
      expect(target).not.toBeNull();
      if (target) enterSequence(target);
    }
    expect(onTrigger).not.toHaveBeenCalled();
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();

    enterSequence(document);
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('ignores modified chords, auto-repeat and composition events', async () => {
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    for (const modifiers of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      enterSequence(document, modifiers);
    }
    enterSequence(document, { isComposing: true });
    fireEvent.keyDown(document, { key: 'ArrowUp', repeat: true });
    fireEvent.keyDown(document, { key: 'ArrowUp', repeat: true });
    expect(onTrigger).not.toHaveBeenCalled();
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();

    // A modified arrow also resets a partially matched sequence.
    enterSequence(document, {}, ['ArrowUp', 'ArrowUp']);
    fireEvent.keyDown(document, { key: 'ArrowDown', ctrlKey: true });
    enterSequence(document, {}, KONAMI_KEYS.slice(3));
    expect(onTrigger).not.toHaveBeenCalled();

    enterSequence(document);
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('keeps repeated arrows scrolling until the intentional ↑↑↓↓ prefix is matched', () => {
    render(<KonamiBomb />);

    // Repeated Up presses (including mismatch restarts) stay normal scroll keys.
    expect(fireEvent.keyDown(document, { key: 'ArrowUp' })).toBe(true);
    expect(fireEvent.keyDown(document, { key: 'ArrowUp' })).toBe(true);
    expect(fireEvent.keyDown(document, { key: 'ArrowUp' })).toBe(true);
    expect(fireEvent.keyDown(document, { key: 'ArrowUp' })).toBe(true);
    expect(fireEvent.keyDown(document, { key: 'ArrowDown' })).toBe(true);
    expect(fireEvent.keyDown(document, { key: 'ArrowDown' })).toBe(true);

    // After ↑↑↓↓ the sequence is intentional, so matched arrows suppress scrolling.
    expect(fireEvent.keyDown(document, { key: 'ArrowLeft' })).toBe(false);
    // A mismatched arrow outside a match is never hijacked.
    expect(fireEvent.keyDown(document, { key: 'ArrowUp' })).toBe(true);
  });

  it('walks ancestors for nearest contenteditable and honors nested contenteditable=false', async () => {
    const onTrigger = vi.fn();
    const { container } = render(
      <>
        <KonamiBomb onTrigger={onTrigger} />
        <div contentEditable suppressContentEditableWarning>
          <span data-testid="editable-child">Editable child</span>
          <div contentEditable={false}>
            <span data-testid="locked-child">Locked child</span>
          </div>
        </div>
      </>,
    );

    enterSequence(screen.getByTestId('editable-child'));
    expect(onTrigger).not.toHaveBeenCalled();
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();

    // The nested contenteditable="false" island is non-editable, so the code
    // can complete there even though the outer editor is editable.
    enterSequence(screen.getByTestId('locked-child'));
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
  });

  it('still triggers from non-editable controls such as buttons and links', async () => {
    const onTrigger = vi.fn();
    const { container } = render(
      <>
        <KonamiBomb onTrigger={onTrigger} />
        <button type="button">Action</button>
        <a href="#docs">Docs</a>
      </>,
    );

    enterSequence(screen.getByRole('button', { name: 'Action' }));
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);

    enterSequence(screen.getByRole('link', { name: 'Docs' }));
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(2);
    expect(container.querySelectorAll('.ui-konami-overlay')).toHaveLength(1);
  });

  it('treats shadow-DOM and isContentEditable targets as editable where practical', async () => {
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const shadowInput = document.createElement('input');
    shadow.appendChild(shadowInput);
    const propertyEditable = document.createElement('div');
    Object.defineProperty(propertyEditable, 'isContentEditable', {
      configurable: true,
      value: true,
    });
    const reachedDocument = vi.fn();
    document.addEventListener('keydown', reachedDocument);
    document.body.append(host, propertyEditable);
    try {
      for (const key of KONAMI_KEYS) {
        shadowInput.dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }),
        );
      }
      // The composed event reached the document listener but was ignored.
      expect(reachedDocument).toHaveBeenCalledTimes(KONAMI_KEYS.length);
      expect(onTrigger).not.toHaveBeenCalled();

      enterSequence(propertyEditable);
      expect(onTrigger).not.toHaveBeenCalled();
      expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    } finally {
      document.removeEventListener('keydown', reachedDocument);
      host.remove();
      propertyEditable.remove();
    }

    enterSequence(document);
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('resets partial progress when a key event was already prevented', async () => {
    const onTrigger = vi.fn();
    render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence(document, {}, ['ArrowUp', 'ArrowUp', 'ArrowDown']);
    const prevented = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    document.dispatchEvent(prevented);

    // If progress had survived, these remaining keys would complete the code.
    enterSequence(document, {}, [
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'b',
      'a',
    ]);
    expect(onTrigger).not.toHaveBeenCalled();

    enterSequence();
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('resets partial progress on pointerdown and focusin interactions', async () => {
    const onTrigger = vi.fn();
    render(<KonamiBomb onTrigger={onTrigger} />);
    const prefix = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown'] as const;
    const suffix = ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'] as const;

    enterSequence(document, {}, prefix);
    fireEvent.pointerDown(document.body);
    enterSequence(document, {}, suffix);
    expect(onTrigger).not.toHaveBeenCalled();

    enterSequence(document, {}, prefix);
    fireEvent.focusIn(document.body);
    enterSequence(document, {}, suffix);
    expect(onTrigger).not.toHaveBeenCalled();

    enterSequence();
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('discards partial progress after 3s of inactivity and cleans up its timer', async () => {
    vi.useFakeTimers();
    const onTrigger = vi.fn();
    const view = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence(document, {}, ['ArrowUp', 'ArrowUp']);
    expect(vi.getTimerCount()).toBe(1);

    // A matched key inside the window refreshes the idle timer.
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(vi.getTimerCount()).toBe(1);

    // Inactivity resets progress, so the remaining keys no longer complete.
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(vi.getTimerCount()).toBe(0);
    enterSequence(document, {}, ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']);
    expect(onTrigger).not.toHaveBeenCalled();

    // Completing clears the idle timer; overlay owns the 4650ms cleanup timer
    // and KonamiBomb owns the 4800ms unmount timer.
    enterSequence();
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(2);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears the inactivity timer on unmount while progress is partial', () => {
    vi.useFakeTimers();
    const { unmount } = render(<KonamiBomb />);
    enterSequence(document, {}, ['ArrowUp', 'ArrowUp']);
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('mounts the lazy overlay through its timeline and unmounts it cleanly', async () => {
    vi.useFakeTimers();
    const { animateMock, animations } = installRootAnimate();
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    await settleOverlay();
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();

    // WAAPI screen shake is scheduled on <html> for the 1450ms impact and runs
    // for 900ms; it is created once per run with fill:none so no transform
    // styles remain once it finishes or cancels.
    expect(animateMock).toHaveBeenCalledTimes(1);
    const frames = animateMock.mock.calls[0]?.[0];
    const options = animateMock.mock.calls[0]?.[1];
    expect(frames).toHaveLength(55);
    expect(options).toEqual({
      duration: 900,
      delay: 1450,
      easing: 'linear',
      fill: 'none',
    });
    expect(animations[0]?.cancel).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1449);
    });
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(animations[0]?.cancel).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(animations[0]?.cancel).not.toHaveBeenCalled();

    // Active resources are released at 4650ms while the DOM stays mounted.
    act(() => {
      vi.advanceTimersByTime(KONAMI_CLEANUP_AT_MS - KONAMI_IMPACT_DELAY_MS - 1);
    });
    expect(animations[0]?.cancel).not.toHaveBeenCalled();
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(animations[0]?.cancel).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS - KONAMI_CLEANUP_AT_MS - 1);
    });
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(document.documentElement.style.transform).toBe('');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('retriggers after completion and restarts cleanly when triggered mid-animation', async () => {
    vi.useFakeTimers();
    const { animations } = installRootAnimate();
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    await settleOverlay();
    const firstOverlay = container.querySelector('.ui-konami-overlay');
    expect(firstOverlay).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(onTrigger).toHaveBeenCalledTimes(1);

    enterSequence();
    await settleOverlay();
    const secondOverlay = container.querySelector('.ui-konami-overlay');
    expect(secondOverlay).not.toBeNull();
    expect(secondOverlay).not.toBe(firstOverlay);
    expect(onTrigger).toHaveBeenCalledTimes(2);
    expect(animations).toHaveLength(2);

    // Triggering mid-flight replaces the overlay, cancels its WAAPI shake and
    // resets the lifetime timer.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    enterSequence();
    await settleOverlay();
    const restartedOverlay = container.querySelector('.ui-konami-overlay');
    expect(restartedOverlay).not.toBe(secondOverlay);
    expect(onTrigger).toHaveBeenCalledTimes(3);
    expect(animations[1]?.cancel).toHaveBeenCalledTimes(1);
    expect(animations).toHaveLength(3);

    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS - 1);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBe(restartedOverlay);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('skips the visual sequence and WAAPI shake under prefers-reduced-motion', async () => {
    vi.useFakeTimers();
    mockReducedMotion(true);
    const { animateMock } = installRootAnimate();
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(animateMock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(animateMock).not.toHaveBeenCalled();
    expect(document.documentElement.style.transform).toBe('');
  });

  it('cancels the shake and dismisses the overlay when reduced motion turns on mid-run', async () => {
    vi.useFakeTimers();
    mockReducedMotion(false);
    const { animateMock, animations } = installRootAnimate();
    const { container } = render(<KonamiBomb />);

    enterSequence();
    await settleOverlay();
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(animateMock).toHaveBeenCalledTimes(1);

    act(() => {
      flipReducedMotion(true);
    });

    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(animations[0]?.cancel).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    expect(document.documentElement.style.transform).toBe('');
  });

  it('skips WAAPI shake when <html> already has a transform', async () => {
    const { animateMock } = installRootAnimate();
    document.documentElement.style.transform = 'translateX(2px)';
    const { container } = render(<KonamiBomb />);

    enterSequence();
    await settleOverlay();

    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(animateMock).not.toHaveBeenCalled();
  });

  it('cleans up its listener, timers and WAAPI shake on unmount', async () => {
    vi.useFakeTimers();
    const { animateMock, animations } = installRootAnimate();
    const onTrigger = vi.fn();
    const { container, unmount } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    await settleOverlay();
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(animateMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(2);

    unmount();
    expect(animations[0]?.cancel).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    expect(document.documentElement.style.transform).toBe('');

    enterSequence();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('supports disabling the listener and clears an in-flight overlay when disabled', async () => {
    const { animateMock, animations } = installRootAnimate();
    const onTrigger = vi.fn();
    const view = render(<KonamiBomb enabled={false} onTrigger={onTrigger} />);
    enterSequence();
    await settleOverlay();
    expect(onTrigger).not.toHaveBeenCalled();
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(animateMock).not.toHaveBeenCalled();

    view.rerender(<KonamiBomb enabled onTrigger={onTrigger} />);
    enterSequence();
    await settleOverlay();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(view.container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(animateMock).toHaveBeenCalledTimes(1);

    view.rerender(<KonamiBomb enabled={false} onTrigger={onTrigger} />);
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(animations[0]?.cancel).toHaveBeenCalledTimes(1);
  });

  it('renders a decorative overlay with no serious axe violations', async () => {
    const { container } = render(<KonamiBomb />);
    enterSequence();
    await settleOverlay();

    const overlay = container.querySelector('.ui-konami-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    await expectNoSeriousAxeViolations(document.body);
  });

  it('generates deterministic multi-frequency screen-shake frames with clamped amplitudes', () => {
    const desktop = buildShakeFrames(1600);
    expect(desktop).toHaveLength(55);
    expect(desktop).toEqual(buildShakeFrames(1600));

    const first = desktop[0];
    const last = desktop[desktop.length - 1];
    expect(first?.offset).toBe(0);
    expect(last?.offset).toBe(1);
    expect(last?.transform).toBe('translate3d(0px, 0px, 0) rotate(0deg)');
    expect(first?.transform).not.toBe(last?.transform);

    const parse = (frame: Keyframe | undefined) => {
      const match = /^translate3d\((-?[\d.]+)px, (-?[\d.]+)px, 0\) rotate\((-?[\d.]+)deg\)$/.exec(
        String(frame?.transform),
      );
      expect(match).not.toBeNull();
      return {
        x: Number(match?.[1]),
        y: Number(match?.[2]),
        rotation: Number(match?.[3]),
      };
    };

    const firstValues = parse(first);
    expect(Math.abs(firstValues.x)).toBeGreaterThan(0);
    expect(Math.abs(firstValues.y)).toBeGreaterThan(0);
    expect(Math.abs(firstValues.rotation)).toBeGreaterThan(0);

    let maxX = 0;
    let maxY = 0;
    let maxRotation = 0;
    for (const frame of desktop) {
      expect(String(frame.transform)).not.toMatch(/scale|zoom/i);
      const { x, y, rotation } = parse(frame);
      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isFinite(y)).toBe(true);
      expect(Number.isFinite(rotation)).toBe(true);
      maxX = Math.max(maxX, Math.abs(x));
      maxY = Math.max(maxY, Math.abs(y));
      maxRotation = Math.max(maxRotation, Math.abs(rotation));
    }
    expect(maxX).toBeLessThanOrEqual(9);
    expect(maxY).toBeLessThanOrEqual(9 * 1.2);
    expect(maxRotation).toBeLessThanOrEqual(0.28);
    expect(maxX).toBeGreaterThan(3.5);

    // Mobile viewport clamps translation lower and softens rotation.
    const mobile = buildShakeFrames(375);
    expect(mobile).toHaveLength(55);
    let mobileMaxX = 0;
    let mobileMaxY = 0;
    let mobileMaxRotation = 0;
    for (const frame of mobile) {
      const { x, y, rotation } = parse(frame);
      mobileMaxX = Math.max(mobileMaxX, Math.abs(x));
      mobileMaxY = Math.max(mobileMaxY, Math.abs(y));
      mobileMaxRotation = Math.max(mobileMaxRotation, Math.abs(rotation));
    }
    expect(mobileMaxX).toBeLessThanOrEqual(3.5);
    expect(mobileMaxY).toBeLessThanOrEqual(3.5 * 1.2);
    expect(mobileMaxRotation).toBeLessThanOrEqual(0.12);
    expect(mobileMaxX).toBeLessThan(maxX);
    expect(String(mobile[mobile.length - 1]?.transform)).toBe(
      'translate3d(0px, 0px, 0) rotate(0deg)',
    );

    // Invalid widths fall back to a finite desktop-scale shake.
    const fallback = buildShakeFrames(Number.NaN);
    expect(fallback).toHaveLength(55);
    expect(String(fallback.at(-1)?.transform)).toBe('translate3d(0px, 0px, 0) rotate(0deg)');
    expect(Number.isFinite(parse(fallback[0]).x)).toBe(true);
  });

  it('code-splits the listener and overlay into lazy chunks', () => {
    const layoutSource = readFileSync('src/layout/AppLayout.tsx', 'utf8');
    expect(layoutSource).not.toMatch(/from\s+['"]\.\.\/ui\/KonamiBomb['"]/);
    expect(layoutSource).not.toContain('KonamiBomb.css');
    expect(layoutSource).not.toContain('<svg');
    expect(layoutSource).toContain("import('../ui/KonamiBomb')");
    expect(layoutSource).toContain('lazy(');
    expect(layoutSource).toContain('Suspense');

    const triggerSource = readFileSync('src/ui/KonamiBomb.tsx', 'utf8');
    expect(triggerSource).not.toContain("import './KonamiBomb.css'");
    expect(triggerSource).not.toContain('ui-konami-overlay');
    expect(triggerSource).not.toContain('<svg');
    expect(triggerSource).toContain("import('./KonamiBombOverlay')");
    expect(triggerSource).toMatch(/\blazy</);
    expect(triggerSource).toContain('Suspense');
    expect(triggerSource).toContain('prefetchOverlay');

    const overlaySource = readFileSync('src/ui/KonamiBombOverlay.tsx', 'utf8');
    expect(overlaySource).toContain("import './KonamiBomb.css'");
    expect(overlaySource).toContain('ui-konami-overlay');
    // ui-token-allow: element-animate
    expect(overlaySource).toContain('root.animate(');

    const manifest = readFileSync('src/component-manifest.json', 'utf8');
    expect(manifest).not.toContain('KonamiBombOverlay');
  });

  it('keeps its timeline self-contained and disables motion under reduced motion in CSS', () => {
    const css = readFileSync('src/ui/KonamiBomb.css', 'utf8');
    for (const keyframe of [
      'ui-konami-bomb-fall',
      'ui-konami-bomb-sway',
      'ui-konami-fuse-glow',
      'ui-konami-spark',
      'ui-konami-screen-flash',
      'ui-konami-flash',
      'ui-konami-shockwave',
      'ui-konami-fireball',
      'ui-konami-core',
      'ui-konami-smoke',
      'ui-konami-debris-gravity-near',
      'ui-konami-debris-gravity-far',
      'ui-konami-debris-flight-near',
      'ui-konami-debris-flight-far',
      'ui-konami-debris-spin',
      'ui-konami-ember',
    ]) {
      expect(css).toContain(`@keyframes ${keyframe}`);
    }
    expect(css).not.toContain('ui-konami-screen-shake');
    expect(css).not.toContain('infinite');
    expect(css).not.toContain('will-change');
    expect(css).toMatch(
      /\.ui-konami-overlay\s*\{[^}]*position:\s*fixed[^}]*z-index:\s*var\(--z-tooltip\)[^}]*pointer-events:\s*none/,
    );

    // Outer Y fall is a clean easeInQuad segment after the 0-300ms peek; inner
    // layer owns sway/rotation/scale and the 1450-1510ms contact squash.
    expect(css).toMatch(
      /@keyframes ui-konami-bomb-fall\s*\{[\s\S]*?20\.69%[^}]*cubic-bezier\(0\.11, 0, 0\.5, 0\)/,
    );
    expect(css).toMatch(/animation:\s*ui-konami-bomb-fall\s+1450ms/);
    expect(css).toMatch(/animation:\s*ui-konami-bomb-sway\s+1510ms/);
    expect(css).toMatch(
      /@keyframes ui-konami-bomb-sway\s*\{[\s\S]*?96\.03%[^}]*scale\(1\.16, 0\.78\)/,
    );

    // Finite fuse loops cover 50-1450ms and stop at impact.
    const glowRule = css.match(/\.ui-konami-bomb-fuse-glow\s*\{[^}]*\}/)?.[0] ?? '';
    expect(glowRule).toMatch(
      /animation:\s*ui-konami-fuse-glow\s+200ms\s+ease-in-out\s+50ms\s+7\s+alternate\s+both;/,
    );
    expect(glowRule).not.toContain('infinite');
    const sparkRule = css.match(/\.ui-konami-fuse-spark\s*\{[^}]*\}/)?.[0] ?? '';
    expect(sparkRule).toMatch(
      /animation:\s*ui-konami-spark\s+140ms\s+ease-in-out\s+50ms\s+10\s+alternate\s+both;/,
    );
    expect(sparkRule).not.toContain('infinite');

    // Impact effects: moderate 450ms screen flash at 1450ms, 950ms fireball,
    // 750ms core, and fixed-border shockwaves animated only by transform/opacity.
    expect(css).toMatch(/animation:\s*ui-konami-screen-flash\s+450ms\s+ease-out\s+1450ms\s+both/);
    expect(css).toMatch(
      /animation:\s*ui-konami-shockwave\s+850ms\s+cubic-bezier\(0\.33, 1, 0\.68, 1\)\s+1450ms\s+both/,
    );
    expect(css).toMatch(
      /animation:\s*ui-konami-shockwave\s+950ms\s+cubic-bezier\(0\.33, 1, 0\.68, 1\)\s+1570ms\s+both/,
    );
    expect(css).toMatch(
      /animation:\s*ui-konami-fireball\s+950ms\s+cubic-bezier\(0\.16, 1, 0\.3, 1\)\s+1450ms\s+both/,
    );
    expect(css).toMatch(/animation:\s*ui-konami-core\s+750ms\s+ease-out\s+1450ms\s+both/);
    const shockwaveRule = css.match(/\.ui-konami-shockwave\s*\{[^}]*\}/)?.[0] ?? '';
    expect(shockwaveRule).toMatch(/border:\s*0\.55vmin solid/);
    const shockwaveKeyframes =
      css.match(/@keyframes ui-konami-shockwave\s*\{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(shockwaveKeyframes).not.toContain('border-width');
    expect(css).not.toMatch(/@keyframes[\s\S]*?border-width/);

    // Debris launch (1450/1490ms near, 1760ms far), embers (1500/1580ms) and
    // smoke (1550/1620/1700ms, ending by 4650ms) keep the long tail.
    expect(css).toMatch(/ui-konami-debris-gravity-near\s+1500ms[^;]*1490ms/);
    expect(css).toMatch(/animation-delay:\s*1450ms/);
    expect(css).toMatch(
      /ui-konami-debris-gravity-far\s+1500ms|animation-name:\s*ui-konami-debris-gravity-far/,
    );
    expect(css).toMatch(/animation-delay:\s*1760ms/);
    expect(css).toMatch(/ui-konami-ember\s+2400ms[^;]*1580ms/);
    expect(css).toMatch(
      /ui-konami-ember--delay-a\s*\{[^}]*animation-duration:\s*2450ms[^}]*animation-delay:\s*1500ms/,
    );
    expect(css).toMatch(/ui-konami-smoke\s+3000ms[^;]*1620ms/);
    expect(css).toMatch(
      /ui-konami-smoke--sm\s*\{[^}]*animation-duration:\s*2900ms[^}]*animation-delay:\s*1700ms/,
    );
    expect(css).toMatch(
      /ui-konami-smoke--lg\s*\{[^}]*animation-duration:\s*3100ms[^}]*animation-delay:\s*1550ms/,
    );

    const reducedStart = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(reducedStart).toBeGreaterThan(-1);
    const reduced = css.slice(reducedStart);
    expect(reduced).toMatch(/\.ui-konami-overlay\s*\{[^}]*display:\s*none/);
    expect(reduced).toMatch(/\.ui-konami-overlay \*\s*\{[^}]*animation:\s*none/);
    expect(reduced).not.toContain('html.');
  });
});

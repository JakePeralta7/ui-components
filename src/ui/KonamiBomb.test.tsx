import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { KONAMI_BOMB_DURATION_MS, KONAMI_SEQUENCE, KonamiBomb } from './KonamiBomb';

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

function mockReducedMotion(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? matches : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    })),
  });
}

function enterSequence(
  target: Document | Element = document,
  modifiers: KeyboardEventInit = {},
  keys: readonly string[] = KONAMI_KEYS,
) {
  for (const key of keys) fireEvent.keyDown(target, { key, ...modifiers });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.classList.remove('ui-konami-screen-shake');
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
  it('exports the canonical sequence and renders nothing before the sequence completes', () => {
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
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);
    expect(container).toBeEmptyDOMElement();

    enterSequence(document, {}, KONAMI_KEYS.slice(0, 9));
    expect(onTrigger).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('triggers on the normalized Konami sequence with case-insensitive B/A', () => {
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

    expect(onTrigger).toHaveBeenCalledTimes(1);
    const overlay = container.querySelector('.ui-konami-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay?.querySelector('.ui-konami-bomb svg')).not.toBeNull();
    expect(overlay?.querySelector('.ui-konami-flash')).not.toBeNull();
    expect(overlay?.querySelector('.ui-konami-shockwave--1')).not.toBeNull();
    expect(overlay?.querySelector('.ui-konami-fireball')).not.toBeNull();
    expect(overlay?.querySelectorAll('.ui-konami-debris').length).toBeGreaterThan(0);
    expect(overlay?.querySelectorAll('.ui-konami-ember').length).toBeGreaterThan(0);
    expect(overlay?.querySelectorAll('.ui-konami-smoke').length).toBeGreaterThan(0);
  });

  it('resets progress on a mismatched key and lets the first key restart the sequence', () => {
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
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('ignores the sequence from inputs, textareas, selects and contenteditable hosts', () => {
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
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('ignores modified chords, auto-repeat and composition events', () => {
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

  it('walks ancestors for nearest contenteditable and honors nested contenteditable=false', () => {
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
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
  });

  it('still triggers from non-editable controls such as buttons and links', () => {
    const onTrigger = vi.fn();
    const { container } = render(
      <>
        <KonamiBomb onTrigger={onTrigger} />
        <button type="button">Action</button>
        <a href="#docs">Docs</a>
      </>,
    );

    enterSequence(screen.getByRole('button', { name: 'Action' }));
    expect(onTrigger).toHaveBeenCalledTimes(1);

    enterSequence(screen.getByRole('link', { name: 'Docs' }));
    expect(onTrigger).toHaveBeenCalledTimes(2);
    expect(container.querySelectorAll('.ui-konami-overlay')).toHaveLength(1);
  });

  it('treats shadow-DOM and isContentEditable targets as editable where practical', () => {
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
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('resets partial progress when a key event was already prevented', () => {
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
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('resets partial progress on pointerdown and focusin interactions', () => {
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
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('discards partial progress after 3s of inactivity and cleans up its timer', () => {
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

    // Completing clears the idle timer and leaves only overlay/shake timers.
    enterSequence();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(3);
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

  it('mounts the overlay through its timeline and unmounts it cleanly', () => {
    vi.useFakeTimers();
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(document.documentElement).not.toHaveClass('ui-konami-screen-shake');

    act(() => {
      vi.advanceTimersByTime(899);
    });
    expect(document.documentElement).not.toHaveClass('ui-konami-screen-shake');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(document.documentElement).toHaveClass('ui-konami-screen-shake');

    act(() => {
      vi.advanceTimersByTime(360);
    });
    expect(document.documentElement).not.toHaveClass('ui-konami-screen-shake');
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();

    const elapsed = 899 + 1 + 360;
    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS - elapsed - 1);
    });
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(document.documentElement).not.toHaveClass('ui-konami-screen-shake');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('retriggers after completion and restarts cleanly when triggered mid-animation', () => {
    vi.useFakeTimers();
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(onTrigger).toHaveBeenCalledTimes(1);

    enterSequence();
    const secondOverlay = container.querySelector('.ui-konami-overlay');
    expect(secondOverlay).not.toBeNull();
    expect(onTrigger).toHaveBeenCalledTimes(2);

    // Triggering mid-flight replaces the overlay and resets the lifetime timer.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    enterSequence();
    const restartedOverlay = container.querySelector('.ui-konami-overlay');
    expect(restartedOverlay).not.toBe(secondOverlay);
    expect(onTrigger).toHaveBeenCalledTimes(3);

    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS - 1);
    });
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
  });

  it('skips the visual sequence under prefers-reduced-motion with no timers left behind', () => {
    vi.useFakeTimers();
    mockReducedMotion(true);
    const onTrigger = vi.fn();
    const { container } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);

    act(() => {
      vi.advanceTimersByTime(KONAMI_BOMB_DURATION_MS);
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();
    expect(document.documentElement).not.toHaveClass('ui-konami-screen-shake');
  });

  it('cleans up its listener, timers and screen-shake class on unmount', () => {
    vi.useFakeTimers();
    const onTrigger = vi.fn();
    const { container, unmount } = render(<KonamiBomb onTrigger={onTrigger} />);

    enterSequence();
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(document.documentElement).toHaveClass('ui-konami-screen-shake');

    unmount();
    expect(document.documentElement).not.toHaveClass('ui-konami-screen-shake');
    expect(vi.getTimerCount()).toBe(0);

    enterSequence();
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('supports disabling the listener and clears an in-flight overlay when disabled', () => {
    const onTrigger = vi.fn();
    const view = render(<KonamiBomb enabled={false} onTrigger={onTrigger} />);
    enterSequence();
    expect(onTrigger).not.toHaveBeenCalled();
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();

    view.rerender(<KonamiBomb enabled onTrigger={onTrigger} />);
    enterSequence();
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(view.container.querySelector('.ui-konami-overlay')).not.toBeNull();

    view.rerender(<KonamiBomb enabled={false} onTrigger={onTrigger} />);
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();
  });

  it('renders a decorative overlay with no serious axe violations', async () => {
    const { container } = render(<KonamiBomb />);
    enterSequence();

    const overlay = container.querySelector('.ui-konami-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    await expectNoSeriousAxeViolations(document.body);
  });

  it('keeps its timeline self-contained and disables motion under reduced motion in CSS', () => {
    const css = readFileSync('src/ui/KonamiBomb.css', 'utf8');
    for (const keyframe of [
      'ui-konami-drop',
      'ui-konami-fuse-glow',
      'ui-konami-spark',
      'ui-konami-flash',
      'ui-konami-shockwave',
      'ui-konami-fireball',
      'ui-konami-smoke',
      'ui-konami-debris-near',
      'ui-konami-debris-far',
      'ui-konami-ember',
      'ui-konami-screen-shake',
    ]) {
      expect(css).toContain(`@keyframes ${keyframe}`);
    }
    expect(css).toMatch(
      /\.ui-konami-overlay\s*\{[^}]*position:\s*fixed[^}]*z-index:\s*var\(--z-tooltip\)[^}]*pointer-events:\s*none/,
    );

    // Fuse loops are finite and match the 900ms drop, so nothing keeps
    // compositing on the transparent bomb after impact.
    const glowRule = css.match(/\.ui-konami-bomb-fuse-glow\s*\{[^}]*\}/)?.[0] ?? '';
    expect(glowRule).toMatch(
      /animation:\s*ui-konami-fuse-glow\s+180ms\s+ease-in-out\s+5\s+alternate\s+both;/,
    );
    expect(glowRule).not.toContain('infinite');
    const sparkRule = css.match(/\.ui-konami-fuse-spark\s*\{[^}]*\}/)?.[0] ?? '';
    expect(sparkRule).toMatch(
      /animation:\s*ui-konami-spark\s+90ms\s+ease-in-out\s+10\s+alternate\s+both;/,
    );
    expect(sparkRule).not.toContain('infinite');
    expect(css).not.toContain('infinite');
    expect(css).toMatch(/animation:\s*ui-konami-drop\s+900ms/);

    const reducedStart = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(reducedStart).toBeGreaterThan(-1);
    const reduced = css.slice(reducedStart);
    expect(reduced).toMatch(/\.ui-konami-overlay\s*\{[^}]*display:\s*none/);
    expect(reduced).toMatch(/html\.ui-konami-screen-shake\s*\{[^}]*animation:\s*none/);
  });
});

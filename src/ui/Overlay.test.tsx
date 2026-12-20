import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';
import { Overlay } from './Overlay';
import { OVERLAY_MAX_HEIGHT_CLASS, overlayPanelClass } from './overlayStyles';
import { Slideover } from './Slideover';

describe('shared overlays', () => {
  it('renders a titled modal and reports close requests', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen onClose={onClose} title="Confirm action" description="This cannot be undone">
        <p>Body</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby');
    expect(screen.getByText('Confirm action')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders slideover content as a right-placement panel that reports close', () => {
    const onClose = vi.fn();
    render(
      <Slideover isOpen onClose={onClose} title="Event details">
        <p>Payload</p>
      </Slideover>,
    );
    const panel = screen.getByRole('dialog');
    expect(panel.className).toContain('inset-y-0');
    expect(panel.className).toContain('right-0');
    expect(panel.className).toContain('h-full');
    expect(panel.className).not.toContain('w-11/12');
    expect(panel.className).not.toContain('-translate-x-1/2');
    expect(panel.className).not.toContain(OVERLAY_MAX_HEIGHT_CLASS);
    expect(screen.getByText('Event details')).toBeInTheDocument();
    expect(screen.getByText('Payload')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('returns focus to the opener when the overlay closes', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open overlay
          </button>
          <Overlay isOpen={open} onClose={() => setOpen(false)} title="Focus return">
            <p>Body</p>
          </Overlay>
        </>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open overlay' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('sizes and caps centered panels to the viewport without constraining slideovers', () => {
    const centered = overlayPanelClass('center', 'md');
    expect(centered).toContain('w-11/12');
    expect(centered).toContain('max-w-2xl');
    expect(centered).toContain(OVERLAY_MAX_HEIGHT_CLASS);

    const slideover = overlayPanelClass('right', 'md');
    expect(slideover).not.toContain('w-11/12');
    expect(slideover).not.toContain('max-h-[');
  });

  it('does not throw when the opener is gone by the time the overlay closes', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          {open ? null : (
            <button type="button" onClick={() => setOpen(true)}>
              Open overlay
            </button>
          )}
          <Overlay isOpen={open} onClose={() => setOpen(false)} title="Removed opener">
            <button type="button" onClick={() => setOpen(false)}>
              Close from body
            </button>
          </Overlay>
        </>
      );
    }

    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open overlay' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Close from body' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('renders the blurred semantic scrim and the centered enter animation', () => {
    render(
      <Modal isOpen onClose={vi.fn()} title="Animated modal">
        <p>Body</p>
      </Modal>,
    );

    const panel = screen.getByRole('dialog');
    const backdrop = document.querySelector('.z-overlay') as HTMLElement;
    expect(backdrop.className).toContain('bg-overlay-scrim/40');
    expect(backdrop.className).toContain('dark:bg-overlay-scrim/60');
    expect(backdrop.className).toContain('backdrop-blur-sm');
    expect(backdrop.className).toContain('data-[state=open]:animate-in');
    expect(backdrop.className).toContain('[animation-duration:var(--motion-enter)]');

    expect(panel.className).toContain('z-modal');
    expect(panel.className).toContain('zoom-in-95');
    expect(panel.className).toContain('slide-in-from-bottom-1');
    expect(panel.className).toContain('shadow-overlay');
  });

  it('keeps the legacy zIndex escape hatch when explicitly provided', () => {
    const { unmount } = render(
      <Modal isOpen onClose={vi.fn()} title="Layered modal" zIndex={70}>
        <p>Body</p>
      </Modal>,
    );

    const panel = screen.getByRole('dialog');
    const backdrop = document.querySelector('.z-overlay') as HTMLElement;
    expect(backdrop.style.zIndex).toBe('70');
    expect(panel.style.zIndex).toBe('71');
    unmount();

    render(
      <Modal isOpen onClose={vi.fn()} title="Default modal">
        <p>Body</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog').style.zIndex).toBe('');
  });

  it('gives the slideover an overlay shadow, inset highlight and emphasized slide', () => {
    render(
      <Slideover isOpen onClose={vi.fn()} title="Animated slideover">
        <p>Body</p>
      </Slideover>,
    );

    const panel = screen.getByRole('dialog');
    expect(panel.className).toContain('sm:rounded-s-overlay');
    expect(panel.className).toContain('border-s');
    expect(panel.className).toContain('border-border/70');
    expect(panel.className).toContain('shadow-overlay');
    expect(panel.className).toContain('dark:inset-ring-1');
    expect(panel.className).toContain('slide-in-from-right');
    expect(panel.className).toContain('ease-emphasized');
    expect(panel.className).toContain('slide-out-to-right');
    expect(panel.className).toContain('ease-exit');
  });

  it('prefers description over subtitle for the accessible description', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Overlay isOpen onClose={onClose} title="Described overlay" subtitle="Subtitle fallback">
        <p>Body</p>
      </Overlay>,
    );

    const describedText = () => {
      const dialog = screen.getByRole('dialog');
      const ids = dialog.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean) ?? [];
      expect(ids.length).toBeGreaterThan(0);
      return ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
    };

    expect(describedText()).toContain('Subtitle fallback');

    rerender(
      <Overlay
        isOpen
        onClose={onClose}
        title="Described overlay"
        subtitle="Subtitle fallback"
        description="Description wins"
      >
        <p>Body</p>
      </Overlay>,
    );

    expect(describedText()).toContain('Description wins');
    expect(describedText()).not.toContain('Subtitle fallback');
  });
});

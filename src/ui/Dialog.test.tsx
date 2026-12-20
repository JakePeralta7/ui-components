import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';
import { OVERLAY_MAX_HEIGHT_CLASS } from './overlayStyles';

describe('Dialog', () => {
  it('caps the panel to the viewport and scrolls only the body', () => {
    render(
      <Dialog
        open
        onOpenChange={vi.fn()}
        title="Tall dialog"
        footer={<button type="button">Save</button>}
      >
        <p>Payload</p>
      </Dialog>,
    );

    const panel = screen.getByRole('dialog');
    expect(panel.className).toContain(OVERLAY_MAX_HEIGHT_CLASS);
    expect(panel.className).toContain('flex-col');
    expect(panel.className).toContain('overflow-hidden');

    const body = screen.getByText('Payload').parentElement;
    expect(body?.className).toContain('min-h-0');
    expect(body?.className).toContain('flex-1');
    expect(body?.className).not.toContain('max-h-2/3');

    const footer = screen.getByRole('button', { name: 'Save' }).parentElement;
    expect(footer?.className).toContain('shrink-0');
  });

  it('returns focus to the opener when the dialog closes', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open dialog
          </button>
          <Dialog open={open} onOpenChange={setOpen} title="Focus return">
            <p>Body</p>
          </Dialog>
        </>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open dialog' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('does not throw when the opener is gone by the time the dialog closes', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          {open ? null : (
            <button type="button" onClick={() => setOpen(true)}>
              Open dialog
            </button>
          )}
          <Dialog open={open} onOpenChange={setOpen} title="Removed opener">
            <button type="button" onClick={() => setOpen(false)}>
              Close from body
            </button>
          </Dialog>
        </>
      );
    }

    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Close from body' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('animates the centered content and styles the inner surface with overlay tokens', () => {
    render(
      <Dialog
        open
        onOpenChange={vi.fn()}
        title="Styled dialog"
        description="Overlay surface"
        footer={<button type="button">Save</button>}
      >
        <p>Payload</p>
      </Dialog>,
    );

    const content = screen.getByRole('dialog');
    expect(content.className).toContain('group');
    expect(content.className).toContain('z-modal');
    expect(content.className).toContain('-translate-x-1/2');
    expect(content.className).toContain('-translate-y-1/2');
    expect(content.className).toContain('data-[state=open]:animate-in');
    expect(content.className).toContain('data-[state=open]:fade-in-0');
    expect(content.className).toContain('[animation-duration:var(--motion-enter)]');
    expect(content.className).toContain('data-[state=closed]:animate-out');
    expect(content.className).toContain('[animation-duration:var(--motion-exit)]');

    const surface = content.firstElementChild as HTMLElement;
    expect(surface.className).toContain('rounded-overlay');
    expect(surface.className).toContain('border-border/70');
    expect(surface.className).toContain('shadow-overlay');
    expect(surface.className).toContain('group-data-[state=open]:zoom-in-95');
    expect(surface.className).toContain('group-data-[state=open]:slide-in-from-bottom-1');
    expect(surface.className).toContain('group-data-[state=closed]:zoom-out-95');

    const header = screen.getByRole('heading', { name: 'Styled dialog' }).parentElement
      ?.parentElement as HTMLElement;
    expect(header.className).toContain('px-6');
    expect(header.className).toContain('py-5');

    const body = screen.getByText('Payload').parentElement as HTMLElement;
    expect(body.className).toContain('px-6');
    expect(body.className).toContain('py-4');

    const footer = screen.getByRole('button', { name: 'Save' }).parentElement as HTMLElement;
    expect(footer.className).toContain('border-border/60');
    expect(footer.className).toContain('bg-bg-muted/30');

    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.className).toContain('size-8');
    expect(close.className).toContain('text-fg-muted');
  });

  it('links the dialog description via aria-describedby', () => {
    render(
      <Dialog
        open
        onOpenChange={vi.fn()}
        title="Described dialog"
        description="Explains the dialog purpose"
      >
        <p>Body</p>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog');
    const describedBy = dialog.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean) ?? [];
    expect(describedBy.length).toBeGreaterThan(0);
    const descriptionText = describedBy
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    expect(descriptionText).toContain('Explains the dialog purpose');
  });
});

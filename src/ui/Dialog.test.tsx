import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';
import { OVERLAY_CARD_ANIMATION_CLASS, OVERLAY_MAX_HEIGHT_CLASS } from './overlayStyles';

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
    // The card's group-data animation variants only apply while the content
    // carries `group`, so assert the pair together.
    expect(panel).toHaveClass('group');
    expect(panel.firstElementChild?.className).toContain(OVERLAY_CARD_ANIMATION_CLASS);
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

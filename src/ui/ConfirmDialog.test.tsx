import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  it('calls both close callbacks and returns focus to the opener on cancel', async () => {
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();

    function Harness() {
      const [open, setOpen] = useState(false);
      const close = () => setOpen(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open confirm
          </button>
          <ConfirmDialog
            open={open}
            title="Remove workspace"
            confirmLabel="Remove workspace"
            onConfirm={vi.fn()}
            onCancel={() => {
              onCancel();
              close();
            }}
            onOpenChange={(next) => {
              onOpenChange(next);
              if (!next) close();
            }}
          />
        </>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open confirm' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleName('Remove workspace');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('runs the destructive flow with danger affordances and the preferred description', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete key"
        message="Legacy shared-API copy"
        description="This key is used by two apps."
        error="Permission denied"
        confirmLabel="Delete key"
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('This key is used by two apps.')).toBeInTheDocument();
    expect(screen.queryByText('Legacy shared-API copy')).not.toBeInTheDocument();
    expect(screen.getByText('This action cannot be undone.')).toBeInTheDocument();
    expect(screen.getByText('Permission denied')).toBeInTheDocument();

    const confirm = screen.getByRole('button', { name: 'Delete key' });
    expect(confirm).toHaveAttribute('data-variant', 'danger');
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('places initial focus on the least destructive action (Cancel) by default', async () => {
    render(
      <ConfirmDialog
        open
        title="Delete workspace"
        confirmLabel="Delete workspace"
        onConfirm={vi.fn()}
      />,
    );

    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
    expect(screen.getByRole('button', { name: 'Delete workspace' })).not.toHaveFocus();
  });

  it('places initial focus on the confirm action when initialFocus is "confirm"', async () => {
    render(
      <ConfirmDialog
        open
        title="Publish changes"
        variant="primary"
        confirmLabel="Publish changes"
        initialFocus="confirm"
        onConfirm={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Publish changes' })).toHaveFocus(),
    );
  });

  it('keeps focus inside the dialog when opened while loading', async () => {
    render(
      <ConfirmDialog
        open
        loading
        title="Delete workspace"
        confirmLabel="Delete workspace"
        onConfirm={vi.fn()}
      />,
    );

    const dialog = await screen.findByRole('dialog');
    // Both footer actions are disabled while loading, so the initial-focus
    // handler must defer to Radix's default (the Close button) rather than
    // leaving focus on the opener outside the dialog.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus());
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete workspace' })).toBeDisabled();
  });

  it('omits the destructive warning for primary and disables actions while loading', () => {
    const onConfirm = vi.fn();
    const { rerender } = render(
      <ConfirmDialog
        open
        title="Publish"
        variant="primary"
        confirmLabel="Publish changes"
        onConfirm={onConfirm}
      />,
    );

    expect(screen.queryByText('This action cannot be undone.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish changes' })).toHaveAttribute(
      'data-variant',
      'primary',
    );

    rerender(
      <ConfirmDialog
        open
        title="Publish"
        variant="primary"
        confirmLabel="Publish changes"
        loading
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: 'Publish changes' });
    expect(confirm).toBeDisabled();
    expect(confirm.querySelector('svg.animate-spin')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});

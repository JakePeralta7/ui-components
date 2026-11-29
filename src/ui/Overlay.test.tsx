import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';
import { Slideover } from './Slideover';
import { OVERLAY_MAX_HEIGHT_CLASS, overlayPanelClass } from './overlayStyles';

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

  it('renders slideover content with the same shell', () => {
    const onClose = vi.fn();
    render(
      <Slideover isOpen onClose={onClose} title="Event details">
        <p>Payload</p>
      </Slideover>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Payload')).toBeInTheDocument();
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
});

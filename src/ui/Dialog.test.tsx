import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';
import { OVERLAY_MAX_HEIGHT_CLASS } from './overlayStyles';

describe('Dialog', () => {
  it('caps the panel to the viewport and scrolls only the body', () => {
    render(
      <Dialog open onOpenChange={vi.fn()} title="Tall dialog" footer={<button type="button">Save</button>}>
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
});

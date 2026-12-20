import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Dialog } from './Dialog';
import { Tooltip } from './Tooltip';

function renderTooltip(delay = 0) {
  render(
    <Tooltip content="Copies the payload" delay={delay}>
      <button type="button">Copy</button>
    </Tooltip>,
  );
  return screen.getByRole('button', { name: 'Copy' });
}

describe('Tooltip', () => {
  it('describes the trigger while open and closes on Escape', async () => {
    const trigger = renderTooltip();
    expect(trigger).not.toHaveAttribute('aria-describedby');

    fireEvent.focus(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Copies the payload');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(trigger).not.toHaveAttribute('aria-describedby');
  });

  it('opens for a child component that does not forward props', async () => {
    function OpaqueTrigger() {
      return <button type="button">Opaque</button>;
    }

    render(
      <Tooltip content="Still works" delay={0}>
        <OpaqueTrigger />
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Opaque' });

    fireEvent.mouseEnter(trigger);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Still works');
    fireEvent.mouseLeave(trigger);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());

    fireEvent.focus(trigger);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Still works');
  });

  it('opens on hover and closes on mouse leave', async () => {
    const trigger = renderTooltip();

    fireEvent.mouseEnter(trigger);
    await screen.findByRole('tooltip');
    fireEvent.mouseLeave(trigger);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('keeps a child-provided aria-describedby and appends the tooltip id', async () => {
    render(
      <Tooltip content="More detail" delay={0}>
        <button type="button" aria-describedby="hint">
          Copy
        </button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Copy' });
    expect(trigger).toHaveAttribute('aria-describedby', 'hint');

    fireEvent.focus(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(trigger).toHaveAttribute('aria-describedby', `hint ${tooltip.id}`);
  });

  it('stacks with the tooltip token instead of an arbitrary z-index', async () => {
    const trigger = renderTooltip();
    fireEvent.focus(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.className).toContain('z-tooltip');
    expect(tooltip.className).not.toContain('z-50'); // ui-token-allow: numeric-z
  });

  it('renders on a bounded surface instead of the accent fill', async () => {
    const trigger = renderTooltip();
    fireEvent.focus(trigger);
    const tooltip = await screen.findByRole('tooltip');

    expect(tooltip).toHaveClass(
      'max-w-80',
      'rounded-md',
      'border-border/70',
      'bg-bg-surface',
      'text-caption',
      'text-fg',
      'shadow-md',
    );
    expect(tooltip).not.toHaveClass('bg-accent-500');
  });

  it('keeps the tooltip open when a focused trigger is hovered and left', async () => {
    const trigger = renderTooltip();
    act(() => trigger.focus());
    await screen.findByRole('tooltip');

    fireEvent.mouseEnter(trigger);
    fireEvent.mouseLeave(trigger);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    act(() => trigger.blur());
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('closes only the tooltip on Escape, not an enclosing dialog', async () => {
    function Harness() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Dialog open={open} onOpenChange={setOpen} title="Tooltip host">
            <Tooltip content="Tip" delay={0}>
              <button type="button">Copy</button>
            </Tooltip>
          </Dialog>
          <output>{open ? 'dialog open' : 'dialog closed'}</output>
        </>
      );
    }

    render(<Harness />);
    const copy = await screen.findByRole('button', { name: 'Copy' });
    act(() => copy.focus());
    await screen.findByRole('tooltip');

    // First Escape belongs to the tooltip: the dialog must stay open.
    fireEvent.keyDown(copy, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(screen.getByText('dialog open')).toBeInTheDocument();

    // With no tooltip visible the next Escape reaches the dialog again.
    fireEvent.keyDown(copy, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('dialog closed')).toBeInTheDocument();
  });

  it('closes on window scroll and removes the description', async () => {
    const trigger = renderTooltip();
    fireEvent.focus(trigger);
    const tooltip = await screen.findByRole('tooltip');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

    fireEvent.scroll(window);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(trigger).not.toHaveAttribute('aria-describedby');
  });
});

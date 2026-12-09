import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect, useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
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
    expect(tooltip.className).not.toContain('z-50');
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

  it('claims Escape so enclosing handlers do not also see it', async () => {
    function EscapeProbe({ children }: { children: ReactNode }) {
      const [escaped, setEscaped] = useState(false);
      useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
          if (event.key === 'Escape') setEscaped(true);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
      }, []);
      return (
        <>
          {children}
          <output>{escaped ? 'escaped' : 'not escaped'}</output>
        </>
      );
    }

    render(
      <EscapeProbe>
        <Tooltip content="Tip" delay={0}>
          <button type="button">Copy</button>
        </Tooltip>
      </EscapeProbe>,
    );
    const trigger = screen.getByRole('button', { name: 'Copy' });
    fireEvent.focus(trigger);
    await screen.findByRole('tooltip');

    const escape = createEvent.keyDown(trigger, { key: 'Escape' });
    fireEvent(trigger, escape);

    expect(escape.defaultPrevented).toBe(true);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(screen.getByText('not escaped')).toBeInTheDocument();
  });
});

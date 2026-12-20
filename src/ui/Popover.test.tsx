import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Popover, PopoverContent, PopoverTrigger } from './Popover';

describe('Popover', () => {
  it('opens content from the trigger and closes on Escape restoring focus', async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger asChild>
          <button type="button">Options</button>
        </PopoverTrigger>
        <PopoverContent>
          <p>Popover body</p>
          <button type="button">Inside</button>
        </PopoverContent>
      </Popover>,
    );

    expect(screen.queryByText('Popover body')).not.toBeInTheDocument();

    const trigger = screen.getByRole('button', { name: 'Options' });
    await user.click(trigger);
    expect(await screen.findByText('Popover body')).toBeInTheDocument();

    const content = screen.getByText('Popover body').parentElement as HTMLElement;
    expect(content.className).toContain('z-dropdown');
    expect(content.className).not.toContain('z-modal');
    expect(content.className).toContain('rounded-overlay');
    expect(content.className).toContain('border-border/70');
    expect(content.className).toContain('shadow-overlay');
    // ui-token-allow: undefined-token
    expect(content.className).toContain('origin-[var(--radix-popover-content-transform-origin)]');
    expect(content.className).toContain('data-[state=open]:animate-in');
    expect(content.className).toContain('zoom-in-95');
    expect(content.className).toContain('[animation-duration:var(--motion-enter)]');
    expect(content.className).toContain('data-[state=closed]:animate-out');
    expect(content.className).toContain('[animation-duration:var(--motion-exit)]');

    await user.keyboard('{Escape}');
    expect(screen.queryByText('Popover body')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

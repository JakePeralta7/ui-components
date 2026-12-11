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

    await user.keyboard('{Escape}');
    expect(screen.queryByText('Popover body')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

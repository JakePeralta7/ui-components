import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { House } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CommandPalette, CommandPaletteTrigger, type PaletteItem } from './CommandPalette';

const items: PaletteItem[] = [
  { to: '/home', label: 'Home', icon: House },
  { to: '/settings', label: 'Settings', icon: House, parentLabel: 'Account' },
];

function renderPalette(onOpenChange = vi.fn()) {
  render(<CommandPalette open onOpenChange={onOpenChange} items={items} onNavigate={vi.fn()} />);
  return { onOpenChange };
}

describe('CommandPalette', () => {
  it('renders a named dialog and a labelled search input', () => {
    renderPalette();

    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    expect(input).toHaveAttribute('aria-label', 'Search commands');
    expect(input).toHaveAttribute('type', 'search');
    expect(input).toHaveAttribute('autocomplete', 'off');
  });

  it('clears the query from the empty state and restores the result list', () => {
    renderPalette();

    const input = screen.getByRole('combobox', { name: 'Search commands' });
    fireEvent.change(input, { target: { value: 'missing' } });
    expect(screen.queryAllByRole('option')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveValue('');
    expect(screen.getAllByRole('option')).toHaveLength(items.length);
  });

  it('announces the result count in a polite live region', () => {
    renderPalette();

    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('2 results found');

    fireEvent.change(screen.getByRole('combobox', { name: 'Search commands' }), {
      target: { value: 'missing' },
    });
    expect(status).toHaveTextContent('No results found');
  });

  it('tracks the highlighted command with aria-activedescendant', () => {
    const onNavigate = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <CommandPalette open onOpenChange={onOpenChange} items={items} onNavigate={onNavigate} />,
    );

    const input = screen.getByRole('combobox', { name: 'Search commands' });
    const listbox = screen.getByRole('listbox', { name: 'Commands' });
    const [first, second] = screen.getAllByRole('option');
    if (!first || !second) throw new Error('expected at least two options');

    expect(input).toHaveAttribute('aria-controls', listbox.id);
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
    expect(input).toHaveAttribute('aria-activedescendant', first.id);
    expect(first).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    expect(second).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveAttribute('aria-activedescendant', first.id);
    // ArrowUp from the first item wraps around to the last.
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    expect(second).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'End' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveAttribute('aria-activedescendant', first.id);

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('/home');
    // Selecting a command closes the palette.
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);

    // Enter with no results is a safe no-op: no navigation, no close.
    fireEvent.change(input, { target: { value: 'missing' } });
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('matches items by their parent label', () => {
    renderPalette();

    fireEvent.change(screen.getByRole('combobox', { name: 'Search commands' }), {
      target: { value: 'Account' },
    });

    const matches = screen.getAllByRole('option');
    expect(matches).toHaveLength(1);
    expect(matches[0]).toHaveTextContent('Account');
    expect(matches[0]).toHaveTextContent('Settings');
    expect(screen.getByRole('status')).toHaveTextContent('1 result found');
  });

  it('clears the query and active item when reopened', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open palette
          </button>
          <CommandPalette open={open} onOpenChange={setOpen} items={items} onNavigate={vi.fn()} />
        </>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open palette' });
    fireEvent.click(opener);

    const input = await screen.findByRole('combobox', { name: 'Search commands' });
    // "e" matches both items, so ArrowDown can move the active item.
    fireEvent.change(input, { target: { value: 'e' } });
    const [, second] = screen.getAllByRole('option');
    if (!second) throw new Error('expected two options');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);

    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('combobox', { name: 'Search commands' })).not.toBeInTheDocument(),
    );

    fireEvent.click(opener);
    const reopenedInput = await screen.findByRole('combobox', { name: 'Search commands' });
    expect(reopenedInput).toHaveValue('');
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(items.length);
    const first = options[0];
    if (!first) throw new Error('expected at least one option');
    expect(reopenedInput).toHaveAttribute('aria-activedescendant', first.id);
    expect(first).toHaveAttribute('aria-selected', 'true');
  });

  it('renders a trigger with a visible shortcut hint that opens on click', () => {
    const onOpen = vi.fn();
    render(<CommandPaletteTrigger onOpen={onOpen} />);

    const trigger = screen.getByRole('button', { name: /Search/ });
    expect(trigger).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K');
    // The shortcut hint is visible text, not only an accessible name.
    expect(screen.getByText('⌘K')).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('restores focus to the element that opened the palette', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open palette
          </button>
          <CommandPalette open={open} onOpenChange={setOpen} items={items} onNavigate={vi.fn()} />
        </>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open palette' });
    opener.focus();
    fireEvent.click(opener);

    const input = screen.getByRole('combobox', { name: 'Search commands' });
    expect(input).toHaveFocus();

    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() => expect(opener).toHaveFocus());
  });
});

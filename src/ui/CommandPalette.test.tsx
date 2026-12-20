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

  it('renders the polished palette chrome', () => {
    renderPalette();

    const dialog = screen.getByRole('dialog', { name: 'Command palette' });
    expect(dialog).toHaveClass(
      'max-w-2xl',
      'rounded-overlay',
      'border-border/70',
      'shadow-overlay',
      'overflow-hidden',
    );

    const input = screen.getByRole('combobox', { name: 'Search commands' });
    expect(input).toHaveClass('text-body', 'ps-9');
    expect(input).not.toHaveClass('focus-ring');
    // The 56px row owns the focus affordance: an accent border, not a boxed ring.
    expect(input.parentElement).toHaveClass('h-14', 'focus-within:border-accent-500/50');

    expect(screen.getAllByRole('option')[0]).toHaveClass('h-10');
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

  it('shows an icon, hint and clear action in the empty state', () => {
    renderPalette();

    fireEvent.change(screen.getByRole('combobox', { name: 'Search commands' }), {
      target: { value: 'missing' },
    });

    expect(screen.getByText('No commands found')).toBeInTheDocument();
    expect(screen.getByText('Try a different search term.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });

  it('renders keyboard hints in the footer', () => {
    renderPalette();

    expect(screen.getByText('Navigate')).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('Close')).toBeInTheDocument();
    expect(document.querySelectorAll('kbd')).toHaveLength(4);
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

  it('moves the selection by ten items with PageUp/PageDown', () => {
    const many: PaletteItem[] = Array.from({ length: 25 }, (_, index) => ({
      to: `/item-${index}`,
      label: `Item ${index}`,
      icon: House,
    }));
    render(<CommandPalette open onOpenChange={vi.fn()} items={many} onNavigate={vi.fn()} />);

    const input = screen.getByRole('combobox', { name: 'Search commands' });
    const options = screen.getAllByRole('option');
    const idAt = (index: number) => {
      const option = options[index];
      if (!option) throw new Error(`expected option ${index}`);
      return option.id;
    };
    const activeId = () => input.getAttribute('aria-activedescendant');

    fireEvent.keyDown(input, { key: 'PageDown' });
    expect(activeId()).toBe(idAt(10));
    fireEvent.keyDown(input, { key: 'PageDown' });
    expect(activeId()).toBe(idAt(20));
    // Clamps at the last item instead of wrapping.
    fireEvent.keyDown(input, { key: 'PageDown' });
    expect(activeId()).toBe(idAt(24));
    fireEvent.keyDown(input, { key: 'PageUp' });
    expect(activeId()).toBe(idAt(14));
    fireEvent.keyDown(input, { key: 'PageUp' });
    expect(activeId()).toBe(idAt(4));
    // Clamps at the first item.
    fireEvent.keyDown(input, { key: 'PageUp' });
    expect(activeId()).toBe(idAt(0));
  });

  it('groups results by parent label with an uppercase caption', () => {
    const groupedItems: PaletteItem[] = [
      { to: '/alpha', label: 'Alpha', icon: House },
      { to: '/beta', label: 'Beta', icon: House, parentLabel: 'Admin' },
      { to: '/gamma', label: 'Gamma', icon: House },
      { to: '/delta', label: 'Delta', icon: House, parentLabel: 'Admin' },
    ];
    render(
      <CommandPalette open onOpenChange={vi.fn()} items={groupedItems} onNavigate={vi.fn()} />,
    );

    // Items of one group are adjacent, and the flattened order drives selection.
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.lastElementChild?.textContent)).toEqual([
      'Alpha',
      'Gamma',
      'Beta',
      'Delta',
    ]);

    const caption = screen.getByText('Admin', { selector: '[aria-hidden="true"]' });
    expect(caption).toHaveClass('uppercase', 'tracking-caps', 'text-caption', 'text-fg-faint');
    expect(screen.getByRole('status')).toHaveTextContent('4 results found');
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
    // The shortcut hint is visible text, not only an accessible name. With no
    // detectable platform (jsdom) the historical ⌘K hint is kept.
    expect(screen.getByText('⌘K')).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('shows the Command hint on Apple platforms', () => {
    const platform = vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue('MacIntel');
    try {
      render(<CommandPaletteTrigger onOpen={vi.fn()} />);
      expect(screen.getByText('⌘K')).toBeInTheDocument();
    } finally {
      platform.mockRestore();
    }
  });

  it('shows the Ctrl hint on Windows and Linux', () => {
    const platform = vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue('Win32');
    try {
      render(<CommandPaletteTrigger onOpen={vi.fn()} />);
      expect(screen.getByText('Ctrl K')).toBeInTheDocument();
    } finally {
      platform.mockRestore();
    }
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

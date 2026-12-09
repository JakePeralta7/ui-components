import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Home } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CommandPalette, type PaletteItem } from './CommandPalette';

const items: PaletteItem[] = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/settings', label: 'Settings', icon: Home, parentLabel: 'Account' },
];

function renderPalette(onOpenChange = vi.fn()) {
  render(<CommandPalette open onOpenChange={onOpenChange} items={items} onNavigate={vi.fn()} />);
  return { onOpenChange };
}

describe('CommandPalette', () => {
  it('renders a named dialog and a labelled search input', () => {
    renderPalette();

    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();
    const input = screen.getByRole('searchbox', { name: 'Search commands' });
    expect(input).toHaveAttribute('aria-label', 'Search commands');
    expect(input).toHaveAttribute('type', 'search');
    expect(input).toHaveAttribute('autocomplete', 'off');
  });

  it('clears the query from the empty state and restores the result list', () => {
    renderPalette();

    const input = screen.getByRole('searchbox', { name: 'Search commands' });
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

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search commands' }), {
      target: { value: 'missing' },
    });
    expect(status).toHaveTextContent('No results found');
  });

  it('reports close on Escape through the dialog', () => {
    const { onOpenChange } = renderPalette();

    fireEvent.keyDown(screen.getByRole('searchbox', { name: 'Search commands' }), {
      key: 'Escape',
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('tracks the highlighted command with aria-activedescendant', () => {
    const onNavigate = vi.fn();
    render(<CommandPalette open onOpenChange={vi.fn()} items={items} onNavigate={onNavigate} />);

    const input = screen.getByRole('searchbox', { name: 'Search commands' });
    const listbox = screen.getByRole('listbox', { name: 'Commands' });
    const [first, second] = screen.getAllByRole('option');

    expect(input).toHaveAttribute('aria-controls', listbox.id);
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
    expect(input).toHaveAttribute('aria-activedescendant', first.id);
    expect(first).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    expect(second).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'End' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveAttribute('aria-activedescendant', first.id);

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('/home');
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

    const input = screen.getByRole('searchbox', { name: 'Search commands' });
    expect(input).toHaveFocus();

    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() => expect(opener).toHaveFocus());
  });
});

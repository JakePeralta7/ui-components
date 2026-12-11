import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Combobox, type ComboboxOption } from './Combobox';

const options: ComboboxOption[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', description: 'second target' },
];

describe('Combobox', () => {
  it('selects multiple values and filters options', () => {
    const onChange = vi.fn();
    render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('option', { name: /Alpha/ }));
    expect(onChange).toHaveBeenCalledWith(['a']);
    expect(screen.getByRole('status')).toHaveTextContent('2 results found');

    fireEvent.change(screen.getByLabelText('Filter options'), { target: { value: 'second' } });
    expect(screen.getByRole('status')).toHaveTextContent('1 result found');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: /Beta/ })).toBeInTheDocument();
  });

  it('closes on Escape and restores focus to the trigger', () => {
    render(<Combobox options={options} placeholder="Choose" />);
    const trigger = screen.getByRole('button');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('keeps the filter icon decorative and outside the input hit target', () => {
    render(<Combobox options={options} />);
    fireEvent.click(screen.getByRole('button'));

    const input = screen.getByLabelText('Filter options');
    expect(input).toHaveClass('pl-6');
    const searchRow = input.parentElement!;
    expect(searchRow).toHaveClass('relative');
    expect(searchRow.querySelector('svg')).toHaveClass('pointer-events-none', 'absolute', 'left-3');
    expect(screen.getByRole('button')).toHaveClass('text-start');
  });

  it('tracks the highlighted option with aria-activedescendant', () => {
    render(<Combobox options={options} label="Targets" />);
    const trigger = screen.getByRole('button', { name: 'Targets' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });

    const input = screen.getByLabelText('Filter options');
    const listbox = screen.getByRole('listbox');
    expect(input).toHaveAttribute('role', 'combobox');
    expect(input).toHaveAttribute('aria-haspopup', 'listbox');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Targets' })).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-controls', listbox.id);
    expect(input).toHaveAttribute('aria-autocomplete', 'list');

    const first = screen.getByRole('option', { name: /Alpha/ });
    const second = screen.getByRole('option', { name: /Beta/ });
    expect(input).toHaveAttribute('aria-activedescendant', first.id);
    expect(first).toHaveAttribute('aria-selected', 'false');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    fireEvent.keyDown(input, { key: 'End' });
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveAttribute('aria-activedescendant', first.id);
  });

  it('selects the active option on Enter and keeps focus in multiple mode', () => {
    const onChange = vi.fn();
    render(<Combobox multiple options={options} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });

    const input = screen.getByLabelText('Filter options');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith(['b']);
    expect(input).toHaveFocus();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('closes a single select on Enter and returns focus to the trigger', () => {
    const onChange = vi.fn();
    render(<Combobox options={options} onChange={onChange} />);
    const trigger = screen.getByRole('button');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });

    fireEvent.keyDown(screen.getByLabelText('Filter options'), { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith('a');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('selects the visibly highlighted option when the list shrinks', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Combobox options={options} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
    const input = screen.getByLabelText('Filter options');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: /Beta/ }).id,
    );

    // The active index (1) is now out of range; the highlight clamps to Alpha.
    rerender(<Combobox options={[options[0]]} onChange={onChange} />);
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: /Alpha/ }).id,
    );

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('jumps to options by typing their first letters when not searchable', () => {
    vi.useFakeTimers();
    try {
      render(<Combobox options={options} searchable={false} label="Targets" />);
      const trigger = screen.getByRole('combobox', { name: 'Targets' });
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });

      fireEvent.keyDown(trigger, { key: 'b' });
      expect(trigger).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Beta/ }).id,
      );

      vi.advanceTimersByTime(600);
      fireEvent.keyDown(trigger, { key: 'a' });
      expect(trigger).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Alpha/ }).id,
      );
    } finally {
      vi.useRealTimers();
    }
  });
});

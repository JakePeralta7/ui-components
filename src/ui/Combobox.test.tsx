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
    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(screen.getByRole('option', { name: /Alpha/ }));
    expect(onChange).toHaveBeenCalledWith(['a']);

    fireEvent.change(screen.getByLabelText('Filter options'), { target: { value: 'second' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: /Beta/ })).toBeInTheDocument();
  });

  it('closes on Escape and restores focus to the trigger', () => {
    render(<Combobox options={options} placeholder="Choose" />);
    const trigger = screen.getByRole('combobox');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('keeps the filter icon decorative and outside the input hit target', () => {
    render(<Combobox options={options} />);
    fireEvent.click(screen.getByRole('combobox'));

    const input = screen.getByLabelText('Filter options');
    expect(input).toHaveClass('pl-6');
    const searchRow = input.parentElement!;
    expect(searchRow).toHaveClass('relative');
    expect(searchRow.querySelector('svg')).toHaveClass('pointer-events-none', 'absolute', 'left-3');
    expect(screen.getByRole('combobox')).toHaveClass('text-start');
  });
});

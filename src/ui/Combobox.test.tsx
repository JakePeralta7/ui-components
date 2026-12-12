import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Combobox, type ComboboxOption } from './Combobox';

const options: ComboboxOption[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', description: 'second target' },
  { value: 'legacy', label: 'Legacy relay', disabled: true },
];

describe('Combobox', () => {
  it('selects multiple values and filters options', () => {
    const onChange = vi.fn();
    render(
      <Combobox
        multiple
        options={options}
        onChange={onChange}
        label="Targets"
        emptyMessage="No targets match"
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Targets' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('option', { name: /Alpha/ }));
    expect(onChange).toHaveBeenCalledWith(['a']);
    // The selected value renders as a chip inside the trigger.
    expect(trigger).toHaveTextContent('Alpha');
    expect(screen.getByRole('button', { name: 'Remove Alpha' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('3 results found');

    fireEvent.change(screen.getByLabelText('Filter options'), { target: { value: 'second' } });
    expect(screen.getByRole('status')).toHaveTextContent('1 result found');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: /Beta/ })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter options'), {
      target: { value: 'no-such-target' },
    });
    expect(screen.getByRole('status')).toHaveTextContent('No results found');
    expect(screen.getByText('No targets match')).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('closes on Escape from the filter input and restores focus to the trigger', () => {
    render(<Combobox options={options} placeholder="Choose" label="Targets" />);
    const trigger = screen.getByRole('button', { name: 'Targets' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    const input = screen.getByLabelText('Filter options');
    // Click-open moves focus to the filter input, the real Escape origin.
    expect(input).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('closes on Tab and collapses the trigger', () => {
    render(<Combobox options={options} label="Targets" placeholder="Choose" />);
    const trigger = screen.getByRole('button', { name: 'Targets' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(screen.getByLabelText('Filter options'), { key: 'Tab' });

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on outside pointerdown and collapses the trigger', () => {
    render(
      <>
        <Combobox options={options} label="Targets" placeholder="Choose" />
        <button type="button">Outside</button>
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Targets' });
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('skips disabled options during keyboard navigation and selection', () => {
    const onChange = vi.fn();
    render(<Combobox options={options} onChange={onChange} label="Targets" />);
    const trigger = screen.getByRole('button', { name: 'Targets' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const input = screen.getByLabelText('Filter options');

    const alpha = screen.getByRole('option', { name: /Alpha/ });
    const beta = screen.getByRole('option', { name: /Beta/ });
    const legacy = screen.getByRole('option', { name: /Legacy relay/ });
    expect(legacy).toHaveAttribute('aria-disabled', 'true');
    expect(legacy).toHaveAttribute('aria-selected', 'false');
    expect(input).toHaveAttribute('aria-activedescendant', alpha.id);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', beta.id);
    // ArrowDown from Beta wraps past the disabled Legacy relay to Alpha.
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', alpha.id);
    // ArrowUp from Alpha wraps back past Legacy relay to Beta.
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveAttribute('aria-activedescendant', beta.id);

    fireEvent.keyDown(input, { key: 'End' });
    expect(input).toHaveAttribute('aria-activedescendant', beta.id);
    fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveAttribute('aria-activedescendant', alpha.id);

    // Hover makes the disabled option active; Enter and click still refuse it.
    fireEvent.mouseOver(legacy);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(legacy);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('removes a selected chip without toggling the popover', () => {
    const onChange = vi.fn();
    render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);
    const trigger = screen.getByRole('button', { name: 'Targets' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('option', { name: /Alpha/ }));
    expect(onChange).toHaveBeenCalledWith(['a']);
    expect(trigger).toHaveTextContent('Alpha');

    fireEvent.keyDown(screen.getByLabelText('Filter options'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Alpha' }));

    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByRole('button', { name: 'Remove Alpha' })).not.toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('deselects an already-selected option in multiple mode', () => {
    const onChange = vi.fn();
    render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));

    const alpha = screen.getByRole('option', { name: /Alpha/ });
    fireEvent.click(alpha);
    expect(onChange).toHaveBeenCalledWith(['a']);
    expect(alpha).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'Remove Alpha' })).toBeInTheDocument();

    fireEvent.click(alpha);

    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(alpha).toHaveAttribute('aria-selected', 'false');
    expect(screen.queryByRole('button', { name: 'Remove Alpha' })).not.toBeInTheDocument();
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
    expect(screen.getByRole('button', { name: 'Targets' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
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
    rerender(<Combobox options={options.slice(0, 1)} onChange={onChange} />);
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: /Alpha/ }).id,
    );

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('uses logical start spacing for the filter icon and input under dir="rtl"', () => {
    render(
      <div dir="rtl">
        <Combobox options={options} label="Targets" />
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));

    const input = screen.getByLabelText('Filter options');
    expect(input).toHaveClass('ps-6');
    expect(input).not.toHaveClass('pl-6');

    const icon = input.parentElement?.querySelector('svg');
    expect(icon).toHaveClass('start-3');
    expect(icon).not.toHaveClass('left-3');

    // Filtering still works when the surrounding document is RTL.
    fireEvent.change(input, { target: { value: 'second' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: /Beta/ })).toBeInTheDocument();
  });

  it('accumulates rapid type-ahead keys and resets after idle when not searchable', () => {
    vi.useFakeTimers();
    try {
      const typeAheadOptions: ComboboxOption[] = [
        { value: 'alpha', label: 'Alpha' },
        { value: 'beacon', label: 'Beacon' },
        { value: 'beta', label: 'Beta' },
      ];
      render(<Combobox options={typeAheadOptions} searchable={false} label="Targets" />);
      const trigger = screen.getByRole('combobox', { name: 'Targets' });
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });

      fireEvent.keyDown(trigger, { key: 'b' });
      expect(trigger).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Beacon/ }).id,
      );

      // Within the buffer window "be" narrows past Beacon to Beta; a lone
      // "e" would match nothing and stay on Beacon.
      fireEvent.keyDown(trigger, { key: 'e' });
      expect(trigger).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Beta/ }).id,
      );

      // "bea" wraps back to Beacon (Beta starts "bet", not "bea").
      fireEvent.keyDown(trigger, { key: 'a' });
      expect(trigger).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Beacon/ }).id,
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

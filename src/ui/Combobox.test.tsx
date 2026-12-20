import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    // The selected value renders as a chip inside the trigger surface.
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

    // Hovering a disabled option does not move the active option; a direct
    // click is refused, and Enter still selects the enabled active option.
    fireEvent.mouseOver(legacy);
    expect(input).toHaveAttribute('aria-activedescendant', alpha.id);
    fireEvent.click(legacy);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('removes a selected chip without toggling the popover', () => {
    const onChange = vi.fn();
    render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);
    const trigger = screen.getByRole('button', { name: 'Targets' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('option', { name: /Alpha/ }));
    expect(onChange).toHaveBeenCalledWith(['a']);
    expect(screen.getByRole('button', { name: 'Remove Alpha' })).toBeInTheDocument();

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

    // The search icon is the input's immediate previous sibling.
    const icon = input.previousElementSibling;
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

  describe('keyboard interaction (user-event)', () => {
    it('opens at the first or last enabled option from the trigger', async () => {
      const user = userEvent.setup();
      render(<Combobox options={options} label="Targets" />);
      const trigger = screen.getByRole('button', { name: 'Targets' });
      trigger.focus();

      await user.keyboard('{ArrowUp}');
      let input = screen.getByLabelText('Filter options');
      expect(input).toHaveFocus();
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Beta/ }).id,
      );

      await user.keyboard('{Escape}');
      expect(trigger).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      input = screen.getByLabelText('Filter options');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Alpha/ }).id,
      );
    });

    it('selects the active option with Enter and restores trigger focus', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Combobox options={options} onChange={onChange} label="Targets" />);
      const trigger = screen.getByRole('button', { name: 'Targets' });

      await user.click(trigger);
      await user.keyboard('{ArrowDown}{Enter}');

      expect(onChange).toHaveBeenCalledWith('b');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    it('closes on Escape and Tab from the filter input', async () => {
      const user = userEvent.setup();
      render(<Combobox options={options} label="Targets" />);
      const trigger = screen.getByRole('button', { name: 'Targets' });

      await user.click(trigger);
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();

      await user.click(trigger);
      await user.keyboard('{Tab}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('clears the filter on close so reopening shows every option', async () => {
      const user = userEvent.setup();
      render(<Combobox options={options} label="Targets" />);
      const trigger = screen.getByRole('button', { name: 'Targets' });

      await user.click(trigger);
      await user.type(screen.getByLabelText('Filter options'), 'second');
      expect(screen.getAllByRole('option')).toHaveLength(1);

      await user.keyboard('{Escape}');
      await user.click(trigger);
      expect(screen.getByLabelText('Filter options')).toHaveValue('');
      expect(screen.getAllByRole('option')).toHaveLength(3);
    });

    it('removes the last chip with Backspace only when the filter is empty', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);

      await user.click(screen.getByRole('button', { name: 'Targets' }));
      await user.click(screen.getByRole('option', { name: /Alpha/ }));
      await user.click(screen.getByRole('option', { name: /Beta/ }));
      expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);

      const input = screen.getByLabelText('Filter options');
      await user.type(input, 'x');
      await user.keyboard('{Backspace}');
      expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
      expect(screen.getByRole('button', { name: 'Remove Beta' })).toBeInTheDocument();

      await user.keyboard('{Backspace}');
      expect(onChange).toHaveBeenLastCalledWith(['a']);
      expect(screen.queryByRole('button', { name: 'Remove Beta' })).not.toBeInTheDocument();
    });

    it('gives the pointer-only chip remove button an Escape exit', async () => {
      const user = userEvent.setup();
      render(<Combobox multiple options={options} onChange={() => {}} label="Targets" />);
      await user.click(screen.getByRole('button', { name: 'Targets' }));
      await user.click(screen.getByRole('option', { name: /Alpha/ }));

      screen.getByRole('button', { name: 'Remove Alpha' }).focus();
      await user.keyboard('{Escape}');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Targets' })).toHaveFocus();
    });

    it('removes a chip with Enter without toggling the active option', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);
      await user.click(screen.getByRole('button', { name: 'Targets' }));
      await user.click(screen.getByRole('option', { name: /Alpha/ }));
      expect(onChange).toHaveBeenLastCalledWith(['a']);

      screen.getByRole('button', { name: 'Remove Alpha' }).focus();
      await user.keyboard('{Enter}');

      // A bubbled Enter would also toggle the active option and re-add Alpha.
      expect(onChange).toHaveBeenLastCalledWith([]);
    });

    it('keeps a chip remove button above the trigger overlay', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);
      const trigger = screen.getByRole('button', { name: 'Targets' });
      await user.click(trigger);
      await user.click(screen.getByRole('option', { name: /Alpha/ }));
      expect(onChange).toHaveBeenLastCalledWith(['a']);

      const remove = screen.getByRole('button', { name: 'Remove Alpha' });
      const chip = remove.parentElement;
      // jsdom cannot hit-test, so assert the stacking contract that makes the
      // chip win over the absolutely positioned overlay in a real browser.
      expect(chip).toHaveClass('relative', 'z-10'); // ui-token-allow: numeric-z
      // The chip body is not clickable; only its remove button is.
      expect(chip).toHaveClass('cursor-default');
      expect(chip).not.toHaveClass('cursor-pointer');
      expect(trigger).toHaveClass('absolute', 'inset-0');
      expect(trigger).not.toHaveClass('z-10'); // ui-token-allow: numeric-z

      await user.click(remove);

      expect(onChange).toHaveBeenLastCalledWith([]);
      // The overlay underneath must not have received the click and toggled.
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('selects the active option when Enter is pressed on the open trigger', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Combobox multiple options={options} onChange={onChange} label="Targets" />);
      const trigger = screen.getByRole('button', { name: 'Targets' });

      await user.click(trigger);
      await user.keyboard('{ArrowDown}');
      trigger.focus();
      await user.keyboard('{Enter}');

      expect(onChange).toHaveBeenCalledWith(['b']);
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('resets the active option to the first enabled match when filtering', async () => {
      const user = userEvent.setup();
      const gated: ComboboxOption[] = [
        { value: 'legacy', label: 'Beta legacy', disabled: true },
        { value: 'current', label: 'Beta current' },
      ];
      render(<Combobox options={gated} label="Targets" />);
      await user.click(screen.getByRole('button', { name: 'Targets' }));

      const input = screen.getByLabelText('Filter options');
      await user.type(input, 'beta');

      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Beta current/ }).id,
      );
    });

    it('renders the empty message outside the listbox', async () => {
      const user = userEvent.setup();
      render(<Combobox options={options} label="Targets" emptyMessage="No targets match" />);
      await user.click(screen.getByRole('button', { name: 'Targets' }));
      await user.type(screen.getByLabelText('Filter options'), 'zzz');

      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeEmptyDOMElement();
      expect(screen.getByText('No targets match')).toBeInTheDocument();
      expect(listbox).not.toContainElement(screen.getByText('No targets match'));
    });

    it('type-ahead opens the popup and highlights a match when closed', async () => {
      const user = userEvent.setup();
      render(<Combobox options={options} searchable={false} label="Targets" />);
      const trigger = screen.getByRole('combobox', { name: 'Targets' });
      trigger.focus();

      await user.keyboard('b');

      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(trigger).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: /Beta/ }).id,
      );
    });

    it('disables chip removal and takes the trigger out of the tab order when disabled', () => {
      render(<Combobox multiple disabled options={options} value={['a']} label="Targets" />);

      const trigger = screen.getByRole('button', { name: 'Targets' });
      expect(trigger).toHaveAttribute('tabindex', '-1');
      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByRole('button', { name: 'Remove Alpha' })).toBeDisabled();
    });
  });

  it('uses the semantic control, chip, popup and option surfaces', () => {
    render(<Combobox multiple options={options} label="Targets" />);
    const trigger = screen.getByRole('button', { name: 'Targets' });
    expect(trigger.parentElement).toHaveClass('rounded-control', 'border-control');
    expect(trigger).toHaveClass('rounded-control');

    fireEvent.click(trigger);
    const listbox = screen.getByRole('listbox');
    expect(listbox.parentElement).toHaveClass('rounded-overlay', 'shadow-overlay');
    expect(screen.getByRole('option', { name: /Alpha/ })).toHaveClass('min-h-8', 'rounded-md');

    fireEvent.click(screen.getByRole('option', { name: /Alpha/ }));
    const chip = screen.getByRole('button', { name: 'Remove Alpha' }).parentElement;
    expect(chip).toHaveClass('rounded-md', 'bg-bg-muted');
  });
});

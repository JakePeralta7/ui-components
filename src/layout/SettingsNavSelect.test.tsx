import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { SettingsNavSelect } from './SettingsNavSelect';

const GENERAL = { value: 'general', label: 'General' };
const NETWORK = { value: 'network', label: 'Network' };
const OPTIONS = [GENERAL, NETWORK];

describe('SettingsNavSelect', () => {
  it('renders nothing with fewer than two options', () => {
    const { container, rerender } = render(
      <SettingsNavSelect options={[]} value="" onChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<SettingsNavSelect options={[GENERAL]} value="general" onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a labelled native select with the current value', async () => {
    const { container } = render(
      <SettingsNavSelect options={OPTIONS} value="network" onChange={() => {}} />,
    );

    const select = screen.getByRole('combobox', { name: 'Settings section' });
    expect(select.tagName).toBe('SELECT');
    expect(select).toHaveValue('network');
    expect(screen.getByRole('option', { name: 'General' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Network' })).toBeInTheDocument();
    await expectNoSeriousAxeViolations(container);
  });

  it('reports the selected value and accepts a custom label and className', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(
      <SettingsNavSelect
        options={OPTIONS}
        value="general"
        onChange={onChange}
        label="Settings section picker"
        className="max-w-sm"
      />,
    );

    const select = screen.getByRole('combobox', { name: 'Settings section picker' });
    await user.tab();
    expect(select).toHaveFocus();
    await user.selectOptions(select, 'network');
    expect(onChange).toHaveBeenCalledWith('network');
    expect(container.firstElementChild).toHaveClass('max-w-sm');
  });
});

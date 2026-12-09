import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TabItem, TabList, TabPanel, Tabs } from './Tabs';

const tabs = [
  { id: 'one', label: 'One' },
  { id: 'two', label: 'Two' },
  { id: 'three', label: 'Three', disabled: true },
];

describe('Tabs', () => {
  it('keeps the tabs[] convenience API and roving tabindex', () => {
    render(<Tabs tabs={tabs} activeTab="one" onChange={vi.fn()} label="Views" />);

    const tablist = screen.getByRole('tablist', { name: 'Views' });
    expect(tablist).toHaveAttribute('aria-orientation', 'horizontal');
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('tabindex', '-1');
  });

  it('skips disabled tabs when arrowing', () => {
    const onChange = vi.fn();
    render(<Tabs tabs={tabs} activeTab="two" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Two' }), { key: 'ArrowRight' });
    // 'three' is disabled, so focus wraps to 'one'.
    expect(onChange).toHaveBeenCalledWith('one');
  });

  it('flips Left/Right in RTL but leaves Up/Down alone', () => {
    const onChange = vi.fn();
    const plain = [
      { id: 'one', label: 'One' },
      { id: 'two', label: 'Two' },
      { id: 'three', label: 'Three' },
    ];
    render(<Tabs tabs={plain} activeTab="one" onChange={onChange} dir="rtl" />);
    const first = screen.getByRole('tab', { name: 'One' });

    // RTL: Left is "next", Right is "previous".
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('two');
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('three');

    // Up/Down are not flipped: Down is next, Up is previous.
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith('two');
    fireEvent.keyDown(first, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith('three');
  });

  it('moves to the edges with Home and End', () => {
    const onChange = vi.fn();
    render(<Tabs tabs={tabs} activeTab="two" onChange={onChange} />);
    const current = screen.getByRole('tab', { name: 'Two' });

    fireEvent.keyDown(current, { key: 'End' });
    // 'three' is disabled, so End lands on 'two'.
    expect(onChange).toHaveBeenLastCalledWith('two');
    fireEvent.keyDown(current, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('one');
  });

  it('associates compound tabs and panels and exposes orientation', () => {
    render(
      <Tabs activeTab="details" orientation="vertical">
        <TabList label="Record">
          <TabItem id="summary">Summary</TabItem>
          <TabItem id="details">Details</TabItem>
        </TabList>
        <TabPanel id="summary">Summary body</TabPanel>
        <TabPanel id="details">Details body</TabPanel>
      </Tabs>,
    );

    const tablist = screen.getByRole('tablist', { name: 'Record' });
    expect(tablist).toHaveAttribute('aria-orientation', 'vertical');

    const details = screen.getByRole('tab', { name: 'Details' });
    const panel = screen.getByRole('tabpanel');
    expect(details).toHaveAttribute('aria-selected', 'true');
    expect(details).toHaveAttribute('tabindex', '0');
    expect(panel).toHaveAttribute('aria-labelledby', details.id);
    expect(details).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveTextContent('Details body');
    expect(screen.getByText('Summary body').closest('[role="tabpanel"]')).toHaveAttribute(
      'hidden',
    );
  });

  it('moves roving focus in the compound list with arrow keys', () => {
    const onChange = vi.fn();
    render(
      <Tabs activeTab="summary" onChange={onChange}>
        <TabList>
          <TabItem id="summary">Summary</TabItem>
          <TabItem id="details">Details</TabItem>
        </TabList>
      </Tabs>,
    );

    const summary = screen.getByRole('tab', { name: 'Summary' });
    fireEvent.keyDown(summary, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('details');
  });
});

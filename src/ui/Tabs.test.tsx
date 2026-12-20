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
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus();
  });

  it('flips Left/Right in RTL but leaves Up/Down alone', () => {
    const onChange = vi.fn();
    const plain = [
      { id: 'one', label: 'One' },
      { id: 'two', label: 'Two' },
      { id: 'three', label: 'Three' },
    ];
    const { rerender } = render(
      <Tabs tabs={plain} activeTab="one" onChange={onChange} dir="rtl" />,
    );
    const first = screen.getByRole('tab', { name: 'One' });

    // RTL: Left is "next", Right is "previous".
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('two');
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('three');

    // Horizontal tablists ignore Up/Down entirely.
    onChange.mockClear();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(onChange).not.toHaveBeenCalled();

    // Vertical tablists use Up/Down, unflipped in RTL: Down is next, Up is previous.
    rerender(
      <Tabs tabs={plain} activeTab="one" onChange={onChange} dir="rtl" orientation="vertical" />,
    );
    const verticalFirst = screen.getByRole('tab', { name: 'One' });
    fireEvent.keyDown(verticalFirst, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith('two');
    fireEvent.keyDown(verticalFirst, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith('three');

    // Vertical tablists ignore Left/Right entirely.
    onChange.mockClear();
    fireEvent.keyDown(screen.getByRole('tab', { name: 'One' }), { key: 'ArrowLeft' });
    fireEvent.keyDown(screen.getByRole('tab', { name: 'One' }), { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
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

  it('defers selection until activation in manual mode', () => {
    const onChange = vi.fn();
    render(<Tabs tabs={tabs} activeTab="one" onChange={onChange} activationMode="manual" />);
    const one = screen.getByRole('tab', { name: 'One' });

    fireEvent.keyDown(one, { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();

    const two = screen.getByRole('tab', { name: 'Two' });
    expect(two).toHaveFocus();
    expect(two).toHaveAttribute('tabindex', '0');
    expect(one).toHaveAttribute('tabindex', '-1');
    expect(one).toHaveAttribute('aria-selected', 'true');

    // Enter/Space on a native button surface as click; fireEvent.click stands in for activation.
    fireEvent.click(two);
    expect(onChange).toHaveBeenCalledWith('two');
  });

  it('associates compound tabs and panels and exposes orientation', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Tabs activeTab="details" orientation="vertical" onChange={onChange}>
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
    expect(screen.getByText('Summary body').closest('[role="tabpanel"]')).toHaveAttribute('hidden');

    // Horizontal compound list: ArrowRight traverses and moves roving focus.
    rerender(
      <Tabs activeTab="details" onChange={onChange}>
        <TabList label="Record">
          <TabItem id="summary">Summary</TabItem>
          <TabItem id="details">Details</TabItem>
        </TabList>
        <TabPanel id="summary">Summary body</TabPanel>
        <TabPanel id="details">Details body</TabPanel>
      </Tabs>,
    );
    const summary = screen.getByRole('tab', { name: 'Summary' });
    fireEvent.keyDown(summary, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('details');
    const horizontalDetails = screen.getByRole('tab', { name: 'Details' });
    expect(horizontalDetails).toHaveFocus();
    expect(document.activeElement).toBe(horizontalDetails);
  });

  it('auto-selects the first enabled tab in uncontrolled compound usage', () => {
    const onChange = vi.fn();
    render(
      <Tabs onChange={onChange}>
        <TabList>
          <TabItem id="a" disabled>
            A
          </TabItem>
          <TabItem id="b">B</TabItem>
          <TabItem id="c">C</TabItem>
        </TabList>
        <TabPanel id="b">B body</TabPanel>
        <TabPanel id="c">C body</TabPanel>
      </Tabs>,
    );

    const b = screen.getByRole('tab', { name: 'B' });
    expect(b).toHaveAttribute('aria-selected', 'true');
    expect(b).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('B body');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(b, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('skips disabled tabs in the RTL direction', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        tabs={[
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B', disabled: true },
          { id: 'c', label: 'C' },
        ]}
        activeTab="a"
        onChange={onChange}
        dir="rtl"
      />,
    );

    // RTL ArrowLeft moves forward, so the disabled B is skipped towards C.
    fireEvent.keyDown(screen.getByRole('tab', { name: 'A' }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('only links tabs and panels that are both mounted', () => {
    render(
      <Tabs activeTab="summary">
        <TabList>
          <TabItem id="summary">Summary</TabItem>
          <TabItem id="details">Details</TabItem>
        </TabList>
        <TabPanel id="summary">Summary body</TabPanel>
        <TabPanel id="details" keepMounted={false}>
          Details body
        </TabPanel>
      </Tabs>,
    );

    const summary = screen.getByRole('tab', { name: 'Summary' });
    const details = screen.getByRole('tab', { name: 'Details' });
    const panel = screen.getByRole('tabpanel');
    expect(summary).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', summary.id);
    // The inactive panel is unmounted, so the tab must not point at it.
    expect(details).not.toHaveAttribute('aria-controls');
  });

  it('moves focus without selecting in compound manual mode until activation', () => {
    const onChange = vi.fn();
    render(
      <Tabs activationMode="manual" onChange={onChange}>
        <TabList>
          <TabItem id="summary">Summary</TabItem>
          <TabItem id="details">Details</TabItem>
        </TabList>
        <TabPanel id="summary">Summary body</TabPanel>
        <TabPanel id="details">Details body</TabPanel>
      </Tabs>,
    );

    const summary = screen.getByRole('tab', { name: 'Summary' });
    const details = screen.getByRole('tab', { name: 'Details' });
    expect(summary).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(summary, { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
    expect(details).toHaveFocus();
    expect(details).toHaveAttribute('tabindex', '0');
    expect(summary).toHaveAttribute('tabindex', '-1');
    expect(summary).toHaveAttribute('aria-selected', 'true');
    expect(details).toHaveAttribute('aria-selected', 'false');

    // Enter/Space on a native button surface as click; fireEvent.click stands in for activation.
    fireEvent.click(details);
    expect(onChange).toHaveBeenCalledWith('details');
    expect(details).toHaveAttribute('aria-selected', 'true');
    expect(summary).toHaveAttribute('aria-selected', 'false');
  });

  it('links convenience tabs to their panels when panels are provided', () => {
    render(
      <Tabs
        tabs={tabs}
        activeTab="two"
        onChange={vi.fn()}
        panels={{ one: 'One body', two: 'Two body', three: 'Three body' }}
      />,
    );

    const panels = screen.getAllByRole('tabpanel', { hidden: true });
    expect(panels).toHaveLength(tabs.length);
    tabs.forEach((tab, index) => {
      const tabElement = screen.getByRole('tab', { name: tab.label });
      const panel = panels[index];
      if (!panel) throw new Error(`Missing tab panel at index ${index}`);
      expect(tabElement).toHaveAttribute('aria-controls', panel.id);
      expect(panel).toHaveAttribute('aria-labelledby', tabElement.id);
      if (tab.id === 'two') {
        expect(panel).not.toHaveAttribute('hidden');
        expect(panel).toBeVisible();
      } else {
        expect(panel).toHaveAttribute('hidden');
      }
    });
  });

  it('starts uncontrolled convenience tabs on defaultActiveTab', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        tabs={tabs}
        defaultActiveTab="two"
        onChange={onChange}
        panels={{ one: 'One body', two: 'Two body' }}
      />,
    );

    const one = screen.getByRole('tab', { name: 'One' });
    const two = screen.getByRole('tab', { name: 'Two' });
    expect(two).toHaveAttribute('aria-selected', 'true');
    expect(two).toHaveAttribute('tabindex', '0');
    expect(one).toHaveAttribute('aria-selected', 'false');
    expect(one).toHaveAttribute('tabindex', '-1');
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveTextContent('Two body');
    expect(panel).not.toHaveAttribute('hidden');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('uses the semantic underline and segmented surfaces', () => {
    const view = render(<Tabs tabs={tabs} activeTab="one" onChange={vi.fn()} />);
    expect(screen.getByRole('tablist')).toHaveClass('border-b');
    expect(screen.getByRole('tab', { name: 'One' })).toHaveClass(
      'border-accent-500',
      'text-accent-700',
    );

    view.rerender(<Tabs tabs={tabs} activeTab="one" onChange={vi.fn()} variant="segmented" />);
    expect(screen.getByRole('tablist')).toHaveClass('rounded-control', 'bg-bg-muted', 'p-0.5');
    expect(screen.getByRole('tab', { name: 'One' })).toHaveClass(
      'rounded-md',
      'bg-bg-surface',
      'shadow-xs',
    );
  });
});

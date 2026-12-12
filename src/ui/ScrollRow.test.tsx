import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ScrollRow } from './ScrollRow';

const items = ['One', 'Two', 'Three'];

function renderRow(props: Partial<Parameters<typeof ScrollRow>[0]> = {}) {
  render(
    <ScrollRow label="Top Songs" {...props}>
      {items.map((item) => (
        <div key={item}>{item}</div>
      ))}
    </ScrollRow>,
  );
  return screen.getByRole('region', { name: 'Top Songs' });
}

function setLayout(
  element: HTMLElement,
  {
    scrollWidth,
    clientWidth,
    scrollLeft = 0,
  }: { scrollWidth: number; clientWidth: number; scrollLeft?: number },
) {
  Object.defineProperty(element, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: clientWidth });
  Object.defineProperty(element, 'scrollLeft', { configurable: true, value: scrollLeft });
  fireEvent.scroll(element);
}

describe('ScrollRow', () => {
  it('renders a labelled scrolling region with every item', () => {
    const region = renderRow();

    expect(region.tagName).toBe('SECTION');
    expect(region).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('One')).toBeInTheDocument();
    expect(screen.getByText('Three')).toBeInTheDocument();
  });

  it('shows controls and edge fades once the row overflows', () => {
    const region = renderRow();

    // Before any overflow layout, the items fit and no controls are rendered.
    expect(screen.queryByRole('button', { name: /scroll .* left/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /scroll .* right/i })).not.toBeInTheDocument();

    setLayout(region, { scrollWidth: 900, clientWidth: 300 });

    expect(screen.getByRole('button', { name: 'Scroll Top Songs right' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Scroll Top Songs left' })).toBeDisabled();
    expect(region).toHaveClass('rail-fade-forward');
  });

  it('pages in the physical direction of each control', () => {
    const region = renderRow();
    const scrollBy = vi.fn();
    Object.defineProperty(region, 'scrollBy', { configurable: true, value: scrollBy });

    setLayout(region, { scrollWidth: 900, clientWidth: 300 });
    fireEvent.click(screen.getByRole('button', { name: 'Scroll Top Songs right' }));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 240 });

    setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: 600 });
    fireEvent.click(screen.getByRole('button', { name: 'Scroll Top Songs left' }));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -240 });
  });

  it('disables the control at the end of the row', () => {
    const region = renderRow();

    setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: 600 });

    expect(screen.getByRole('button', { name: 'Scroll Top Songs right' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Scroll Top Songs left' })).toBeEnabled();
    expect(region).toHaveClass('rail-fade-back');
  });

  it('keeps the row scrollable without controls when asked', () => {
    const region = renderRow({ controls: false });

    setLayout(region, { scrollWidth: 900, clientWidth: 300 });

    expect(screen.queryByRole('button', { name: /scroll top songs/i })).not.toBeInTheDocument();
    expect(region).toHaveClass('rail-fade-forward');
  });

  it('enables both controls and fades both edges in the middle of the row', () => {
    const region = renderRow();

    setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: 300 });

    expect(screen.getByRole('button', { name: 'Scroll Top Songs left' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Scroll Top Songs right' })).toBeEnabled();
    expect(region).toHaveClass('rail-fade-both');
  });

  it('swaps control disabled states in RTL', () => {
    const region = renderRow();
    const originalGetComputedStyle = window.getComputedStyle.bind(window);
    const computedStyleSpy = vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const style = originalGetComputedStyle(element);
      if (element !== region) return style;
      return new Proxy(style, {
        get(target, property) {
          if (property === 'direction') return 'rtl';
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }) as CSSStyleDeclaration;
    });

    try {
      // At the physical start in RTL, the left ("back") control is enabled and
      // the right ("forward") control is disabled — the reverse of LTR.
      setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: 0 });
      expect(screen.getByRole('button', { name: 'Scroll Top Songs left' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Scroll Top Songs right' })).toBeDisabled();
      expect(region).toHaveClass('rail-fade-back');

      // At the physical end in RTL, the disabled states flip the other way.
      setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: 600 });
      expect(screen.getByRole('button', { name: 'Scroll Top Songs left' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Scroll Top Songs right' })).toBeEnabled();
      expect(region).toHaveClass('rail-fade-forward');
    } finally {
      computedStyleSpy.mockRestore();
    }
  });

  it('anchors overflow controls to logical edges under dir="rtl"', () => {
    render(
      <div dir="rtl">
        <ScrollRow label="Top Songs">
          {items.map((item) => (
            <div key={item}>{item}</div>
          ))}
        </ScrollRow>
      </div>,
    );
    const region = screen.getByRole('region', { name: 'Top Songs' });
    setLayout(region, { scrollWidth: 900, clientWidth: 300 });

    const back = screen.getByRole('button', { name: 'Scroll Top Songs left' });
    const forward = screen.getByRole('button', { name: 'Scroll Top Songs right' });
    expect(back).toHaveClass('start-0');
    expect(back).not.toHaveClass('left-0');
    expect(forward).toHaveClass('end-0');
    expect(forward).not.toHaveClass('right-0');
  });

  it('marks items as snap targets when snap is enabled', () => {
    const region = renderRow({ snap: true });

    expect(region).toHaveClass('snap-x', 'snap-mandatory');
    expect(screen.getByText('One').parentElement).toHaveClass('snap-start', 'shrink-0');
  });
});

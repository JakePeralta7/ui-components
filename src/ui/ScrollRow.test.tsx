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

/** jsdom has no layout, so force the computed direction of one element. */
function mockDirection(element: HTMLElement, direction: 'rtl' | 'ltr' = 'rtl') {
  const originalGetComputedStyle = window.getComputedStyle.bind(window);
  return vi.spyOn(window, 'getComputedStyle').mockImplementation((node) => {
    const style = originalGetComputedStyle(node);
    if (node !== element) return style;
    return new Proxy(style, {
      get(target, property) {
        if (property === 'direction') return direction;
        const value = Reflect.get(target, property, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    }) as CSSStyleDeclaration;
  });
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
    const computedStyleSpy = mockDirection(region);

    try {
      // At the RTL start (right edge), the end-edge control is enabled and the
      // start-edge control is disabled.
      setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: 0 });
      expect(screen.getByRole('button', { name: 'Scroll Top Songs left' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Scroll Top Songs right' })).toBeDisabled();
      expect(region).toHaveClass('rail-fade-back');

      // At the RTL end (left edge), the disabled states flip the other way.
      // Negative scrollLeft is the spec-compliant RTL model.
      setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: -600 });
      expect(screen.getByRole('button', { name: 'Scroll Top Songs left' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Scroll Top Songs right' })).toBeEnabled();
      expect(region).toHaveClass('rail-fade-forward');
    } finally {
      computedStyleSpy.mockRestore();
    }
  });

  it('drives RTL controls toward the logical edge they are anchored to', () => {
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
    const scrollBy = vi.fn();
    Object.defineProperty(region, 'scrollBy', { configurable: true, value: scrollBy });
    const computedStyleSpy = mockDirection(region);

    const controlAt = (edge: 'start-0' | 'end-0') => {
      const control = screen
        .getAllByRole('button')
        .find((button) => button.classList.contains(edge));
      if (!control) throw new Error(`expected a control anchored at ${edge}`);
      return control;
    };

    try {
      // RTL start (right edge): the start control is disabled and named for
      // the rightward motion it would perform; the end control pages left.
      setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: 0 });
      const startControl = controlAt('start-0');
      const endControl = controlAt('end-0');
      expect(startControl).toHaveAccessibleName('Scroll Top Songs right');
      expect(startControl).toBeDisabled();
      expect(endControl).toHaveAccessibleName('Scroll Top Songs left');
      expect(endControl).toBeEnabled();

      fireEvent.click(endControl);
      expect(scrollBy).toHaveBeenLastCalledWith({ left: -240 });

      // RTL end (left edge): the states flip and the start control pages back
      // toward the start with a positive delta.
      setLayout(region, { scrollWidth: 900, clientWidth: 300, scrollLeft: -600 });
      expect(startControl).toBeEnabled();
      expect(endControl).toBeDisabled();

      fireEvent.click(startControl);
      expect(scrollBy).toHaveBeenLastCalledWith({ left: 240 });
    } finally {
      computedStyleSpy.mockRestore();
    }
  });

  it('marks items as snap targets when snap is enabled', () => {
    const region = renderRow({ snap: true });

    expect(region).toHaveClass('snap-x', 'snap-mandatory');
    expect(screen.getByText('One').parentElement).toHaveClass('snap-start', 'shrink-0');
  });

  it('contains horizontal overscroll and pads snapped targets', () => {
    const region = renderRow();

    expect(region).toHaveClass('overscroll-x-contain', 'scroll-px-2');
    expect(region.parentElement).toHaveClass('min-w-0');
  });
});

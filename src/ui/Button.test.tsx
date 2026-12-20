import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, type ButtonSize, buttonVariants } from './Button';

describe('Button asChild', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('merges styles and loading state onto the child element', () => {
    render(
      <Button asChild variant="secondary" loading>
        <a href="/next">Next</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'Next' });
    expect(link).toHaveAttribute('data-variant', 'secondary');
    expect(link).toHaveAttribute('data-loading', 'true');
    expect(link).toHaveAttribute('aria-busy', 'true');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('type');
  });

  it('fires clicks when enabled but suppresses them when loading or disabled', async () => {
    const user = userEvent.setup();
    const buttonOnClick = vi.fn();
    const childOnClick = vi.fn();
    const { rerender } = render(
      <Button asChild onClick={buttonOnClick}>
        <a href="/next" onClick={childOnClick}>
          Next
        </a>
      </Button>,
    );

    await user.click(screen.getByRole('link', { name: 'Next' }));
    expect(buttonOnClick).toHaveBeenCalledTimes(1);
    expect(childOnClick).toHaveBeenCalled();
    const childCallsWhenEnabled = childOnClick.mock.calls.length;

    rerender(
      <Button asChild loading onClick={buttonOnClick}>
        <a href="/next" onClick={childOnClick}>
          Next
        </a>
      </Button>,
    );
    await user.click(screen.getByRole('link', { name: 'Next' }));
    expect(buttonOnClick).toHaveBeenCalledTimes(1);
    expect(childOnClick.mock.calls.length).toBe(childCallsWhenEnabled);

    rerender(
      <Button asChild disabled onClick={buttonOnClick}>
        <a href="/next" onClick={childOnClick}>
          Next
        </a>
      </Button>,
    );
    await user.click(screen.getByRole('link', { name: 'Next' }));
    expect(buttonOnClick).toHaveBeenCalledTimes(1);
    expect(childOnClick.mock.calls.length).toBe(childCallsWhenEnabled);
  });

  it('warns in dev when asChild drops content and stays silent when it drops nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { rerender } = render(
      <Button asChild>
        <a href="/next">Next</a>
      </Button>,
    );
    expect(warn).not.toHaveBeenCalled();

    rerender(
      <Button asChild loading startIcon={<span data-testid="icon" />}>
        <a href="/next">Next</a>
      </Button>,
    );

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/asChild/);
    expect(screen.queryByTestId('icon')).not.toBeInTheDocument();
  });

  it('forwards ref onto the asChild child element', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button asChild ref={ref}>
        <a href="/next">Next</a>
      </Button>,
    );

    const link = screen.getByRole('link', { name: 'Next' });
    expect(ref.current).toBe(link);
    expect(ref.current?.tagName).toBe('A');
  });
});

describe('Button sizes', () => {
  it('keeps the existing size semantics and adds lg', () => {
    const expected: Array<[ButtonSize, string[]]> = [
      ['xs', ['h-6', 'px-2', 'text-caption']],
      ['sm', ['h-control-sm', 'px-3', 'text-small']],
      ['md', ['h-control-md', 'px-3.5', 'text-small']],
      ['lg', ['h-control-lg', 'px-4', 'text-small']],
      ['icon', ['h-control-md', 'w-control-md', 'p-0', 'pointer-coarse:touch-target']],
    ];
    for (const [size, classes] of expected) {
      const result = buttonVariants({ size });
      for (const className of classes) {
        expect(result, `${size} should include ${className}`).toContain(className);
      }
    }
  });

  it('shares one control shell: rounded-control, medium weight, gap-2, focus ring and transition set', () => {
    const classes = buttonVariants();
    for (const className of [
      'rounded-control',
      'font-medium',
      'gap-2',
      'focus-ring',
      'duration-hover',
      'ease-standard',
      'active:translate-y-px',
      'transition-[color,background-color,border-color,box-shadow,transform]',
    ]) {
      expect(classes).toContain(className);
    }
  });

  it('renders the additive lg size', () => {
    render(<Button size="lg">Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('h-control-lg');
  });
});

describe('Button loading parity', () => {
  it('exposes data-loading and aria-busy on the native button, like asChild', () => {
    render(<Button loading>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('data-loading', 'true');
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('omits loading attributes when idle', () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).not.toHaveAttribute('data-loading');
    expect(button).not.toHaveAttribute('aria-busy');
  });

  it('sizes the spinner per button size', () => {
    const { container, rerender } = render(
      <Button size="sm" loading>
        Save
      </Button>,
    );
    expect(container.querySelector('svg.animate-spin')).toHaveAttribute('width', '14');

    rerender(
      <Button size="md" loading>
        Save
      </Button>,
    );
    expect(container.querySelector('svg.animate-spin')).toHaveAttribute('width', '16');
  });

  it('hides the spinner from assistive technology', () => {
    const { container } = render(<Button loading>Save</Button>);
    expect(container.querySelector('svg.animate-spin')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Button loading', () => {
  it('disables a native button while loading so clicks do not fire onClick', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

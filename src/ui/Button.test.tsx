import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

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

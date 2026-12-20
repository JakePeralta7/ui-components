import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it } from 'vitest';
import { TOASTER_DEFAULT_DURATION_MS, Toaster } from './sonner';

const STORAGE_KEY = 'test:sonner-theme';

afterEach(async () => {
  await act(async () => {
    toast.dismiss();
  });
  window.localStorage.removeItem(STORAGE_KEY);
  document.documentElement.classList.remove('dark');
});

async function showToast() {
  await act(async () => {
    toast('Saved');
  });
  await screen.findByText('Saved');
}

describe('sonner Toaster adapter', () => {
  it('defaults toasts to a 4000ms lifetime', () => {
    expect(TOASTER_DEFAULT_DURATION_MS).toBe(4000);
  });

  it('renders an accessible live region even with no toasts', () => {
    render(<Toaster />);
    const region = screen.getByRole('region', { name: 'Notifications alt+T' });
    expect(region).toHaveAttribute('aria-live', 'polite');
  });

  it('forwards theme, position, rich colors and close button to sonner', async () => {
    render(<Toaster theme="dark" position="top-left" richColors={false} closeButton />);
    await showToast();

    const list = document.querySelector('[data-sonner-toaster]');
    expect(list).not.toBeNull();
    expect(list).toHaveAttribute('data-sonner-theme', 'dark');
    expect(list).toHaveAttribute('data-y-position', 'top');
    expect(list).toHaveAttribute('data-x-position', 'left');

    expect(document.querySelector('[data-sonner-toast]')).toHaveAttribute(
      'data-rich-colors',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Close toast' })).toBeInTheDocument();
  });

  it('defaults to light, bottom-right, a quiet surface and no toast close button', async () => {
    render(<Toaster closeButton={false} />);
    await showToast();

    const list = document.querySelector('[data-sonner-toaster]');
    expect(list).toHaveAttribute('data-sonner-theme', 'light');
    expect(list).toHaveAttribute('data-y-position', 'bottom');
    expect(list).toHaveAttribute('data-x-position', 'right');
    expect(document.querySelector('[data-sonner-toast]')).toHaveAttribute(
      'data-rich-colors',
      'false',
    );
    expect(screen.queryByRole('button', { name: 'Close toast' })).not.toBeInTheDocument();
  });

  it('keeps rich colors available as an explicit opt-in', async () => {
    render(<Toaster richColors />);
    await showToast();

    expect(document.querySelector('[data-sonner-toast]')).toHaveAttribute(
      'data-rich-colors',
      'true',
    );
  });

  it('styles the toast surface, title, description and close control', async () => {
    render(<Toaster />);
    await act(async () => {
      toast('Saved', { description: 'All changes stored' });
    });
    await screen.findByText('Saved');

    const toastElement = document.querySelector('[data-sonner-toast]') as HTMLElement;
    expect(toastElement).toHaveClass(
      'rounded-card',
      'border',
      'border-border/70',
      'bg-bg-surface',
      'text-fg',
      'shadow-overlay',
    );
    expect(toastElement.style.getPropertyValue('--normal-bg')).toBe('hsl(var(--bg-surface))');
    expect(toastElement.style.getPropertyValue('--normal-border')).toBe(
      'hsl(var(--border-default) / 0.7)',
    );
    expect(toastElement.style.getPropertyValue('--border-radius')).toBe('var(--token-radius-card)');
    expect(toastElement.style.boxShadow).toBe('var(--token-shadow-overlay)');

    expect(screen.getByText('Saved')).toHaveClass('text-small', 'font-medium');
    expect(screen.getByText('All changes stored')).toHaveClass('text-caption', 'text-fg-muted');
    expect(screen.getByRole('button', { name: 'Close toast' })).toHaveClass(
      'group',
      'text-fg-subtle',
    );
  });

  it('carries tone with an icon and a rail instead of tinting the whole toast', async () => {
    render(<Toaster />);
    await act(async () => {
      toast.success('Saved');
      toast.error('Failed');
    });
    await screen.findByText('Saved');
    await screen.findByText('Failed');

    const success = screen.getByText('Saved').closest('[data-sonner-toast]');
    expect(success).toHaveClass('toast-rail-success');
    expect(success?.querySelector('[data-icon] svg')).toHaveClass('text-success-600');

    const failure = screen.getByText('Failed').closest('[data-sonner-toast]');
    expect(failure).toHaveClass('toast-rail-danger');
    expect(failure?.querySelector('[data-icon] svg')).toHaveClass('text-danger-600');
    expect(failure).toHaveAttribute('data-rich-colors', 'false');
  });

  it('follows the stored theme preference through useIsDark', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark');
    render(<Toaster storageKey={STORAGE_KEY} />);
    await showToast();
    expect(document.querySelector('[data-sonner-toaster]')).toHaveAttribute(
      'data-sonner-theme',
      'dark',
    );
  });
});

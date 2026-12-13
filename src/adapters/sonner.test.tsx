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

  it('defaults to light, bottom-right, rich colors and no toast close button', async () => {
    render(<Toaster closeButton={false} />);
    await showToast();

    const list = document.querySelector('[data-sonner-toaster]');
    expect(list).toHaveAttribute('data-sonner-theme', 'light');
    expect(list).toHaveAttribute('data-y-position', 'bottom');
    expect(list).toHaveAttribute('data-x-position', 'right');
    expect(document.querySelector('[data-sonner-toast]')).toHaveAttribute(
      'data-rich-colors',
      'true',
    );
    expect(screen.queryByRole('button', { name: 'Close toast' })).not.toBeInTheDocument();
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

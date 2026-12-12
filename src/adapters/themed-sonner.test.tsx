import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemedToaster } from './themed-sonner';

afterEach(async () => {
  await act(async () => {
    toast.dismiss();
  });
});

describe('ThemedToaster', () => {
  it('forwards props to the sonner toaster', async () => {
    render(<ThemedToaster theme="dark" position="top-center" />);
    await act(async () => {
      toast('Saved');
    });
    await screen.findByText('Saved');

    const list = document.querySelector('[data-sonner-toaster]');
    expect(list).not.toBeNull();
    expect(list).toHaveAttribute('data-sonner-theme', 'dark');
    expect(list).toHaveAttribute('data-y-position', 'top');
    expect(list).toHaveAttribute('data-x-position', 'center');
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useTheme } from './useTheme';

const STORAGE_KEY = 'test:ui-theme';

function ThemeProbe() {
  const { theme, isDark, toggleTheme } = useTheme({ storageKey: STORAGE_KEY });
  return (
    <>
      <span data-testid="theme">{`${theme}:${isDark}`}</span>
      <button onClick={toggleTheme}>toggle</button>
    </>
  );
}

afterEach(() => {
  window.localStorage.removeItem(STORAGE_KEY);
  document.documentElement.classList.remove('dark');
});

describe('useTheme', () => {
  it('reads a configurable storage key and applies the dark class', () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark');
    render(<ThemeProbe />);
    expect(screen.getByTestId('theme')).toHaveTextContent('dark:true');
    expect(document.documentElement).toHaveClass('dark');
    fireEvent.click(screen.getByText('toggle'));
    expect(screen.getByTestId('theme')).toHaveTextContent('light:false');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('light');
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { Home, Settings } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { UiRouterProvider } from '../router';
import { AppLayout } from './AppLayout';
import { Nav } from './Nav';

const items = [
  { path: '/home', label: 'Home', icon: Home },
  { path: '/settings', label: 'Settings', icon: Settings },
];

describe('app chrome pathnames', () => {
  it('uses the AppLayout currentPath override for active navigation', () => {
    render(
      <AppLayout items={items} currentPath="/settings" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('lets Nav pathname override the provider pathname', () => {
    render(
      <UiRouterProvider pathname="/settings">
        <Nav items={items} pathname="/home" onNavigate={vi.fn()} />
      </UiRouterProvider>,
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  });

  it('routes sidebar and palette navigation through the same callback', () => {
    const onNavigate = vi.fn();
    const paletteItems = [
      { to: '/palette', label: 'Palette target', icon: Home },
    ];
    render(
      <AppLayout items={items} currentPath="/home" onNavigate={onNavigate} paletteItems={paletteItems}>
        <p>page body</p>
      </AppLayout>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(onNavigate).toHaveBeenCalledWith('/settings');

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    fireEvent.mouseDown(screen.getByText('Palette target'));
    expect(onNavigate).toHaveBeenCalledWith('/palette');
  });

  it('resets the main scroll container when the pathname changes', () => {
    const view = render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    const main = screen.getByRole('main');
    main.scrollTop = 120;
    view.rerender(
      <AppLayout items={items} currentPath="/settings" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    expect(main.scrollTop).toBe(0);
  });
});

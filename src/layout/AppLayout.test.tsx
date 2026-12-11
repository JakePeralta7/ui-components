import { fireEvent, render, screen } from '@testing-library/react';
import { House, Settings } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { UiRouterProvider } from '../router';
import { AppLayout } from './AppLayout';
import { Nav } from './Nav';

const items = [
  { path: '/home', label: 'Home', icon: House },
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

  it('expands a grouped item when a child path has a different prefix', () => {
    render(
      <UiRouterProvider pathname="/users">
        <Nav
          items={[
            {
              path: '/workspaces',
              label: 'Access',
              icon: House,
              sub: [{ path: '/users', label: 'Users' }],
            },
          ]}
          onNavigate={vi.fn()}
        />
      </UiRouterProvider>,
    );
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Access' })).toHaveAttribute('aria-current', 'page');
  });

  it('routes internal footer links through the layout callback', () => {
    const onNavigate = vi.fn();
    render(
      <AppLayout
        items={items}
        currentPath="/docs"
        onNavigate={onNavigate}
        footerLinks={[{ href: '/docs', label: 'Docs', internal: true, icon: <House /> }]}
      >
        <p>page body</p>
      </AppLayout>,
    );
    const docs = screen.getByRole('link', { name: 'Docs' });
    expect(docs).toHaveAttribute('aria-current', 'page');
    fireEvent.click(docs);
    expect(onNavigate).toHaveBeenCalledWith('/docs');
  });

  it('keeps external footer links as new-tab anchors', () => {
    render(
      <AppLayout
        items={items}
        currentPath="/home"
        onNavigate={vi.fn()}
        footerLinks={[{ href: 'https://example.com/docs', label: 'External docs' }]}
      >
        <p>page body</p>
      </AppLayout>,
    );
    expect(screen.getByRole('link', { name: 'External docs' })).toHaveAttribute('target', '_blank');
  });

  it('routes sidebar and palette navigation through the same callback', () => {
    const onNavigate = vi.fn();
    const paletteItems = [
      { to: '/palette', label: 'Palette target', icon: House },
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

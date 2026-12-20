import { fireEvent, render, screen } from '@testing-library/react';
import { House, Settings } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type RouterAdapter, UiRouterProvider } from '../router';
import { DEFAULT_NAV_STORAGE_KEY, Nav, type NavProps } from './Nav';

const items = [
  { path: '/home', label: 'Home', icon: House },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const STORAGE_KEY = 'test:nav-sidebar';

function renderNav(props: Partial<NavProps> = {}) {
  const adapter: RouterAdapter = {
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
    navigate: vi.fn(),
  };
  return render(
    <UiRouterProvider adapter={adapter} pathname="/home">
      <Nav items={items} title="Console" {...props} />
    </UiRouterProvider>,
  );
}

afterEach(() => {
  window.localStorage.removeItem(STORAGE_KEY);
  window.localStorage.removeItem(DEFAULT_NAV_STORAGE_KEY);
});

describe('Nav', () => {
  it('collapses the sidebar, hides the wordmark and keeps links accessible', () => {
    renderNav();
    const aside = document.querySelector('aside');
    expect(aside).toHaveClass('w-60');
    expect(screen.getByText('Console')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));

    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(aside).toHaveClass('w-16');
    expect(screen.queryByText('Console')).not.toBeInTheDocument();
    // The label moves into sr-only text, so the link keeps its accessible name.
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(aside).toHaveClass('w-60');
    expect(screen.getByText('Console')).toBeInTheDocument();
  });

  it('persists the collapsed state under a custom storage key', () => {
    window.localStorage.setItem(STORAGE_KEY, '1');
    renderNav({ storageKey: STORAGE_KEY });

    expect(document.querySelector('aside')).toHaveClass('w-16');
    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('0');

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('1');
  });

  it('reads the exported default storage key', () => {
    window.localStorage.setItem(DEFAULT_NAV_STORAGE_KEY, '1');
    renderNav();
    expect(document.querySelector('aside')).toHaveClass('w-16');
  });

  it('opens and closes the mobile drawer from the menu button', () => {
    renderNav();
    const menu = screen.getByRole('button', { name: 'Open menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(menu);

    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
  });

  it('renders grouped navigation with the compact active item treatment', () => {
    renderNav({
      items: [
        { path: '/home', label: 'Home', icon: House, group: 'Workspace' },
        { path: '/settings', label: 'Settings', icon: Settings, group: 'Workspace' },
        { path: '/more', label: 'More', icon: House, group: 'Other' },
      ],
    });

    expect(screen.getByText('Workspace')).toBeInTheDocument();
    expect(screen.getByText('Other')).toBeInTheDocument();
    const home = screen.getByRole('link', { name: 'Home' });
    expect(home).toHaveAttribute('aria-current', 'page');
    expect(home).toHaveClass('h-8', 'text-small', 'bg-accent-50', 'font-medium');

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.queryByText('Workspace')).not.toBeInTheDocument();
  });

  it('renders the brand header as a blurred chrome bar', () => {
    renderNav();
    const header = document.querySelector('aside')?.firstElementChild;

    expect(header).toHaveClass('h-16', 'bg-bg-app/80', 'backdrop-blur-md', 'border-b');
  });
});

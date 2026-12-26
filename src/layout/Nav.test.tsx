import { fireEvent, render, screen } from '@testing-library/react';
import { House, Settings } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type RouterAdapter, UiRouterProvider } from '../router';
import {
  DEFAULT_NAV_GROUP_STORAGE_KEY,
  DEFAULT_NAV_STORAGE_KEY,
  Nav,
  type NavGroup,
  type NavProps,
} from './Nav';

const items = [
  { path: '/home', label: 'Home', icon: House },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const groups: NavGroup[] = [
  {
    id: 'work',
    label: 'Work',
    items: [
      { path: '/home', label: 'Home', icon: House },
      { path: '/my-tasks', label: 'My Tasks', icon: Settings },
    ],
  },
  {
    id: 'planning',
    label: 'Planning',
    items: [{ path: '/goals', label: 'Goals', icon: House }],
  },
];

const STORAGE_KEY = 'test:nav-sidebar';
const GROUP_STORAGE_KEY = 'test:nav-groups';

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
  window.localStorage.removeItem(GROUP_STORAGE_KEY);
  window.localStorage.removeItem(DEFAULT_NAV_GROUP_STORAGE_KEY);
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

  it('persists the collapsed state under a custom or the default storage key', () => {
    window.localStorage.setItem(STORAGE_KEY, '1');
    const view = renderNav({ storageKey: STORAGE_KEY });

    expect(document.querySelector('aside')).toHaveClass('w-16');
    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('0');

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('1');

    view.unmount();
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
});

describe('Nav collapsible groups', () => {
  it('renders disclosure buttons that expand the active group and toggle', () => {
    renderNav({ items: [], groups, groupStorageKey: GROUP_STORAGE_KEY });

    const workToggle = screen.getByRole('button', { name: 'Work section' });
    const planningToggle = screen.getByRole('button', { name: 'Planning section' });
    expect(workToggle).toHaveAttribute('aria-expanded', 'true');
    expect(planningToggle).toHaveAttribute('aria-expanded', 'false');

    const workPanelId = workToggle.getAttribute('aria-controls');
    expect(workPanelId).toBeTruthy();
    expect(document.getElementById(workPanelId ?? '')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(workToggle);
    expect(workToggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(workPanelId ?? '')).toHaveAttribute('hidden');

    fireEvent.click(planningToggle);
    expect(planningToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Goals' })).toBeInTheDocument();
  });

  it('persists expanded group state under groupStorageKey', () => {
    const view = renderNav({ items: [], groups, groupStorageKey: GROUP_STORAGE_KEY });
    fireEvent.click(screen.getByRole('button', { name: 'Planning section' }));
    expect(JSON.parse(window.localStorage.getItem(GROUP_STORAGE_KEY) ?? '[]')).toEqual([
      'planning',
      'work',
    ]);
    view.unmount();

    renderNav({ items: [], groups, groupStorageKey: GROUP_STORAGE_KEY });
    expect(screen.getByRole('button', { name: 'Planning section' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('auto-expands the active group for the current pathname', () => {
    renderNav({
      items: [],
      groups,
      pathname: '/goals',
      groupStorageKey: GROUP_STORAGE_KEY,
    });
    expect(screen.getByRole('button', { name: 'Planning section' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Work section' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows collapsed group items without group toggles', () => {
    renderNav({ items: [], groups, groupStorageKey: GROUP_STORAGE_KEY });
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));

    expect(screen.queryByRole('button', { name: 'Work section' })).not.toBeInTheDocument();
    expect(screen.queryByText('Work')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Goals' })).toBeInTheDocument();
  });

  it('scopes disclosure ids per rendered sidebar copy', () => {
    renderNav({ items: [], groups, groupStorageKey: GROUP_STORAGE_KEY });
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

    const toggles = screen.getAllByRole('button', { name: 'Work section' });
    expect(toggles).toHaveLength(2);
    const ids = toggles.map((toggle) => toggle.getAttribute('aria-controls'));
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) {
      expect(document.getElementById(id ?? '')).toBeInTheDocument();
    }
  });

  it('defers pruning stored groups while groupExpansionReady is false', () => {
    window.localStorage.setItem(GROUP_STORAGE_KEY, JSON.stringify(['administration']));
    const view = renderNav({
      items: [],
      groups,
      groupStorageKey: GROUP_STORAGE_KEY,
      groupExpansionReady: false,
    });
    expect(window.localStorage.getItem(GROUP_STORAGE_KEY)).toBe(JSON.stringify(['administration']));

    view.rerender(
      <UiRouterProvider
        adapter={{
          Link: ({ to, children, ...rest }) => (
            <a href={to} {...rest}>
              {children}
            </a>
          ),
          navigate: vi.fn(),
        }}
        pathname="/home"
      >
        <Nav items={[]} groups={groups} groupStorageKey={GROUP_STORAGE_KEY} groupExpansionReady />
      </UiRouterProvider>,
    );
    expect(JSON.parse(window.localStorage.getItem(GROUP_STORAGE_KEY) ?? '[]')).toEqual(['work']);
  });
});

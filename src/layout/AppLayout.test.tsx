import { fireEvent, render, screen } from '@testing-library/react';
import { House, Settings } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ReactRouterUiProvider } from '../adapters/react-router';
import { UiRouterProvider, useUiNavigate } from '../router';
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
    const paletteItems = [{ to: '/palette', label: 'Palette target', icon: House }];
    render(
      <AppLayout
        items={items}
        currentPath="/home"
        onNavigate={onNavigate}
        paletteItems={paletteItems}
      >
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

  it('derives palette entries from nav items when paletteItems is omitted', () => {
    const onNavigate = vi.fn();
    render(
      <AppLayout
        items={[
          { path: '/home', label: 'Home', icon: House },
          {
            path: '/workspaces',
            label: 'Access',
            icon: House,
            sub: [
              { path: '/users', label: 'Users' },
              { path: '/teams', label: 'Teams', icon: Settings },
            ],
          },
        ]}
        currentPath="/home"
        onNavigate={onNavigate}
      >
        <p>page body</p>
      </AppLayout>,
    );
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(3);
    expect(options.map((option) => option.textContent)).toEqual([
      'Home',
      'Access→Users',
      'Access→Teams',
    ]);
    fireEvent.mouseDown(screen.getByRole('option', { name: /Users/ }));
    expect(onNavigate).toHaveBeenCalledWith('/users');
  });

  it('does not open the palette with Ctrl+K while typing in an input or textarea', () => {
    render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()}>
        <input aria-label="Page search" />
        <textarea aria-label="Page notes" />
      </AppLayout>,
    );
    fireEvent.keyDown(screen.getByLabelText('Page search'), { key: 'k', ctrlKey: true });
    expect(screen.queryByLabelText('Search commands')).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByLabelText('Page notes'), { key: 'k', ctrlKey: true });
    expect(screen.queryByLabelText('Search commands')).not.toBeInTheDocument();

    // Control: the same shortcut outside a form field still opens the palette.
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(screen.getByLabelText('Search commands')).toBeInTheDocument();
  });

  it('shows no palette trigger by default', () => {
    render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    expect(screen.queryByRole('button', { name: /Search/ })).not.toBeInTheDocument();
  });

  it('renders a palette trigger with the shortcut hint when showCommandPaletteTrigger is set', () => {
    render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()} showCommandPaletteTrigger>
        <p>page body</p>
      </AppLayout>,
    );

    const trigger = screen.getByRole('button', { name: /Search/ });
    expect(screen.getByText('⌘K')).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.getByLabelText('Search commands')).toBeInTheDocument();
  });

  it('renders the header slot in the same row as the palette trigger, not stacked below it', () => {
    render(
      <AppLayout
        items={items}
        currentPath="/home"
        onNavigate={vi.fn()}
        showCommandPaletteTrigger
        header={<button type="button">Toggle theme</button>}
      >
        <p>page body</p>
      </AppLayout>,
    );

    const toggle = screen.getByRole('button', { name: 'Toggle theme' });
    const trigger = screen.getByRole('button', { name: /Search/ });
    expect(toggle.parentElement).toBe(trigger.parentElement);
  });

  it('renders a skip link targeting main and a live navigation announcement', () => {
    render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    const announcement = screen.getByRole('status');
    expect(announcement).toHaveAttribute('aria-live', 'polite');
    expect(announcement).toHaveAttribute('aria-atomic', 'true');
    expect(announcement).toHaveTextContent('Navigated to /home');
  });

  it('propagates aria-current through ReactRouterUiProvider on real navigation', () => {
    function NavigateProbe() {
      const navigate = useUiNavigate();
      return (
        <button type="button" onClick={() => navigate('/settings')}>
          go-settings
        </button>
      );
    }
    render(
      <MemoryRouter initialEntries={['/home']}>
        <ReactRouterUiProvider>
          <AppLayout items={items}>
            <NavigateProbe />
          </AppLayout>
        </ReactRouterUiProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveAttribute('aria-current');

    fireEvent.click(screen.getByText('go-settings'));
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('does not reset the main scroll container when resetScrollOnNavigate is false', () => {
    const view = render(
      <AppLayout
        items={items}
        currentPath="/home"
        onNavigate={vi.fn()}
        resetScrollOnNavigate={false}
      >
        <p>page body</p>
      </AppLayout>,
    );
    const main = screen.getByRole('main');
    main.scrollTop = 120;
    view.rerender(
      <AppLayout
        items={items}
        currentPath="/settings"
        onNavigate={vi.fn()}
        resetScrollOnNavigate={false}
      >
        <p>page body</p>
      </AppLayout>,
    );
    expect(main.scrollTop).toBe(120);
  });

  it('hides the nav on a path listed in hideNavOn', () => {
    const view = render(
      <AppLayout
        items={items}
        currentPath="/settings"
        onNavigate={vi.fn()}
        hideNavOn={['/settings']}
      >
        <p>page body</p>
      </AppLayout>,
    );
    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByText('page body')).toBeInTheDocument();

    view.rerender(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()} hideNavOn={['/settings']}>
        <p>page body</p>
      </AppLayout>,
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  });
});

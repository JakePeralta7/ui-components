import { act, fireEvent, render, screen } from '@testing-library/react';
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

  it('renders a unified header aligned with the sidebar header and no detached padding strip', () => {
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

    const main = screen.getByRole('main');
    const mainHeader = main.querySelector('header');
    const sidebarHeader = document.querySelector('aside')?.firstElementChild;
    expect(mainHeader).not.toBeNull();
    expect(sidebarHeader).not.toBeNull();
    for (const headerEl of [mainHeader, sidebarHeader]) {
      expect(headerEl).toHaveClass(
        'h-16',
        'border-b',
        'border-border/60',
        'bg-bg-app/80',
        'backdrop-blur-md',
      );
    }
    expect(mainHeader).not.toHaveClass('pt-3');
    // The unified header leads the main column, with content starting below it.
    expect(main.firstElementChild).toBe(mainHeader);
    // Mobile menu offset stays on the main scroll container.
    expect(main).toHaveClass('pt-12', 'sm:pt-0');
    expect(mainHeader).toContainElement(screen.getByRole('button', { name: 'Toggle theme' }));
    expect(mainHeader).toContainElement(screen.getByRole('button', { name: /Search/ }));
  });

  it('omits the unified header when neither header content nor the palette trigger is provided', () => {
    render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    expect(screen.getByRole('main').querySelector('header')).not.toBeInTheDocument();
    expect(screen.getByText('page body')).toBeInTheDocument();
  });

  it('supports a custom palette through the shared trigger and a single Ctrl+K handler', () => {
    render(
      <AppLayout
        items={items}
        currentPath="/home"
        onNavigate={vi.fn()}
        showCommandPaletteTrigger
        paletteItems={[{ to: '/built-in', label: 'Built-in only', icon: House }]}
        renderPalette={({ open, onClose }) =>
          open ? (
            <div role="dialog" aria-label="Task search">
              <button type="button" onClick={onClose}>
                Close tasks
              </button>
            </div>
          ) : null
        }
      >
        <p>page body</p>
      </AppLayout>,
    );

    expect(screen.queryByRole('dialog', { name: 'Task search' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Search/ }));
    expect(screen.getByRole('dialog', { name: 'Task search' })).toBeInTheDocument();
    // The built-in static palette is not rendered when a custom one is supplied.
    expect(screen.queryByLabelText('Search commands')).not.toBeInTheDocument();

    // One Ctrl+K listener owns toggling: open -> closed -> open, no double toggle.
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog', { name: 'Task search' })).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: 'Task search' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close tasks' }));
    expect(screen.queryByRole('dialog', { name: 'Task search' })).not.toBeInTheDocument();
  });

  it('renders collapsible groups and uses them for derived palette entries', () => {
    const onNavigate = vi.fn();
    render(
      <AppLayout
        groups={[
          {
            id: 'work',
            label: 'Work',
            items: [{ path: '/home', label: 'Home', icon: House }],
          },
          {
            id: 'planning',
            label: 'Planning',
            items: [{ path: '/goals', label: 'Goals', icon: Settings }],
          },
        ]}
        currentPath="/goals"
        onNavigate={onNavigate}
      >
        <p>page body</p>
      </AppLayout>,
    );

    expect(screen.getByRole('button', { name: 'Planning section' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Work section' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('aria-current', 'page');

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['Work→Home', 'Planning→Goals']);
    fireEvent.mouseDown(screen.getByRole('option', { name: /Goals/ }));
    expect(onNavigate).toHaveBeenCalledWith('/goals');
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

  it('mounts the shared Konami bomb easter egg without interfering with Ctrl+K', async () => {
    const { container } = render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelector('.ui-konami-overlay')).toBeNull();

    for (const key of [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'b',
      'a',
    ]) {
      fireEvent.keyDown(document, { key });
    }
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelector('.ui-konami-overlay')).not.toBeNull();
    expect(container.querySelectorAll('.ui-konami-overlay')).toHaveLength(1);

    // The easter egg listener ignores modified chords, so the palette shortcut still works.
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(screen.getByLabelText('Search commands')).toBeInTheDocument();
  });

  it('opts out of the Konami bomb with konamiBomb={false} and mounts one instance by default', async () => {
    const keys = [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'b',
      'a',
    ];
    const view = render(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()} konamiBomb={false}>
        <p>page body</p>
      </AppLayout>,
    );
    for (const key of keys) fireEvent.keyDown(document, { key });
    expect(view.container.querySelector('.ui-konami-overlay')).toBeNull();

    view.rerender(
      <AppLayout items={items} currentPath="/home" onNavigate={vi.fn()}>
        <p>page body</p>
      </AppLayout>,
    );
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    await act(async () => {
      await Promise.resolve();
    });
    for (const key of keys) fireEvent.keyDown(document, { key });
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(view.container.querySelectorAll('.ui-konami-overlay')).toHaveLength(1);
  });
});

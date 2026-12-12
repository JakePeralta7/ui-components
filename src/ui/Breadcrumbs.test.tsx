import { render, screen } from '@testing-library/react';
import { House } from 'lucide-react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { type RouterAdapter, UiRouterProvider } from '../router';
import { Breadcrumbs } from './Breadcrumbs';

const adapter: RouterAdapter = {
  Link: ({ to, children, ...rest }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  navigate: () => {},
};

function renderTrail(ui: ReactNode) {
  return render(
    <UiRouterProvider adapter={adapter} pathname="/docs/page">
      {ui}
    </UiRouterProvider>,
  );
}

describe('Breadcrumbs', () => {
  it('renders internal, external and current crumbs with a labelled nav landmark', () => {
    renderTrail(
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Docs', href: 'https://example.com/docs' },
          { label: 'Page' },
        ]}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(nav).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute(
      'href',
      'https://example.com/docs',
    );

    expect(screen.getByText('Page').parentElement).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Home')).not.toHaveAttribute('aria-current');
  });

  it('supports a custom label, className and crumb icons', () => {
    renderTrail(
      <Breadcrumbs
        label="Case trail"
        className="px-2"
        items={[{ label: 'Workspace', to: '/workspace', icon: <House data-testid="crumb-icon" /> }]}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Case trail' });
    expect(nav).toHaveClass('px-2', 'text-small');
    expect(screen.getByTestId('crumb-icon')).toBeInTheDocument();
  });

  it('keeps every crumb when labels repeat', () => {
    renderTrail(
      <Breadcrumbs
        items={[
          { label: 'Folder', to: '/folder' },
          { label: 'Folder', to: '/folder/2' },
        ]}
      />,
    );

    expect(screen.getAllByText('Folder')).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'Folder' })[0]).toHaveAttribute('href', '/folder');
  });
});

import { render, screen } from '@testing-library/react';
import { House } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { PageLayout } from './PageLayout';

describe('PageLayout', () => {
  it('renders page chrome: breadcrumbs, icon, title, subtitle, actions and children', () => {
    const { container } = render(
      <PageLayout
        title="Workspaces"
        subtitle="Manage access"
        icon={<House data-testid="page-icon" />}
        breadcrumbs={<span>Home / Workspaces</span>}
        actions={<button type="button">New workspace</button>}
      >
        <p>Page body</p>
      </PageLayout>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Workspaces' })).toBeInTheDocument();
    expect(screen.getByText('Manage access')).toBeInTheDocument();
    expect(screen.getByTestId('page-icon')).toBeInTheDocument();
    expect(screen.getByText('Home / Workspaces')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New workspace' })).toBeInTheDocument();
    expect(screen.getByText('Page body')).toBeInTheDocument();
    // Default `lg` width is applied to both the header and the content column.
    expect(container.querySelectorAll('.max-w-7xl')).toHaveLength(2);
  });

  it('omits optional chrome when not provided', () => {
    render(
      <PageLayout title="Empty page">
        <p>Only content</p>
      </PageLayout>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Empty page' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('Home / Workspaces')).not.toBeInTheDocument();
  });

  it('maps the maxWidth prop to the content column width', () => {
    const { container, rerender } = render(
      <PageLayout title="Narrow" maxWidth="md">
        <p>Body</p>
      </PageLayout>,
    );
    expect(container.querySelectorAll('.max-w-3xl')).toHaveLength(2);
    expect(container.querySelector('.max-w-7xl')).toBeNull();

    rerender(
      <PageLayout title="Wide" maxWidth="xl">
        <p>Body</p>
      </PageLayout>,
    );
    expect(container.querySelectorAll('.max-w-screen-2xl')).toHaveLength(2);
    expect(container.querySelector('.max-w-3xl')).toBeNull();
  });
});

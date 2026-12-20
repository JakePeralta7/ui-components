import { fireEvent, render, screen } from '@testing-library/react';
import { House } from 'lucide-react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { type RouterAdapter, UiRouterProvider } from '../router';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { PageHeader } from './PageHeader';
import { SectionCard } from './SectionCard';
import { Skeleton } from './Skeleton';
import { StatCard } from './StatCard';

const adapter: RouterAdapter = {
  Link: ({ to, children, ...rest }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  navigate: () => {},
};

function renderWithRouter(ui: ReactNode) {
  return render(
    <UiRouterProvider adapter={adapter} pathname="/">
      {ui}
    </UiRouterProvider>,
  );
}

describe('presentational primitives', () => {
  it('renders SectionCard content', () => {
    render(
      <SectionCard icon={<span>★</span>} title="Overview" description="Summary of the case">
        <p>Body</p>
      </SectionCard>,
    );

    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Summary of the case')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('renders StatCard value, children fallback, hint and icon', () => {
    const { rerender } = renderWithRouter(
      <StatCard
        label="Requests"
        value="1,204"
        hint="Last 24h"
        icon={<House data-testid="stat-icon" />}
      />,
    );

    expect(screen.getByText('Requests')).toBeInTheDocument();
    expect(screen.getByText('1,204')).toBeInTheDocument();
    expect(screen.getByText('Last 24h')).toBeInTheDocument();
    expect(screen.getByTestId('stat-icon')).toBeInTheDocument();

    rerender(
      <UiRouterProvider adapter={adapter} pathname="/">
        <StatCard label="Requests">42</StatCard>
      </UiRouterProvider>,
    );
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('renders StatCard loading and error states without a link', () => {
    const onRetry = vi.fn();
    const { rerender } = renderWithRouter(<StatCard label="Requests" to="/requests" loading />);

    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    rerender(
      <UiRouterProvider adapter={adapter} pathname="/">
        <StatCard label="Requests" to="/requests" error="boom" onRetry={onRetry} />
      </UiRouterProvider>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Requests');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('links StatCard when `to` is set and the card has loaded', () => {
    renderWithRouter(<StatCard label="Requests" value="9" to="/requests" />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/requests');
    expect(link).toHaveTextContent('Requests');
    expect(link).toHaveTextContent('9');
  });

  it('renders PageHeader with a configurable heading level and id', () => {
    const { rerender } = render(
      <PageHeader
        title="Section"
        description="Details"
        actions={<button type="button">Act</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Section' })).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Act' })).toBeInTheDocument();

    rerender(<PageHeader as="h1" id="page-title" title="Page" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Page' })).toHaveAttribute(
      'id',
      'page-title',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders Skeleton placeholder counts, height and className', () => {
    const { container, rerender } = render(<Skeleton />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass('space-y-4');
    expect(root.firstElementChild).toHaveClass('shimmer');
    // One header bar plus two default lines.
    expect(root.children).toHaveLength(3);

    rerender(<Skeleton lines={0} height="h-4" className="px-2" />);
    const compact = container.firstElementChild as HTMLElement;
    expect(compact).toHaveClass('px-2');
    expect(compact.children).toHaveLength(1);
    expect(compact.firstElementChild).toHaveClass('h-4');
  });

  it('has no serious or critical axe violations', async () => {
    renderWithRouter(
      <>
        <SectionCard icon={<House />} title="Overview" description="Summary">
          <p>Body</p>
        </SectionCard>
        <StatCard label="Requests" value="12" />
        <PageHeader title="Section" description="Details" />
        <Skeleton lines={1} />
      </>,
    );
    await expectNoSeriousAxeViolations(document.body);
  });
});

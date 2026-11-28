import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useUiRouter } from '../router';
import { cn } from '../lib/cn';

export interface BreadcrumbItem {
  label: ReactNode;
  /** Internal route; rendered with the active router adapter's Link. */
  to?: string;
  /** External URL; rendered as a raw anchor. */
  href?: string;
  icon?: ReactNode;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  label?: string;
}

/** Optional page-chrome trail for PageLayout and custom page shells. */
export function Breadcrumbs({ items, className = '', label = 'Breadcrumb' }: BreadcrumbsProps) {
  const { Link } = useUiRouter();

  return (
    <nav aria-label={label} className={cn('flex flex-wrap items-center gap-1 text-small', className)}>
      {items.map((item, index) => {
        const content = (
          <>
            {item.icon ? <span className="shrink-0">{item.icon}</span> : null}
            <span>{item.label}</span>
          </>
        );
        const last = index === items.length - 1;
        return (
          <span key={`${index}-${typeof item.label === 'string' ? item.label : 'crumb'}`}>
            {index > 0 ? (
              <ChevronRight className="mx-1 inline h-3.5 w-3.5 text-fg-subtle" aria-hidden />
            ) : null}
            {item.to ? (
              <Link to={item.to} className="focus-ring rounded-sm text-fg-muted hover:text-fg">
                {content}
              </Link>
            ) : item.href ? (
              <a
                href={item.href}
                className="focus-ring rounded-sm text-fg-muted hover:text-fg"
              >
                {content}
              </a>
            ) : (
              <span aria-current={last ? 'page' : undefined} className="text-fg-muted">
                {content}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

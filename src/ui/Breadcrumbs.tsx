import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useUiRouter } from '../router';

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
  // Derive stable keys from each crumb's identity (route, href or text label)
  // and disambiguate repeated identities by occurrence instead of position.
  const occurrences = new Map<string, number>();
  const entries = items.map((item, index) => {
    const base = item.to ?? item.href ?? (typeof item.label === 'string' ? item.label : 'crumb');
    const seen = occurrences.get(base) ?? 0;
    occurrences.set(base, seen + 1);
    return {
      item,
      key: seen === 0 ? base : `${base}#${seen}`,
      last: index === items.length - 1,
    };
  });

  return (
    <nav
      aria-label={label}
      className={cn('flex flex-wrap items-center gap-1 text-small', className)}
    >
      {entries.map(({ item, key, last }, index) => {
        const content = (
          <>
            {item.icon ? <span className="shrink-0">{item.icon}</span> : null}
            <span>{item.label}</span>
          </>
        );
        return (
          <span key={key}>
            {index > 0 ? (
              <ChevronRight className="mx-1 inline h-3.5 w-3.5 text-fg-subtle" aria-hidden />
            ) : null}
            {item.to ? (
              <Link to={item.to} className="focus-ring rounded-sm text-fg-muted hover:text-fg">
                {content}
              </Link>
            ) : item.href ? (
              <a href={item.href} className="focus-ring rounded-sm text-fg-muted hover:text-fg">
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

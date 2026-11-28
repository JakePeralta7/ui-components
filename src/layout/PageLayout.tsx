import type { ReactNode } from 'react';

export interface PageLayoutProps {
  title: string;
  icon?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Optional breadcrumb trail rendered above the title. */
  breadcrumbs?: ReactNode;
  /** `lg` (max-w-7xl) is the default; use `xl` for wide tables. */
  maxWidth?: 'md' | 'lg' | 'xl';
  children: ReactNode;
}

const maxWidthStyles = {
  md: 'max-w-3xl',
  lg: 'max-w-7xl',
  xl: 'max-w-screen-2xl',
};

/**
 * The single page shell: one per screen. Use PageHeader only for sections
 * inside a PageLayout. Page chrome lives in a bordered, roomy header.
 */
export function PageLayout({
  title,
  icon,
  subtitle,
  actions,
  breadcrumbs,
  maxWidth = 'lg',
  children,
}: PageLayoutProps) {
  const width = maxWidthStyles[maxWidth];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b border-border bg-bg-surface">
        <div className={`${width} mx-auto p-6 lg:p-8`}>
          {breadcrumbs ? <div className="mb-3">{breadcrumbs}</div> : null}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {icon}
              <div className="min-w-0">
                <h1 className="text-page-title truncate text-fg">{title}</h1>
                {subtitle ? <p className="text-small text-fg-muted">{subtitle}</p> : null}
              </div>
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
          </div>
        </div>
      </div>
      <div className={`${width} mx-auto w-full flex-1 p-6 lg:p-8`}>{children}</div>
    </div>
  );
}

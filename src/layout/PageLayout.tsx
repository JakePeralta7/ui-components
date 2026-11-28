import type { ReactNode } from 'react';

export interface PageLayoutProps {
  title: string;
  icon?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  maxWidth?: 'md' | 'lg';
  children: ReactNode;
}

const maxWidthStyles = {
  md: 'max-w-3xl',
  lg: 'max-w-7xl',
};

export function PageLayout({
  title,
  icon,
  subtitle,
  actions,
  maxWidth = 'lg',
  children,
}: PageLayoutProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b border-border bg-bg-surface">
        <div className={`${maxWidthStyles[maxWidth]} mx-auto px-6 pb-4 pt-6 lg:px-8`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {icon}
              <div className="min-w-0">
                <h1 className="truncate text-3xl font-bold text-fg">{title}</h1>
                {subtitle ? <p className="text-sm text-fg-muted">{subtitle}</p> : null}
              </div>
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
          </div>
        </div>
      </div>
      <div className={`${maxWidthStyles[maxWidth]} mx-auto w-full flex-1 p-6 lg:p-8`}>
        {children}
      </div>
    </div>
  );
}

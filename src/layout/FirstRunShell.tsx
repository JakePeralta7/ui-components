import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

export interface FirstRunShellProps {
  /** Short app name shown in the brand row (page variant only). */
  appName: string;
  /** Card heading. */
  title: string;
  /**
   * Decorative icon. In the page variant it sits in the brand row; in the
   * embedded variant it sits next to the card heading. It is never rendered twice.
   */
  icon?: ReactNode;
  /** Footer metadata: version, support link, etc. */
  footerMeta?: ReactNode;
  /**
   * - `page`: full-page centered layout with brand row and page background.
   * - `embedded`: only the card shell — no page background or brand row.
   *   Use inside an existing settings page.
   */
  variant?: 'page' | 'embedded';
  /**
   * Heading level for the card title. Defaults to `page` → 1, `embedded` → 2,
   * so an embedded shell inside a host page (which already supplies an `h1`)
   * does not duplicate the top-level heading.
   */
  headingLevel?: 1 | 2;
  /**
   * Slot for the error summary region, rendered between the card heading
   * and the body. Pass `<ErrorSummary>` from this package, or any node.
   */
  errorRegion?: ReactNode;
  children: ReactNode;
}

/**
 * First-run / setup shell shared by every app's first-access flow. The shell
 * owns presentation only: pages keep their own form state and server calls.
 */
export function FirstRunShell({
  appName,
  title,
  icon,
  footerMeta,
  variant = 'page',
  headingLevel,
  errorRegion,
  children,
}: FirstRunShellProps) {
  const Heading = `h${headingLevel ?? (variant === 'embedded' ? 2 : 1)}` as 'h1' | 'h2';
  const card = (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-border px-6 py-5">
        <div className="flex min-w-0 items-center gap-3">
          {variant === 'embedded' && icon ? (
            <span className="shrink-0 text-fg-muted" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <Heading className="text-page-title text-fg">{title}</Heading>
        </div>
      </div>

      {errorRegion ? <div className="px-6 pt-6">{errorRegion}</div> : null}

      <div className="px-6 py-6">{children}</div>

      {footerMeta ? (
        <div className="border-t border-border px-6 py-4">
          <div className="text-xs text-fg-faint">{footerMeta}</div>
        </div>
      ) : null}
    </Card>
  );

  if (variant === 'embedded') {
    return card;
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg-app">
      <header className="shrink-0 border-b border-border bg-bg-surface px-6 py-4">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          {icon ? (
            <span className="shrink-0 text-fg-muted" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <span className="text-sm font-semibold text-fg">{appName}</span>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-lg">{card}</div>
      </main>
    </div>
  );
}

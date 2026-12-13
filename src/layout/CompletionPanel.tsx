import type { ReactNode, Ref } from 'react';
import { Button } from '../ui/Button';

export interface CompletionSummaryItem {
  label: string;
  /** Display value. When `masked` is true the raw value is never rendered. */
  value: string;
  masked?: boolean;
}

export interface CompletionPanelProps {
  title: string;
  description?: ReactNode;
  summaryItems?: CompletionSummaryItem[];
  ctaLabel: string;
  onCta: () => void;
  ctaBusy?: boolean;
  /** React 19 ref-as-prop: forwarded to the heading element, so a wizard→completion transition can move focus to it. */
  ref?: Ref<HTMLHeadingElement>;
}

const MASKED = '••••••••';

/**
 * Shown after a first-run flow completes: heading, optional masked summary
 * of what was configured, and one primary call to action ("Open {app}").
 */
export function CompletionPanel({
  title,
  description,
  summaryItems,
  ctaLabel,
  onCta,
  ctaBusy = false,
  ref,
}: CompletionPanelProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2
          ref={ref}
          tabIndex={-1}
          className="text-section-title text-fg outline-none" /* ui-token-allow: outline-none */
        >
          {title}
        </h2>
        {description ? <p className="mt-1 text-sm text-fg-muted">{description}</p> : null}
      </div>

      {summaryItems && summaryItems.length > 0 ? (
        <dl className="divide-y divide-border rounded-lg border border-border bg-bg-surface">
          {summaryItems.map((item) => (
            <div key={item.label} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <dt className="text-sm font-medium text-fg-muted">{item.label}</dt>
              <dd className="text-sm text-fg">
                {item.masked ? (
                  <>
                    <span aria-hidden="true">{MASKED}</span>
                    <span className="sr-only">hidden</span>
                  </>
                ) : (
                  item.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <Button type="button" onClick={onCta} loading={ctaBusy} className="w-full">
        {ctaLabel}
      </Button>
    </div>
  );
}

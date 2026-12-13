import { type ReactNode, useEffect, useRef } from 'react';
import { Button } from '../ui/Button';

export type SetupStepStatus = 'pending' | 'active' | 'complete' | 'error';

export interface SetupWizardStep {
  id: string;
  label: string;
  /** Explicit status overrides the derived position-based status. */
  status?: SetupStepStatus;
}

export interface SetupWizardPrimaryAction {
  label: string;
  busy?: boolean;
  busyLabel?: string;
  /** Disables the primary button without the busy state (e.g. no server selected yet). */
  disabled?: boolean;
}

export interface SetupWizardProps {
  /** Ordered steps for the indicator. The indicator is status-only, never clickable. */
  steps: SetupWizardStep[];
  /** Id of the currently active step. */
  currentStepId: string;
  /** Fires when the primary button is activated. Validation lives with the page. */
  onContinue: () => void;
  /** Renders a Back button except on the first step, when provided. */
  onBack?: () => void;
  /** Renders a Skip button when provided. */
  onSkip?: () => void;
  /** Primary button configuration. */
  primaryAction: SetupWizardPrimaryAction;
  children: ReactNode;
}

const statusClassName: Record<SetupStepStatus, string> = {
  complete: 'bg-accent-500 text-accent-fg',
  active: 'bg-accent-500 text-accent-fg ring-2 ring-accent-500',
  error: 'bg-danger-500 text-danger-fg',
  pending: 'bg-bg-muted text-fg-muted',
};

const statusText: Record<SetupStepStatus, string> = {
  complete: '(complete)',
  active: '',
  error: '(error)',
  pending: '',
};

/**
 * Controlled multi-step wizard shell. Renders the step indicator, navigation,
 * and moves focus to the current step's heading whenever `currentStepId`
 * changes (initial mount is left alone so page load focus is not stolen).
 *
 * "Step n of x" is shown only when there is more than one step and the
 * current step is found in `steps`.
 */
export function SetupWizard({
  steps,
  currentStepId,
  onContinue,
  onBack,
  onSkip,
  primaryAction,
  children,
}: SetupWizardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isFirstRenderRef = useRef(true);

  const currentIndex = steps.findIndex((step) => step.id === currentStepId);
  const isFirst = currentIndex <= 0;
  const showIndicator = steps.length > 1;

  // biome-ignore lint/correctness/useExhaustiveDependencies: currentStepId is the intentional trigger; the effect body reads the DOM, not the prop value.
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    const heading =
      containerRef.current?.querySelector<HTMLElement>('[data-setup-step-heading="true"]') ??
      containerRef.current?.querySelector<HTMLElement>('h2');
    heading?.focus();
  }, [currentStepId]);

  return (
    <div ref={containerRef}>
      {showIndicator ? (
        <nav aria-label="Setup steps" className="mb-6">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {steps.map((step, index) => {
              const isCurrent = step.id === currentStepId;
              const status: SetupStepStatus =
                step.status ??
                (isCurrent ? 'active' : index < currentIndex ? 'complete' : 'pending');
              return (
                <li
                  key={step.id}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="flex items-center gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${statusClassName[status]}`}
                  >
                    {status === 'complete' ? '✓' : status === 'error' ? '!' : index + 1}
                  </span>
                  <span
                    className={`text-sm ${isCurrent ? 'font-medium text-fg' : 'text-fg-muted'}`}
                  >
                    {step.label}
                    {statusText[status] ? ` ${statusText[status]}` : ''}
                  </span>
                  {index < steps.length - 1 ? (
                    <span className="mx-1 text-fg-faint" aria-hidden="true">
                      ›
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
          {currentIndex >= 0 ? (
            <p className="mt-1 text-xs text-fg-faint">
              Step {currentIndex + 1} of {steps.length}
            </p>
          ) : null}
        </nav>
      ) : null}

      <div>{children}</div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <div>
          {!isFirst && onBack ? (
            <Button
              type="button"
              variant="secondary"
              onClick={onBack}
              disabled={primaryAction.busy}
            >
              Back
            </Button>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          {onSkip ? (
            <Button type="button" variant="ghost" onClick={onSkip} disabled={primaryAction.busy}>
              Skip
            </Button>
          ) : null}
          <Button
            type="button"
            onClick={onContinue}
            disabled={primaryAction.disabled}
            loading={primaryAction.busy ?? false}
            aria-busy={primaryAction.busy || undefined}
          >
            {primaryAction.busy && primaryAction.busyLabel
              ? primaryAction.busyLabel
              : primaryAction.label}
          </Button>
        </div>
      </div>
    </div>
  );
}

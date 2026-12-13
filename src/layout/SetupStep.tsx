import type { ReactNode, Ref } from 'react';

export interface SetupStepProps {
  /** Step heading. Receives focus when this step becomes current in a wizard. */
  heading: string;
  /** Optional introductory copy rendered below the heading. */
  intro?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** React 19 ref-as-prop: forwarded to the heading element. */
  ref?: Ref<HTMLHeadingElement>;
}

/**
 * Wraps one wizard step's content with its heading and optional intro.
 * The heading carries `tabIndex={-1}` and a data marker so `SetupWizard`
 * can move focus to it on step change.
 */
export function SetupStep({ heading, intro, children, className = '', ref }: SetupStepProps) {
  return (
    <div className={className}>
      <h2
        ref={ref}
        data-setup-step-heading="true"
        tabIndex={-1}
        className="mb-1 text-section-title text-fg outline-none" /* ui-token-allow: outline-none */
      >
        {heading}
      </h2>
      {intro ? <p className="mb-4 text-sm text-fg-muted">{intro}</p> : null}
      {children}
    </div>
  );
}

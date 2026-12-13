import { render, screen } from '@testing-library/react';
import { FlaskConical } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { FirstRunShell } from './FirstRunShell';

function icon() {
  return <FlaskConical data-testid="shell-icon" size={20} />;
}

describe('FirstRunShell page variant', () => {
  it('renders brand row, title, error region, body and footer', async () => {
    const { container } = render(
      <FirstRunShell
        appName="Plogger"
        title="Set up your workspace"
        icon={icon()}
        footerMeta={<span>ui-components v0.3.0</span>}
        errorRegion={<p role="alert">Something went wrong</p>}
      >
        <p>Form body</p>
      </FirstRunShell>,
    );

    expect(screen.getByText('Plogger')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Set up your workspace' }),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId('shell-icon')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByText('Form body')).toBeInTheDocument();
    expect(screen.getByText('ui-components v0.3.0')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain('bg-bg-app');
    expect(container.firstElementChild?.className).toContain('min-h-screen');

    await expectNoSeriousAxeViolations(document.body);
  });

  it('omits the error region and footer when not provided', () => {
    render(
      <FirstRunShell appName="Plogger" title="Set up your workspace">
        <p>Form body</p>
      </FirstRunShell>,
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('ui-components v0.3.0')).not.toBeInTheDocument();
  });
});

describe('FirstRunShell embedded variant', () => {
  it('renders only the card: no page background, brand row, or main landmark', () => {
    const { container } = render(
      <FirstRunShell
        appName="Plogger"
        title="Set up your workspace"
        icon={icon()}
        variant="embedded"
      >
        <p>Form body</p>
      </FirstRunShell>,
    );

    expect(screen.queryByText('Plogger')).not.toBeInTheDocument();
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('shell-icon')).toHaveLength(1);
    // Heading outline: embedded defaults to h2 so the host page's h1 stays the only h1.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Set up your workspace' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByText('Form body')).toBeInTheDocument();
    expect(container.firstElementChild?.className).not.toContain('min-h-screen');
    expect(container.firstElementChild?.className).not.toContain('bg-bg-app');
  });

  it('honours an explicit headingLevel override', () => {
    const { rerender } = render(
      <FirstRunShell appName="Plogger" title="Set up your workspace" variant="embedded">
        <p>Form body</p>
      </FirstRunShell>,
    );
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();

    rerender(
      <FirstRunShell
        appName="Plogger"
        title="Set up your workspace"
        variant="embedded"
        headingLevel={1}
      >
        <p>Form body</p>
      </FirstRunShell>,
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Set up your workspace' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });
});

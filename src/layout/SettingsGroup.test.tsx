import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { SettingsGroup } from './SettingsGroup';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SettingsGroup', () => {
  it('renders an accessible disclosure card with the default h3 heading', async () => {
    const { container } = render(
      <SettingsGroup
        id="tuning"
        title="Tuning"
        description="Rarely changed limits."
        summary="2 unsaved"
        badges={<span>Advanced</span>}
      >
        <label htmlFor="limit">Limit</label>
        <input id="limit" />
      </SettingsGroup>,
    );

    const toggle = screen.getByRole('button', { name: 'Tuning' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'tuning-panel');
    expect(screen.getByRole('heading', { level: 3, name: 'Tuning' })).toBeInTheDocument();
    expect(screen.getByText('Rarely changed limits.')).toBeInTheDocument();
    expect(screen.getByText('2 unsaved')).toBeInTheDocument();
    expect(screen.getByText('Advanced')).toBeInTheDocument();
    expect(document.getElementById('tuning-panel')).toHaveAttribute('hidden');
    expect(container.querySelector('section')).toHaveAttribute('id', 'tuning');
    expect(container.querySelector('section')).toHaveClass('rounded-card');
    await expectNoSeriousAxeViolations(container);
  });

  it('toggles uncontrolled expansion and reports every change', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <SettingsGroup id="group" title="Group" onOpenChange={onOpenChange}>
        <p>Group body</p>
      </SettingsGroup>,
    );

    await user.click(screen.getByRole('button', { name: 'Group' }));
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Group body')).toBeVisible();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);

    await user.click(screen.getByRole('button', { name: 'Group' }));
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Group body')).not.toBeVisible();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('toggles with Enter and Space from the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <SettingsGroup id="group" title="Group">
        <p>Group body</p>
      </SettingsGroup>,
    );

    await user.tab();
    const toggle = screen.getByRole('button', { name: 'Group' });
    expect(toggle).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
  it('supports defaultOpen plus the headingLevel and region overrides', async () => {
    const { container } = render(
      <SettingsGroup id="group" title="Group" headingLevel={2} region defaultOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Group' })).toBeInTheDocument();
    // The section is itself a named region landmark; the panel opts in separately.
    const panel = document.getElementById('group-panel');
    expect(panel).toHaveAttribute('role', 'region');
    expect(panel).toHaveAttribute('aria-labelledby', 'group-toggle');
    expect(panel).toBeVisible();
    await expectNoSeriousAxeViolations(container);
  });

  it('auto-opens on forceOpen but lets a manual collapse win while it stays set', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <SettingsGroup id="group" title="Group">
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'false');

    rerender(
      <SettingsGroup id="group" title="Group" forceOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    const toggle = screen.getByRole('button', { name: 'Group' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // The automatic reason still holds, but the manual choice wins (EAB-121).
    rerender(
      <SettingsGroup id="group" title="Group" forceOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'false');

    rerender(
      <SettingsGroup id="group" title="Group">
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'false');

    await user.click(screen.getByRole('button', { name: 'Group' }));
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('treats controlled open as the manual choice over forceOpen', () => {
    render(
      <SettingsGroup id="group" title="Group" open={false} forceOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps defaultOpen when forceOpen clears without a manual choice', () => {
    const { rerender } = render(
      <SettingsGroup id="group" title="Group" defaultOpen forceOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    rerender(
      <SettingsGroup id="group" title="Group" defaultOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('honours controlled open state and reports requested changes', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <SettingsGroup id="group" title="Group" open={false} onOpenChange={onOpenChange}>
        <p>Group body</p>
      </SettingsGroup>,
    );

    await user.click(screen.getByRole('button', { name: 'Group' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'false');

    rerender(
      <SettingsGroup id="group" title="Group" open onOpenChange={onOpenChange}>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('warns once only when both open and defaultOpen are supplied', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { rerender } = render(
      <SettingsGroup id="group" title="Group" defaultOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(warn).not.toHaveBeenCalled();

    rerender(
      <SettingsGroup id="group" title="Group" open>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(warn).not.toHaveBeenCalled();

    rerender(
      <SettingsGroup id="group" title="Group" open defaultOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('both supplied'));

    rerender(
      <SettingsGroup id="group" title="Group" open defaultOpen>
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('keeps the panel mounted and hidden by default, or unmounts it with keepMounted={false}', () => {
    const { rerender } = render(
      <SettingsGroup id="group" title="Group">
        <input aria-label="Field" />
      </SettingsGroup>,
    );
    expect(screen.getByLabelText('Field')).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Group' })).toHaveAttribute(
      'aria-controls',
      'group-panel',
    );

    rerender(
      <SettingsGroup id="group" title="Group" keepMounted={false}>
        <input aria-label="Field" />
      </SettingsGroup>,
    );
    expect(screen.queryByLabelText('Field')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Group' })).not.toHaveAttribute('aria-controls');
  });

  it('keeps mounted panel content out of the tab order while collapsed', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SettingsGroup id="group" title="Group">
          <input aria-label="Field" />
        </SettingsGroup>
        <button type="button">Outside</button>
      </>,
    );

    await user.tab();
    expect(screen.getByRole('button', { name: 'Group' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Group' }));
    await user.tab();
    expect(screen.getByLabelText('Field')).toHaveFocus();
  });

  it('returns focus to the toggle when a collapse hides the focused content', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <SettingsGroup id="group" title="Group" open>
        <input aria-label="Field" />
      </SettingsGroup>,
    );

    await user.click(screen.getByLabelText('Field'));
    expect(screen.getByLabelText('Field')).toHaveFocus();

    rerender(
      <SettingsGroup id="group" title="Group" open={false}>
        <input aria-label="Field" />
      </SettingsGroup>,
    );
    expect(screen.getByRole('button', { name: 'Group' })).toHaveFocus();
  });

  it('does not steal focus when the user already moved it outside the panel', async () => {
    const user = userEvent.setup();
    const view = (open: boolean) => (
      <>
        <SettingsGroup id="group" title="Group" open={open}>
          <input aria-label="Field" />
        </SettingsGroup>
        <button type="button">Outside</button>
      </>
    );
    const { rerender } = render(view(true));

    await user.click(screen.getByLabelText('Field'));
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    rerender(view(false));

    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
  });

  it('drops the card frame for the plain variant', () => {
    const { container } = render(
      <SettingsGroup id="group" title="Group" variant="plain">
        <p>Group body</p>
      </SettingsGroup>,
    );
    expect(container.querySelector('section')).not.toHaveClass('rounded-card');
  });
});

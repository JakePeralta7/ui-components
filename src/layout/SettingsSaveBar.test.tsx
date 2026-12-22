import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoSeriousAxeViolations } from '../test/axe';
import { SettingsSaveBar } from './SettingsSaveBar';

describe('SettingsSaveBar', () => {
  it('renders a labelled, sticky action group with the summary', async () => {
    const { container } = render(
      <SettingsSaveBar
        dirty
        saveLabel="Save changes"
        discardLabel="Discard changes"
        summary="3 unsaved changes"
      />,
    );

    const group = screen.getByRole('group', { name: 'Settings actions' });
    expect(group).toHaveClass('sticky', 'bottom-0', 'z-sticky', 'pb-safe');
    expect(screen.getByText('3 unsaved changes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('button', { name: 'Save changes' })).toHaveClass('w-full', 'sm:w-auto');
    await expectNoSeriousAxeViolations(container);
  });

  it('submits the surrounding form when onSave is omitted', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <SettingsSaveBar dirty saveLabel="Save" discardLabel="Discard" />
      </form>,
    );

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('calls the supplied save, discard and discard-all handlers', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    const onDiscardAll = vi.fn();
    render(
      <SettingsSaveBar
        dirty
        saveLabel="Save"
        discardLabel="Discard"
        discardAllLabel="Reset everything"
        onSave={onSave}
        onDiscard={onDiscard}
        onDiscardAll={onDiscardAll}
      />,
    );

    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toHaveAttribute('type', 'button');
    await user.click(save);
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    await user.click(screen.getByRole('button', { name: 'Reset everything' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(onDiscardAll).toHaveBeenCalledTimes(1);
  });

  it('uses the contract default labels and disables Discard without a handler', () => {
    render(<SettingsSaveBar dirty />);

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Discard' })).toBeDisabled();
  });

  it('renders Discard all only when its handler is supplied', () => {
    const { rerender } = render(<SettingsSaveBar dirty saveLabel="Save" discardLabel="Discard" />);
    expect(screen.queryByRole('button', { name: 'Discard all' })).not.toBeInTheDocument();

    rerender(
      <SettingsSaveBar dirty saveLabel="Save" discardLabel="Discard" onDiscardAll={() => {}} />,
    );
    expect(screen.getByRole('button', { name: 'Discard all' })).toBeInTheDocument();
  });

  it('disables actions when clean, saving or explicitly disabled', () => {
    const { rerender } = render(
      <SettingsSaveBar dirty={false} saveLabel="Save" discardLabel="Discard" />,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Discard' })).toBeDisabled();

    rerender(
      <SettingsSaveBar
        dirty
        saving
        saveLabel="Save"
        discardLabel="Discard"
        onSave={() => {}}
        onDiscard={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Discard' })).toBeDisabled();

    rerender(
      <SettingsSaveBar
        dirty
        disabled
        saveLabel="Save"
        discardLabel="Discard"
        onSave={() => {}}
        onDiscard={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Discard' })).toBeDisabled();
  });

  it('renders inline when sticky is disabled and shows children beside the summary', () => {
    render(
      <SettingsSaveBar
        dirty
        sticky={false}
        saveLabel="Save"
        discardLabel="Discard"
        summary="2 unsaved"
      >
        <p>Restart pending</p>
      </SettingsSaveBar>,
    );

    expect(screen.getByRole('group', { name: 'Settings actions' })).not.toHaveClass('sticky');
    expect(screen.getByText('Restart pending')).toBeInTheDocument();
  });
});

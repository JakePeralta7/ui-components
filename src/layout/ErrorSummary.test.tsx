import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ErrorSummary,
  errorDocumentTitle,
  fieldErrorsToSummaryItems,
  useErrorDocumentTitle,
} from './ErrorSummary';

afterEach(() => {
  document.title = '';
});

describe('errorDocumentTitle helper', () => {
  it('prefixes a plain title with "Error:"', () => {
    expect(errorDocumentTitle('Set up Plogger')).toBe('Error: Set up Plogger');
  });

  it('is idempotent and trims whitespace', () => {
    expect(errorDocumentTitle('Error: Set up Plogger')).toBe('Error: Set up Plogger');
    expect(errorDocumentTitle('  Set up Plogger  ')).toBe('Error: Set up Plogger');
  });

  it('falls back to a bare "Error" for an empty title', () => {
    expect(errorDocumentTitle('')).toBe('Error');
    expect(errorDocumentTitle('   ')).toBe('Error');
  });
});

describe('ErrorSummary', () => {
  it('renders nothing when there are no errors', () => {
    render(<ErrorSummary errors={[]} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('lists problems with a pluralised heading and links to fields', () => {
    render(
      <>
        <input id="password" aria-label="Password" />
        <ErrorSummary
          errors={[
            { fieldId: 'password', message: 'Password must be at least 15 characters' },
            { message: 'Setup failed, try again' },
          ]}
        />
      </>,
    );

    expect(
      screen.getByRole('heading', { name: 'Please fix the following problems' }),
    ).toBeInTheDocument();
    const fieldLink = screen.getByRole('link', {
      name: 'Password must be at least 15 characters',
    });
    expect(fieldLink).toHaveAttribute('href', '#password');
    expect(screen.getByText('Setup failed, try again')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('uses the singular heading for one problem', () => {
    render(<ErrorSummary errors={[{ message: 'Token is invalid' }]} />);
    expect(
      screen.getByRole('heading', { name: 'Please fix the following problem' }),
    ).toBeInTheDocument();
  });

  it('moves focus to the summary when errors appear', () => {
    const { rerender } = render(<ErrorSummary errors={[]} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    rerender(<ErrorSummary errors={[{ message: 'Token is invalid' }]} />);

    expect(screen.getByRole('alert')).toHaveFocus();
  });

  it('does not steal focus when mounted with errors already present', () => {
    render(
      <>
        <input id="password" aria-label="Password" />
        <ErrorSummary errors={[{ message: 'Token is invalid' }]} />
      </>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('alert')).not.toHaveFocus();
    expect(screen.getByLabelText('Password')).not.toHaveFocus();
  });

  it('keeps focus in a field when another error clears while editing', async () => {
    const user = userEvent.setup();
    const summary = (errors: Array<{ fieldId?: string; message: string }>) => (
      <>
        <input id="password" aria-label="Password" />
        <ErrorSummary errors={errors} />
      </>
    );
    const { rerender } = render(
      summary([
        { fieldId: 'password', message: 'Password is too short' },
        { message: 'Token is invalid' },
      ]),
    );

    await user.click(screen.getByRole('link', { name: 'Password is too short' }));
    expect(screen.getByLabelText('Password')).toHaveFocus();

    // Editing the field clears its own error (Ampy3-style onChange clearing);
    // the summary must not yank focus back.
    rerender(summary([{ message: 'Token is invalid' }]));

    expect(screen.getByLabelText('Password')).toHaveFocus();
    expect(screen.queryByRole('link', { name: 'Password is too short' })).not.toBeInTheDocument();
    expect(screen.getByText('Token is invalid')).toBeInTheDocument();
  });

  it('focuses the linked field when an error item is activated', async () => {
    const user = userEvent.setup();
    render(
      <>
        <input id="password" aria-label="Password" />
        <ErrorSummary errors={[{ fieldId: 'password', message: 'Password is too short' }]} />
      </>,
    );

    await user.click(screen.getByRole('link', { name: 'Password is too short' }));
    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('prefixes the document title while errors are present and restores it after', () => {
    document.title = 'Set up Plogger';
    const { rerender } = render(
      <ErrorSummary errors={[{ message: 'Token is invalid' }]} documentTitle="Set up Plogger" />,
    );
    expect(document.title).toBe('Error: Set up Plogger');

    rerender(<ErrorSummary errors={[]} documentTitle="Set up Plogger" />);
    expect(document.title).toBe('Set up Plogger');
  });
});

describe('fieldErrorsToSummaryItems', () => {
  it('joins array messages, trims, drops empty values and collapses repeats', () => {
    expect(
      fieldErrorsToSummaryItems({
        email: ['Enter a valid address', '  ', 'Enter a valid address', 'Required'],
        name: '   ',
        note: null,
        other: undefined,
        empty: [],
      }),
    ).toEqual([{ message: 'Enter a valid address Required' }]);
  });

  it('returns an empty list when nothing carries a message', () => {
    expect(fieldErrorsToSummaryItems({})).toEqual([]);
    expect(fieldErrorsToSummaryItems({ a: '', b: [], c: null, d: undefined })).toEqual([]);
  });

  it('orders by the supplied order first and then by object order', () => {
    expect(
      fieldErrorsToSummaryItems({ a: 'A', b: 'B', c: 'C' }, { order: ['c', 'missing', 'a', 'c'] }),
    ).toEqual([{ message: 'C' }, { message: 'A' }, { message: 'B' }]);
  });

  it('links known fields, prefixes labels and leaves unknown fields unlinked', () => {
    const items = fieldErrorsToSummaryItems(
      { email: 'Bad', code: 'Wrong' },
      {
        fieldIdByName: { email: 'email-input' },
        labelByName: { email: 'Email', code: ' Code ' },
      },
    );

    expect(items).toEqual([
      { fieldId: 'email-input', message: 'Email: Bad' },
      { message: 'Code: Wrong' },
    ]);
    expect(items[1]).not.toHaveProperty('fieldId');
  });

  it('de-duplicates identical unlinked messages but keeps linked fields apart', () => {
    expect(fieldErrorsToSummaryItems({ a: 'Same', b: 'Same' })).toEqual([{ message: 'Same' }]);
    expect(
      fieldErrorsToSummaryItems(
        { a: 'Same', b: 'Same' },
        { fieldIdByName: { a: 'field-a', b: 'field-b' } },
      ),
    ).toEqual([
      { fieldId: 'field-a', message: 'Same' },
      { fieldId: 'field-b', message: 'Same' },
    ]);
  });
});
function HookHarness({ active }: { active: boolean }) {
  useErrorDocumentTitle('Set up Plogger', active);
  return null;
}

describe('useErrorDocumentTitle', () => {
  it('sets and restores the prefixed title with the active flag', () => {
    document.title = 'Set up Plogger';
    const { rerender } = render(<HookHarness active={false} />);
    expect(document.title).toBe('Set up Plogger');

    rerender(<HookHarness active />);
    expect(document.title).toBe('Error: Set up Plogger');

    rerender(<HookHarness active={false} />);
    expect(document.title).toBe('Set up Plogger');
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type Control, useForm, useFormState } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ErrorSummary } from '../layout/ErrorSummary';
import {
  applyServerFieldErrors,
  formErrorsToSummaryItems,
  RhfField,
  RhfSelectField,
  RhfTextareaField,
  RhfTextField,
  rhfFieldId,
  zodResolver,
} from './index';

const schema = z.object({
  title: z.string().min(3, 'Title is too short'),
  status: z.string(),
  endpoint: z.string().min(1, 'Endpoint is required'),
  notes: z.string(),
});
type FormValues = z.infer<typeof schema>;

const defaultValues: FormValues = {
  title: '',
  status: 'ready',
  endpoint: 'https://example.com',
  notes: '',
};

function BasicForm({ onValid }: { onValid: (values: FormValues) => void }) {
  const methods = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });
  return (
    <form onSubmit={methods.handleSubmit(onValid)} noValidate>
      <RhfTextField
        name="title"
        control={methods.control}
        label="Title"
        hint="Shown in lists"
        placeholder="Title"
      />
      <RhfSelectField
        name="status"
        control={methods.control}
        label="Status"
        options={[
          { value: 'ready', label: 'Ready' },
          { value: 'done', label: 'Done' },
        ]}
      />
      <RhfTextareaField name="notes" control={methods.control} label="Notes" rows={2} />
      <button type="submit">Save</button>
    </form>
  );
}

function SummaryForm() {
  const methods = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });
  const { errors } = useFormState({ control: methods.control });
  const items = formErrorsToSummaryItems(errors);
  return (
    <form onSubmit={methods.handleSubmit(() => {})} noValidate>
      <ErrorSummary errors={items} />
      <RhfTextField name="title" control={methods.control} label="Title" />
      <button type="submit">Save</button>
    </form>
  );
}

interface ServerState {
  fail: boolean;
  lastFirstField: string | null;
}

function ServerForm({
  serverState,
  onValid,
}: {
  serverState: ServerState;
  onValid: (values: FormValues) => void;
}) {
  const methods = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { ...defaultValues, title: 'Taken title' },
  });
  const submit = (values: FormValues) => {
    if (serverState.fail) {
      serverState.lastFirstField = applyServerFieldErrors(
        methods,
        {
          endpoint: ['Endpoint unreachable', 'Endpoint malformed'],
          title: 'Title is taken',
        },
        { order: ['title', 'endpoint'] },
      );
      return;
    }
    onValid(values);
  };
  return (
    <form onSubmit={methods.handleSubmit(submit)} noValidate>
      <RhfTextField name="title" control={methods.control} label="Title" />
      <RhfTextField name="endpoint" control={methods.control} label="Endpoint" />
      <button type="submit">Save</button>
    </form>
  );
}

function NativeForm() {
  const methods = useForm<{ code: string }>({
    resolver: zodResolver(z.object({ code: z.string().min(2, 'Code needs 2+ characters') })),
    defaultValues: { code: '' },
  });
  return (
    <form onSubmit={methods.handleSubmit(() => {})} noValidate>
      <RhfField name="code" control={methods.control} label="Code" hint="Two letters">
        {(api) => (
          <input
            id={api.id}
            name={api.name}
            value={api.value}
            onChange={api.onChange}
            onBlur={api.onBlur}
            ref={api.ref}
            aria-invalid={api.invalid || undefined}
            aria-describedby={api.describedBy}
            placeholder="AB"
          />
        )}
      </RhfField>
      <button type="submit">Save code</button>
    </form>
  );
}

/** Compile-time inference proof: field names and values follow the form's generics without casts. */
function RhfInferenceProbe({ control }: { control: Control<FormValues> }) {
  return (
    <>
      <RhfField name="title" control={control} label="Title">
        {(api) => {
          const titleValue: string = api.value;
          return <input id={api.id} value={titleValue} readOnly />;
        }}
      </RhfField>
      <RhfTextField name="status" control={control} label="Status" />
      {/* @ts-expect-error "bogus" is not a field of FormValues */}
      <RhfTextField name="bogus" control={control} label="Bogus" />
    </>
  );
}

function RhfInferenceProbeHarness() {
  const methods = useForm<FormValues>({ defaultValues });
  return <RhfInferenceProbe control={methods.control} />;
}

describe('Rhf*Field controls', () => {
  it('renders the inference probe form (compile-time proof above)', () => {
    render(<RhfInferenceProbeHarness />);
    expect(screen.getByLabelText('Title', { exact: true })).toBeInTheDocument();
  });

  it('submits controlled text, select, and textarea values', async () => {
    const user = userEvent.setup();
    const onValid = vi.fn();
    render(<BasicForm onValid={onValid} />);

    await user.type(screen.getByLabelText('Title'), 'Hello');
    await user.selectOptions(screen.getByLabelText('Status'), 'done');
    await user.type(screen.getByLabelText('Notes'), 'hi');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1));
    // handleSubmit passes (values, event, methods); assert the values argument.
    expect(onValid.mock.calls[0]?.[0]).toEqual({
      title: 'Hello',
      status: 'done',
      endpoint: 'https://example.com',
      notes: 'hi',
    });
  });

  it('keeps clean aria before any error', () => {
    render(<BasicForm onValid={() => {}} />);

    const title = screen.getByLabelText('Title', { exact: true });
    expect(title).toHaveAttribute('aria-invalid', 'false');
    expect(title).toHaveAttribute('aria-describedby', 'title-description');
    expect(screen.queryByText('Title is too short')).not.toBeInTheDocument();
  });

  it('renders a zod error in the Field slot with aria wiring and focuses the field', async () => {
    const user = userEvent.setup();
    const onValid = vi.fn();
    render(<BasicForm onValid={onValid} />);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    const error = await screen.findByText('Title is too short');
    expect(error).toHaveAttribute('id', 'title-error');
    const title = screen.getByLabelText('Title', { exact: true });
    expect(title).toHaveAttribute('aria-invalid', 'true');
    expect(title).toHaveAttribute('aria-describedby', 'title-description title-error');
    await waitFor(() => expect(title).toHaveFocus());
    expect(onValid).not.toHaveBeenCalled();
  });

  it('wires a native control through the RhfField render prop', async () => {
    const user = userEvent.setup();
    render(<NativeForm />);

    await user.click(screen.getByRole('button', { name: 'Save code' }));

    expect(await screen.findByText('Code needs 2+ characters')).toHaveAttribute('id', 'code-error');
    const code = screen.getByLabelText('Code', { exact: true });
    expect(code).toHaveAttribute('aria-invalid', 'true');
    expect(code).toHaveAttribute('aria-describedby', 'code-description code-error');
    await waitFor(() => expect(code).toHaveFocus());
  });

  it('feeds the existing ErrorSummary through formErrorsToSummaryItems', async () => {
    const user = userEvent.setup();
    render(<SummaryForm />);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    const link = await screen.findByRole('link', { name: 'Title is too short' });
    expect(link).toHaveAttribute('href', '#title');
    await user.click(link);
    expect(screen.getByLabelText('Title', { exact: true })).toHaveFocus();
  });
});

describe('applyServerFieldErrors', () => {
  it('maps string and array messages, focuses the ordered first field, then clears on resubmit', async () => {
    const user = userEvent.setup();
    const onValid = vi.fn();
    const serverState: ServerState = { fail: true, lastFirstField: null };
    render(<ServerForm serverState={serverState} onValid={onValid} />);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Title is taken')).toBeInTheDocument();
    expect(screen.getByText('Endpoint unreachable Endpoint malformed')).toBeInTheDocument();
    expect(serverState.lastFirstField).toBe('title');
    expect(screen.getByLabelText('Title', { exact: true })).toHaveFocus();
    expect(document.activeElement).toBe(screen.getByLabelText('Title', { exact: true }));

    serverState.fail = false;
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByText('Title is taken')).not.toBeInTheDocument());
    expect(screen.queryByText('Endpoint unreachable Endpoint malformed')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Title', { exact: true })).toHaveAttribute(
      'aria-invalid',
      'false',
    );
  });

  it('applies setError with type server in the stated order via a mock form', () => {
    const setError = vi.fn();
    const setFocus = vi.fn();
    const first = applyServerFieldErrors(
      { setError, setFocus } as never,
      { endpoint: ['Endpoint unreachable', 'Endpoint malformed'], title: 'Title is taken' },
      { order: ['title', 'endpoint'] },
    );

    expect(first).toBe('title');
    expect(setError).toHaveBeenCalledWith('title', { type: 'server', message: 'Title is taken' });
    expect(setError).toHaveBeenCalledWith('endpoint', {
      type: 'server',
      message: 'Endpoint unreachable Endpoint malformed',
    });
    expect(setFocus).toHaveBeenCalledTimes(1);
    expect(setFocus).toHaveBeenCalledWith('title');
  });

  it('falls back to fields order, honours focusFirst:false, and ignores empty messages', () => {
    const setError = vi.fn();
    const setFocus = vi.fn();
    const form = { setError, setFocus } as never;

    expect(applyServerFieldErrors(form, { endpoint: 'Down', title: ['Taken'] })).toBe('endpoint');
    expect(setFocus).toHaveBeenCalledWith('endpoint');

    setFocus.mockClear();
    expect(applyServerFieldErrors(form, { title: 'Taken' }, { focusFirst: false })).toBe('title');
    expect(setFocus).not.toHaveBeenCalled();

    setError.mockClear();
    expect(applyServerFieldErrors(form, { title: '', endpoint: [] })).toBeNull();
    expect(setError).not.toHaveBeenCalled();
  });
});

describe('formErrorsToSummaryItems and rhfFieldId', () => {
  it('orders items and derives default field ids', () => {
    expect(rhfFieldId('title')).toBe('title');
    expect(rhfFieldId('address.city')).toBe('address-city');
    expect(rhfFieldId('items[0].name')).toBe('items-0-name');

    const items = formErrorsToSummaryItems<FormValues>(
      {
        title: { type: 'min', message: 'Title is too short' },
        endpoint: { type: 'server', message: 'Endpoint unreachable' },
      },
      { order: ['endpoint', 'title'] },
    );
    expect(items).toEqual([
      { fieldId: 'endpoint', message: 'Endpoint unreachable' },
      { fieldId: 'title', message: 'Title is too short' },
    ]);
  });

  it('uses explicit field ids when supplied', () => {
    const items = formErrorsToSummaryItems<FormValues>(
      { title: { type: 'min', message: 'Title is too short' } },
      { fieldIdByName: { title: 'custom-title' } },
    );
    expect(items).toEqual([{ fieldId: 'custom-title', message: 'Title is too short' }]);
  });
});

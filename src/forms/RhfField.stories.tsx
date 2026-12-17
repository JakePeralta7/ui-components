import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../ui/Button';
import {
  applyServerFieldErrors,
  RhfSelectField,
  RhfTextareaField,
  RhfTextField,
  zodResolver,
} from './index';

const schema = z.object({
  endpoint: z.string().min(1, 'Endpoint is required'),
  kind: z.string(),
  notes: z.string(),
});
type FormValues = z.infer<typeof schema>;

function BridgeDemo({ serverFails }: { serverFails: boolean }) {
  const methods = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { endpoint: '', kind: 'webhook', notes: '' },
  });
  const [saved, setSaved] = useState('');
  const submit = (values: FormValues) => {
    if (serverFails) {
      applyServerFieldErrors(methods, { endpoint: 'Endpoint unreachable' });
      setSaved('');
      return;
    }
    setSaved(`Saved ${values.endpoint}`);
  };
  return (
    <form onSubmit={methods.handleSubmit(submit)} noValidate className="space-y-4">
      <RhfTextField
        name="endpoint"
        control={methods.control}
        label="Endpoint URL"
        hint="Where events are delivered."
        placeholder="https://example.com/webhook"
      />
      <RhfSelectField
        name="kind"
        control={methods.control}
        label="Transport"
        options={[
          { value: 'webhook', label: 'Webhook' },
          { value: 'poll', label: 'Poll' },
        ]}
      />
      <RhfTextareaField name="notes" control={methods.control} label="Notes" rows={3} />
      <Button type="submit">Save destination</Button>
      {saved ? <p role="status">{saved}</p> : null}
    </form>
  );
}

const meta = {
  title: 'UI/React Hook Form bridge',
  component: RhfTextField,
  args: {
    name: 'endpoint',
    label: 'Endpoint URL',
  },
  decorators: [(Story) => <div className="w-full max-w-105">{Story()}</div>],
} satisfies Meta<typeof RhfTextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <BridgeDemo serverFails={false} />,
};

export const ServerRejection: Story = {
  name: 'Server rejection',
  render: () => <BridgeDemo serverFails={true} />,
};

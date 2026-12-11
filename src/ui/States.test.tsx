import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { CopyButton } from './CopyButton';
import { ErrorState } from './ErrorState';
import { Menu, MenuContent, MenuItem, MenuTrigger } from './Menu';

describe('shared states', () => {
  it('lets callers format errors without losing the default formatter', () => {
    const custom = render(
      <ErrorState error={{ code: 'X' }} formatError={() => 'Custom message'} />,
    );
    expect(screen.getByText('Custom message')).toBeInTheDocument();
    custom.unmount();
    render(<ErrorState error={{ status: 401 }} />);
    expect(screen.getByText(/session has expired/i)).toBeInTheDocument();
  });

  it('shows copy feedback and reports clipboard failures', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const view = render(<CopyButton value="abc123" showLabel />);
    fireEvent.click(screen.getByRole('button', { name: /Copy/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('abc123'));
    expect(screen.getByText('Copied')).toBeInTheDocument();
    view.unmount();

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    render(<CopyButton value="def456" showLabel />);
    fireEvent.click(screen.getByRole('button', { name: /Copy/ }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Copy failed'),
    );
  });

  it('falls back to execCommand when the clipboard API is unavailable', async () => {
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: execCommand,
    });
    try {
      render(<CopyButton value="legacy123" showLabel />);
      fireEvent.click(screen.getByRole('button', { name: /Copy/ }));
      await waitFor(() => expect(screen.getByText('Copied')).toBeInTheDocument());
      expect(execCommand).toHaveBeenCalledWith('copy');
    } finally {
      delete (document as { execCommand?: unknown }).execCommand;
    }
  });

  it('normalizes tone variants across Badge and Alert', () => {
    render(
      <>
        <Badge variant="error">Failed</Badge>
        <Alert variant="warn">Careful</Alert>
      </>,
    );
    expect(screen.getByText('Failed')).toHaveAttribute('data-tone', 'danger');
    expect(screen.getByText('Careful')).toHaveAttribute('data-tone', 'warning');
  });

  it('renders flush Alert as a full-width band and keeps default layout unchanged', () => {
    render(
      <>
        <Alert role="status">Default alert</Alert>
        <Alert flush variant="warn" role="alert">
          Flush warning
        </Alert>
      </>,
    );

    const flushClasses = screen.getByRole('alert').className.split(' ');
    expect(flushClasses).toContain('w-full');
    expect(flushClasses).not.toContain('rounded-md');

    expect(screen.getByRole('status').className.split(' ')).toContain('rounded-md');
  });

  it('maps the deprecated destructive menu prop to danger on selection', () => {
    const onSelect = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem destructive onSelect={onSelect}>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const item = screen.getByRole('menuitem', { name: 'Delete' });
    fireEvent.click(item);
    expect(onSelect).toHaveBeenCalled();
    expect(item).toHaveAttribute('data-variant', 'danger');
    expect(item).toHaveClass('text-danger-700');
  });
});

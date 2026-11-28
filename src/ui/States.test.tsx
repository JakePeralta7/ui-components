import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { CopyButton } from './CopyButton';
import { ErrorState } from './ErrorState';
import { Menu, MenuContent, MenuItem, MenuTrigger } from './Menu';
import { Tabs } from './Tabs';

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

  it('exposes tab ARIA and arrow-key changes', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        tabs={[
          { id: 'one', label: 'One' },
          { id: 'two', label: 'Two' },
        ]}
        activeTab="one"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    const first = screen.getByRole('tab', { name: 'One' });
    expect(first).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('two');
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

  it('supports danger menu items through the Radix primitive', () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem variant="danger">Delete</MenuItem>
        </MenuContent>
      </Menu>,
    );
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute(
      'data-variant',
      'danger',
    );
  });
});

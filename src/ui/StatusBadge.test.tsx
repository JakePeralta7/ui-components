import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buttonVariants } from './Button';
import { StatusBadge, statusTone } from './StatusBadge';

describe('status tones', () => {
  it('uses the canonical shared mapping', () => {
    expect(statusTone('delivered')).toBe('success');
    expect(statusTone('failed')).toBe('danger');
    expect(statusTone('disconnected')).toBe('danger');
    expect(statusTone('connecting')).toBe('warning');
    expect(statusTone('unknown-status')).toBe('neutral');
  });

  it('allows app-specific overrides without changing defaults', () => {
    expect(statusTone('registered', { registered: 'success' })).toBe('success');
    expect(statusTone('connected')).toBe('success');
  });

  it('renders the normalized status label', () => {
    render(<StatusBadge status="DISCONNECTED" />);
    expect(screen.getByText('disconnected')).toBeInTheDocument();
  });
});

describe('buttonVariants', () => {
  it('composes variant, size and custom classes deterministically', () => {
    const classes = buttonVariants({ variant: 'danger', size: 'sm', className: 'w-full' });
    expect(classes).toContain('bg-danger-500');
    expect(classes).toContain('px-3');
    expect(classes).toContain('w-full');
  });
});

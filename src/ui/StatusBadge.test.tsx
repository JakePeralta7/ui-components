import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RevisionBadge, StatusBadge, statusTone } from './StatusBadge';

describe('status tones', () => {
  it('uses the canonical shared mapping', () => {
    expect(statusTone('delivered')).toBe('success');
    expect(statusTone('failed')).toBe('danger');
    expect(statusTone('disconnected')).toBe('danger');
    expect(statusTone('connecting')).toBe('warning');
    expect(statusTone('unknown-status')).toBe('neutral');
  });

  it('lets a contradicting toneMap override win over the default', () => {
    expect(statusTone('connected', { connected: 'danger' })).toBe('danger');
    render(<StatusBadge status="connected" toneMap={{ connected: 'danger' }} />);
    expect(screen.getByText('connected')).toHaveAttribute('data-tone', 'danger');
  });

  it('maps null, undefined and unknown statuses to neutral', () => {
    expect(statusTone(null)).toBe('neutral');
    expect(statusTone(undefined)).toBe('neutral');
    expect(statusTone('unknown')).toBe('neutral');
    const view = render(<StatusBadge status={null} />);
    expect(screen.getByText('unknown')).toHaveAttribute('data-tone', 'neutral');
    view.unmount();
    render(<StatusBadge status={undefined} />);
    expect(screen.getByText('unknown')).toHaveAttribute('data-tone', 'neutral');
  });

  it('renders the normalized status label', () => {
    render(<StatusBadge status="DISCONNECTED" />);
    const badge = screen.getByText('disconnected');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveAttribute('data-tone', 'danger');
  });

  it('passes the optional dot through to the badge', () => {
    render(<StatusBadge status="connected" dot />);
    const badge = screen.getByText('connected');
    expect(badge.querySelector('[aria-hidden="true"]')).toHaveClass(
      'size-1.5',
      'rounded-full',
      'bg-current',
    );
  });
});

describe('RevisionBadge', () => {
  it('renders an em dash for null or zero revisions', () => {
    const view = render(<RevisionBadge revision={null} />);
    expect(screen.getByText('Revision —')).toHaveAttribute('data-tone', 'neutral');
    view.rerender(<RevisionBadge revision={0} />);
    expect(screen.getByText('Revision —')).toHaveAttribute('data-tone', 'neutral');
  });

  it('renders the pending warning suffix while pending', () => {
    render(<RevisionBadge revision={3} pending />);
    expect(screen.getByText('Revision 3 · pending')).toHaveAttribute('data-tone', 'warning');
  });
});

import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('resolves conflicting utilities to the later argument', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
    expect(cn('p-4', 'p-2')).toBe('p-2');
  });

  it('filters falsy values', () => {
    expect(cn('p-2', false, null, undefined)).toBe('p-2');
    expect(cn(false, null, undefined)).toBe('');
    expect(cn()).toBe('');
  });

  it('preserves non-conflicting classes', () => {
    expect(cn('flex', 'items-center', 'p-2')).toBe('flex items-center p-2');
    expect(cn('p-2', 'm-4')).toBe('p-2 m-4');
  });

  it('keeps both text size and text color', () => {
    expect(cn('text-sm', 'text-danger-700')).toBe('text-sm text-danger-700');
    expect(cn('text-danger-700', 'text-sm')).toBe('text-danger-700 text-sm');
  });
});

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

  it('keeps every custom theme text size alongside a text color', () => {
    const customSizes = [
      'text-page-title',
      'text-section-title',
      'text-body',
      'text-small',
      'text-caption',
      'text-label',
    ];
    for (const size of customSizes) {
      expect(cn(size, 'text-fg')).toBe(`${size} text-fg`);
      expect(cn('text-fg', size)).toBe(`text-fg ${size}`);
    }
  });

  it('resolves custom and standard text sizes by argument order', () => {
    expect(cn('text-sm', 'text-small')).toBe('text-small');
    expect(cn('text-small', 'text-sm')).toBe('text-sm');
  });

  it('resolves the library theme utilities by argument order', () => {
    expect(cn('px-4', 'px-page-x')).toBe('px-page-x');
    expect(cn('p-2', 'p-card')).toBe('p-card');
    expect(cn('max-w-xl', 'max-w-content')).toBe('max-w-content');
    expect(cn('duration-150', 'duration-fast')).toBe('duration-fast'); // ui-token-allow: numeric-duration
    expect(cn('z-50', 'z-dropdown')).toBe('z-dropdown'); // ui-token-allow: numeric-z
    expect(cn('animate-spin', 'animate-fade-in')).toBe('animate-fade-in');
    expect(cn('ease-out', 'ease-standard')).toBe('ease-standard');
    expect(cn('ease-emphasized', 'ease-in-out')).toBe('ease-in-out');
  });
});

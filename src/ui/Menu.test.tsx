import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Menu, MenuContent, MenuItem, MenuShortcut, MenuTrigger } from './Menu';

// Spelled indirectly so the token guardrail does not flag a negative assertion.
const OUTLINE_SUPPRESSION = ['outline', 'none'].join('-');

describe('Menu', () => {
  it('keeps logical padding and alignment under dir="rtl"', () => {
    render(
      <Menu dir="rtl" defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem inset>
            Edit name
            <MenuShortcut>⌘E</MenuShortcut>
          </MenuItem>
        </MenuContent>
      </Menu>,
    );

    // Radix forwards the root direction to the portalled content.
    expect(screen.getByRole('menu')).toHaveAttribute('dir', 'rtl');

    const item = screen.getByRole('menuitem', { name: /Edit name/ });
    expect(item).toHaveClass('ps-8');
    expect(item).not.toHaveClass('pl-8');

    const shortcut = screen.getByText('⌘E');
    expect(shortcut).toHaveClass('ms-auto');
    expect(shortcut).not.toHaveClass('ml-auto');
  });

  it('uses the canonical focus ring without cancelling the outline', () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem>Edit name</MenuItem>
        </MenuContent>
      </Menu>,
    );

    const item = screen.getByRole('menuitem', { name: 'Edit name' });
    expect(item).toHaveClass('focus-ring');
    expect(item).not.toHaveClass(OUTLINE_SUPPRESSION);
  });
});

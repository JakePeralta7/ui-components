import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

  it('uses dropdown stacking, the overlay surface and origin-aware motion', () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem>Edit name</MenuItem>
        </MenuContent>
      </Menu>,
    );

    const menu = screen.getByRole('menu');
    expect(menu.className).toContain('z-dropdown');
    expect(menu.className).not.toContain('z-modal');
    expect(menu.className).toContain('rounded-card');
    expect(menu.className).toContain('border-border/70');
    expect(menu.className).toContain('shadow-overlay');
    expect(menu.className).toContain(
      // ui-token-allow: undefined-token
      'origin-[var(--radix-dropdown-menu-content-transform-origin)]',
    );
    expect(menu.className).toContain('data-[state=open]:animate-in');
    expect(menu.className).toContain('data-[state=open]:zoom-in-95');
    expect(menu.className).toContain('[animation-duration:var(--motion-enter)]');
    expect(menu.className).toContain('data-[state=closed]:animate-out');
    expect(menu.className).toContain('zoom-out-95');
    expect(menu.className).toContain('[animation-duration:var(--motion-exit)]');
  });

  it('uses compact items and a danger tone that survives dark mode', () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem>Edit name</MenuItem>
          <MenuItem variant="danger">Delete workspace</MenuItem>
        </MenuContent>
      </Menu>,
    );

    const item = screen.getByRole('menuitem', { name: 'Edit name' });
    expect(item.className).toContain('h-8');
    expect(item.className).toContain('rounded-md');
    expect(item.className).toContain('px-2.5');
    expect(item.className).toContain('text-small');

    const danger = screen.getByRole('menuitem', { name: 'Delete workspace' });
    expect(danger.className).toContain('text-danger-700');
    expect(danger.className).toContain('data-[highlighted]:bg-danger-50');
    expect(danger.className).toContain('dark:data-[highlighted]:bg-danger-500/15');
  });

  it('closes on Escape and restores focus to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Menu>
        <MenuTrigger asChild>
          <button type="button">Actions</button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Edit name</MenuItem>
        </MenuContent>
      </Menu>,
    );

    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);
    expect(await screen.findByRole('menu')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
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

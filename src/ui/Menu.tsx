import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '../lib/cn';

export const Menu = DropdownMenuPrimitive.Root;
export const MenuTrigger = DropdownMenuPrimitive.Trigger;
export const MenuGroup = DropdownMenuPrimitive.Group;
export const MenuPortal = DropdownMenuPrimitive.Portal;

export interface MenuContentProps
  extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content> {
  sideOffset?: number;
}

/** Radix-backed menu content: roving focus, typeahead, Escape and restore. */
export function MenuContent({
  className,
  sideOffset = 4,
  align = 'end',
  ...props
}: MenuContentProps) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        sideOffset={sideOffset}
        align={align}
        className={cn(
          'focus-ring z-modal min-w-12 animate-fade-in overflow-hidden rounded-md border border-border bg-bg-surface p-1 text-fg shadow-lg',
          'data-[state=closed]:animate-out',
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

export interface MenuItemProps extends ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> {
  variant?: 'default' | 'danger';
  /** @deprecated Use `variant="danger"`. */
  destructive?: boolean;
  inset?: boolean;
}

export function MenuItem({
  className,
  variant = 'default',
  destructive = false,
  inset = false,
  ...props
}: MenuItemProps) {
  const resolved = destructive ? 'danger' : variant;
  return (
    <DropdownMenuPrimitive.Item
      data-variant={resolved}
      className={cn(
        'focus-ring relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-small outline-none transition-colors duration-fast', // ui-token-allow: outline-none
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-bg-muted',
        resolved === 'danger'
          ? 'text-danger-700 data-[highlighted]:bg-danger-500/10 data-[highlighted]:text-danger-700'
          : 'text-fg data-[highlighted]:text-fg',
        inset && 'ps-8',
        className,
      )}
      {...props}
    />
  );
}

export function MenuLabel({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>) {
  return (
    <DropdownMenuPrimitive.Label
      className={cn('px-2 py-1.5 text-caption font-medium text-fg-muted', className)}
      {...props}
    />
  );
}

export function MenuSeparator({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      className={cn('-mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  );
}

export function MenuShortcut({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('ms-auto text-caption tracking-widest text-fg-faint', className)}>
      {children}
    </span>
  );
}

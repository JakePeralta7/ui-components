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
          'focus-ring z-dropdown min-w-12 overflow-hidden rounded-card border border-border/70 bg-bg-surface p-1 text-fg shadow-overlay',
          // Radix sets this custom property on the content at runtime.
          // ui-token-allow: undefined-token
          'origin-[var(--radix-dropdown-menu-content-transform-origin)]',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:[animation-duration:var(--motion-enter)] data-[state=open]:ease-enter',
          'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:[animation-duration:var(--motion-exit)] data-[state=closed]:ease-exit',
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
        'focus-ring relative flex h-8 cursor-default select-none items-center gap-2 rounded-md px-2.5 text-small transition-colors duration-fast',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-bg-muted',
        resolved === 'danger'
          ? 'text-danger-700 data-[highlighted]:bg-danger-50 data-[highlighted]:text-danger-700 dark:data-[highlighted]:bg-danger-500/15'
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
      className={cn('px-2.5 py-1.5 text-caption font-medium text-fg-muted', className)}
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

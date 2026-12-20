import * as PopoverPrimitive from '@radix-ui/react-popover';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '../lib/cn';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;
export const PopoverClose = PopoverPrimitive.Close;

export interface PopoverContentProps
  extends ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> {
  sideOffset?: number;
}

/**
 * Radix-backed popover content: collision-aware placement, outside-click and
 * Escape dismissal with focus restored to the trigger. Non-modal by default
 * (pass `modal` on the root for a focus-trapped variant).
 */
export function PopoverContent({
  className,
  sideOffset = 4,
  align = 'start',
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        sideOffset={sideOffset}
        align={align}
        className={cn(
          'focus-ring z-dropdown w-72 overflow-hidden rounded-overlay border border-border/70 bg-bg-surface p-4 text-fg shadow-overlay',
          // Radix sets this custom property on the content at runtime.
          // ui-token-allow: undefined-token
          'origin-[var(--radix-popover-content-transform-origin)]',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:[animation-duration:var(--motion-enter)] data-[state=open]:ease-enter',
          'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:[animation-duration:var(--motion-exit)] data-[state=closed]:ease-exit',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export function PopoverTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PopoverPrimitive.Title>) {
  return (
    <PopoverPrimitive.Title
      className={cn('text-small font-medium text-fg', className)}
      {...props}
    />
  );
}

export function PopoverDescription({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PopoverPrimitive.Description>) {
  return (
    <PopoverPrimitive.Description
      className={cn('text-small text-fg-muted', className)}
      {...props}
    />
  );
}

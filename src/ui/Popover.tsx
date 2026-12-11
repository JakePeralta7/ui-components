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
          'focus-ring z-modal w-72 animate-fade-in overflow-hidden rounded-md border border-border bg-bg-surface p-4 text-fg shadow-lg',
          'data-[state=closed]:animate-out',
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

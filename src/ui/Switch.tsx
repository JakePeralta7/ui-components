import * as SwitchPrimitive from '@radix-ui/react-switch';
import type { ComponentPropsWithoutRef, ComponentRef, Ref } from 'react';
import { cn } from '../lib/cn';

export type SwitchProps = ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>;

export function Switch({
  className = '',
  ref,
  ...props
}: SwitchProps & { ref?: Ref<ComponentRef<typeof SwitchPrimitive.Root>> }) {
  return (
    <SwitchPrimitive.Root
      ref={ref}
      className={cn(
        "peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-border-strong transition-colors before:absolute before:-inset-2.5 before:content-[''] focus-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-accent-500",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block h-5 w-5 rounded-full bg-overlay-fg shadow-sm transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0.5" />
    </SwitchPrimitive.Root>
  );
}

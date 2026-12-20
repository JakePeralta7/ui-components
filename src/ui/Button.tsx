import { Slot } from '@radix-ui/react-slot';
import { LoaderCircle } from 'lucide-react';
import {
  type ButtonHTMLAttributes,
  cloneElement,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

export type ButtonVariant =
  'primary' | 'secondary' | 'brand' | 'danger' | 'danger-outline' | 'ghost' | 'outline';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  icon?: ReactNode;
  /** React 19 ref-as-prop: forwarded to the rendered `<button>` (or Slot child). */
  ref?: Ref<HTMLButtonElement>;
  /**
   * Merge styling onto the single child element instead of rendering a button.
   * The child owns its content: `loading`, `icon`, `startIcon` and `endIcon` are
   * not injected (loading still sets `aria-busy`/`data-loading`, and a
   * disabled/loading asChild suppresses click activation on the child); a dev
   * warning fires when they are passed together.
   */
  asChild?: boolean;
}

export interface ButtonVariantsOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-500 text-accent-fg border border-accent-600/50 shadow-xs hover:bg-accent-600 hover:shadow-sm disabled:opacity-50',
  secondary:
    'bg-bg-surface text-fg border border-border-control shadow-xs hover:bg-bg-muted hover:shadow-sm disabled:opacity-50',
  /** Branded app actions; derives from --accent-* so apps need no ! overrides. */
  brand:
    'bg-accent-600 text-accent-fg border border-accent-700 shadow-xs hover:bg-accent-500 hover:border-accent-600 hover:shadow-sm disabled:opacity-50',
  danger:
    'bg-danger-500 text-danger-fg border border-transparent shadow-xs hover:bg-danger-500/90 hover:shadow-sm disabled:opacity-50',
  'danger-outline':
    'bg-transparent text-danger-700 border border-danger-500/50 hover:bg-danger-500/10 disabled:opacity-50',
  ghost:
    'bg-transparent text-fg-muted hover:bg-bg-muted/70 hover:text-fg active:bg-bg-muted disabled:opacity-50',
  outline:
    'bg-transparent text-fg border border-border-control hover:bg-bg-muted disabled:opacity-50',
};

const sizeStyles: Record<ButtonSize, string> = {
  xs: 'h-6 px-2 text-caption',
  sm: 'h-control-sm px-3 text-small',
  md: 'h-control-md px-3.5 text-small',
  lg: 'h-control-lg px-4 text-small',
  // 36px on desktop; coarse pointers get the 44px touch-target floor.
  icon: 'h-control-md w-control-md shrink-0 p-0 pointer-coarse:touch-target',
};

/** Shared class helper so links styled as buttons stay visually consistent. */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  className = '',
}: ButtonVariantsOptions = {}) {
  return [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium',
    'transition-[color,background-color,border-color,box-shadow,transform] duration-hover ease-standard',
    'active:translate-y-px focus-ring',
    variantStyles[variant],
    sizeStyles[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  startIcon,
  endIcon,
  icon,
  asChild = false,
  children,
  disabled,
  onClick,
  className = '',
  ref,
  ...props
}: ButtonProps) {
  const classes = buttonVariants({ variant, size, className });
  const isDisabled = disabled || loading;

  // Slot requires exactly one child; let the caller own its internal composition.
  if (asChild) {
    const dropsContent = loading || Boolean(startIcon) || Boolean(endIcon) || Boolean(icon);
    // Read NODE_ENV through globalThis so consumers without @types/node still compile.
    const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } })
      .process?.env?.NODE_ENV;
    if (dropsContent && nodeEnv !== 'production') {
      console.warn(
        'Button: asChild renders the child as-is, so loading, icon, startIcon and endIcon are not injected. Compose them inside the child element or drop asChild.',
      );
    }
    // Radix Slot runs the child's onClick before the Slot's, so a disabled/
    // loading child must have its own handler replaced here to stay inert.
    const child =
      isDisabled && isValidElement(children)
        ? cloneElement(
            children as ReactElement<{ onClick?: (event: MouseEvent<HTMLElement>) => void }>,
            {
              onClick: (event: MouseEvent<HTMLElement>) => {
                event.preventDefault();
              },
            },
          )
        : children;
    return (
      <Slot
        ref={ref as Ref<HTMLElement>}
        className={classes}
        data-variant={variant}
        data-loading={loading || undefined}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        onClick={(event: MouseEvent<HTMLElement>) => {
          if (isDisabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event as MouseEvent<HTMLButtonElement>);
        }}
        {...props}
      >
        {child}
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      disabled={isDisabled}
      data-variant={variant}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      onClick={onClick}
      className={classes}
      {...props}
    >
      {startIcon ? <span className="shrink-0">{startIcon}</span> : null}
      {loading ? (
        // currentColor inherits the variant's text color; 14px on the two
        // smallest sizes, 16px on md/lg/icon.
        <LoaderCircle
          size={size === 'xs' || size === 'sm' ? 14 : 16}
          className="animate-spin"
          aria-hidden="true"
        />
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {endIcon ? <span className="shrink-0">{endIcon}</span> : null}
      {children}
    </button>
  );
}

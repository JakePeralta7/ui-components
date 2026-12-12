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
  | 'primary'
  | 'secondary'
  | 'brand'
  | 'danger'
  | 'danger-outline'
  | 'ghost'
  | 'outline';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'icon';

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
    'bg-accent-500 text-accent-fg hover:bg-accent-600 border border-transparent shadow-sm hover:shadow-md disabled:opacity-50',
  secondary:
    'bg-bg-surface text-fg border border-border hover:bg-bg-muted shadow-sm hover:shadow-md disabled:opacity-50',
  /** Branded app actions; derives from --accent-* so apps need no ! overrides. */
  brand:
    'bg-accent-600 text-accent-fg border border-accent-700 shadow-sm hover:bg-accent-500 hover:border-accent-600 disabled:opacity-50',
  danger:
    'bg-danger-500 text-danger-fg hover:bg-danger-500/90 border border-transparent shadow-sm hover:shadow-md disabled:opacity-50',
  'danger-outline':
    'bg-transparent text-danger-700 border border-danger-500/40 hover:bg-danger-500/10 disabled:opacity-50',
  ghost: 'bg-transparent text-fg-muted hover:bg-bg-muted hover:text-fg disabled:opacity-50',
  outline: 'bg-transparent text-fg border border-border hover:bg-bg-muted disabled:opacity-50',
};

const sizeStyles: Record<ButtonSize, string> = {
  xs: 'px-2 py-1 text-xs rounded-sm',
  sm: 'px-3 py-1.5 text-sm rounded-md',
  md: 'px-4 py-2 text-sm rounded-md',
  icon: 'h-11 w-11 shrink-0 p-0 rounded-md',
};

/** Shared class helper so links styled as buttons stay visually consistent. */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  className = '',
}: ButtonVariantsOptions = {}) {
  return [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-fast',
    'focus-ring',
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
      onClick={onClick}
      className={classes}
      {...props}
    >
      {startIcon ? <span className="shrink-0">{startIcon}</span> : null}
      {loading ? (
        <LoaderCircle size={size === 'xs' ? 12 : 16} className="animate-spin" />
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {endIcon ? <span className="shrink-0">{endIcon}</span> : null}
      {children}
    </button>
  );
}

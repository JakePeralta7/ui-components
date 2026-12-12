import {
  type AnchorHTMLAttributes,
  type ComponentType,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
} from 'react';

/** Props a router link must accept for it to be usable by shared components. */
export interface RouterLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  children?: ReactNode;
}

export type RouterLinkComponent = ComponentType<RouterLinkProps>;

/**
 * Supplied by the consuming app so shared components can navigate without
 * depending on a particular router implementation.
 */
export interface RouterAdapter {
  Link: RouterLinkComponent;
  /**
   * @deprecated Pass `pathname` to `UiRouterProvider` and read it with
   * `useUiPathname()`. Calling a hook stored on an object breaks React's hook
   * ordering rules. Kept for older third-party adapters.
   */
  usePathname?: () => string;
  navigate: (to: string) => void;
}

function PlainLink({ to, children, ...props }: RouterLinkProps) {
  return (
    <a href={to} {...props}>
      {children}
    </a>
  );
}

/**
 * Safe fallback: plain anchors and full-page navigation. Components render and
 * navigate even when no adapter/provider is installed.
 */
export const plainRouterAdapter: RouterAdapter = {
  Link: PlainLink,
  usePathname: () => (typeof window === 'undefined' ? '/' : window.location.pathname),
  navigate: (to) => {
    if (typeof window !== 'undefined') window.location.assign(to);
  },
};

export const PLAIN_ROUTER_WARNING =
  '[ui-components] No ReactRouterUiProvider/UI router adapter found: shared links fall back to plain <a> and full document navigation. Install ReactRouterUiProvider inside your router (or pass a UiRouterProvider adapter) to keep SPA navigation.';

type ImportMetaWithEnv = ImportMeta & { env?: { DEV?: boolean; MODE?: string } };

function isDev(): boolean {
  const env = (import.meta as ImportMetaWithEnv).env;
  if (env && typeof env.DEV === 'boolean') return env.DEV;
  const processEnv = (
    globalThis as {
      process?: { env?: { NODE_ENV?: string } };
    }
  ).process?.env;
  return Boolean(processEnv) && processEnv?.NODE_ENV !== 'production';
}

let warnedAboutPlainRouter = false;
function warnAboutPlainRouterOnce() {
  if (!isDev() || warnedAboutPlainRouter || typeof console === 'undefined') return;
  warnedAboutPlainRouter = true;
  console.warn(PLAIN_ROUTER_WARNING);
}

export interface UiRouterProviderProps {
  /** Omit only for non-SPA apps; the fallback performs full document loads. */
  adapter?: RouterAdapter;
  /** Current pathname. Prefer this over the deprecated adapter `usePathname`. */
  pathname?: string;
  children?: ReactNode;
}

interface UiRouterContextValue {
  adapter: RouterAdapter;
  pathname: string;
  hasProvider: boolean;
}

const UiRouterContext = createContext<UiRouterContextValue>({
  adapter: plainRouterAdapter,
  pathname: typeof window === 'undefined' ? '/' : window.location.pathname,
  hasProvider: false,
});

export function UiRouterProvider({ adapter, pathname, children }: UiRouterProviderProps) {
  if (!adapter) warnAboutPlainRouterOnce();
  const resolvedAdapter = adapter ?? plainRouterAdapter;
  // Always call a legacy adapter hook from the provider, never from a callback
  // or conditionally in a component. It must be a plain closure in new adapters.
  const adapterPathname =
    // biome-ignore lint/correctness/useHookAtTopLevel: legacy adapters may expose usePathname as a hook; the provider selects exactly one adapter per mount (see above)
    resolvedAdapter.usePathname?.() ?? plainRouterAdapter.usePathname?.() ?? '/';
  const value = useMemo<UiRouterContextValue>(
    () => ({
      adapter: resolvedAdapter,
      pathname: pathname ?? adapterPathname,
      hasProvider: true,
    }),
    [adapterPathname, pathname, resolvedAdapter],
  );

  return <UiRouterContext.Provider value={value}>{children}</UiRouterContext.Provider>;
}

/** Returns the provider-supplied pathname. Safe to call unconditionally. */
export function useUiPathname(): string {
  return useContext(UiRouterContext).pathname;
}

/** Returns the adapter's navigation function (stable in the bundled adapters). */
export function useUiNavigate(): (to: string) => void {
  return useContext(UiRouterContext).adapter.navigate;
}

/** True when a UiRouterProvider (including an adapter) is mounted above. */
export function useUiRouterHasProvider(): boolean {
  return useContext(UiRouterContext).hasProvider;
}

export function useUiRouter(): RouterAdapter {
  const { adapter, hasProvider } = useContext(UiRouterContext);
  if (!hasProvider) warnAboutPlainRouterOnce();
  return adapter;
}

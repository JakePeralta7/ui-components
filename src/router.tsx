import {
  createContext,
  useContext,
  type AnchorHTMLAttributes,
  type ComponentType,
  type ReactNode,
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
  usePathname: () => string;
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

export interface UiRouterProviderProps {
  adapter?: RouterAdapter;
  children?: ReactNode;
}

const UiRouterContext = createContext<RouterAdapter>(plainRouterAdapter);

export function UiRouterProvider({ adapter, children }: UiRouterProviderProps) {
  return (
    <UiRouterContext.Provider value={adapter ?? plainRouterAdapter}>
      {children}
    </UiRouterContext.Provider>
  );
}

export function useUiRouter(): RouterAdapter {
  return useContext(UiRouterContext);
}

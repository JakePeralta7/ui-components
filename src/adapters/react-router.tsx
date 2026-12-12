import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { type RouterAdapter, type RouterLinkComponent, UiRouterProvider } from '../router';

// react-router's `to` accepts partial paths; shared links use plain strings.
const ReactRouterLink = Link as RouterLinkComponent;

export interface ReactRouterUiProviderProps {
  children?: ReactNode;
}

/**
 * Install this once inside a react-router `<BrowserRouter>`/`<MemoryRouter>` to
 * give shared components router awareness. Import it from the adapter entry
 * point (`@ui/adapters/react-router`) so apps on other routers do not need
 * `react-router-dom` installed.
 *
 * `useLocation` and `useNavigate` are called here, in the provider component.
 * The adapter exposes only plain values and stable closures, so context
 * consumers do not re-render when react-router supplies a new navigate fn.
 */
export function ReactRouterUiProvider({ children }: ReactRouterUiProviderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const navigateRef = useRef(navigate);
  const pathnameRef = useRef(pathname);
  // Latest-ref updates run after commit (not during render) so the stable
  // closures below always read the current router values.
  useEffect(() => {
    navigateRef.current = navigate;
    pathnameRef.current = pathname;
  });

  const stableNavigate = useCallback((to: string) => {
    navigateRef.current(to);
  }, []);

  const adapter = useMemo<RouterAdapter>(
    () => ({
      Link: ReactRouterLink,
      // Deprecated compatibility closure: never a hook. New consumers use
      // useUiPathname(), which reads the pathname from provider state.
      usePathname: () => pathnameRef.current,
      navigate: stableNavigate,
    }),
    [stableNavigate],
  );

  return (
    <UiRouterProvider adapter={adapter} pathname={pathname}>
      {children}
    </UiRouterProvider>
  );
}

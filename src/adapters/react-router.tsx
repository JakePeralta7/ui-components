import { useMemo, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  UiRouterProvider,
  type RouterAdapter,
  type RouterLinkComponent,
} from '../router';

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
 */
export function ReactRouterUiProvider({ children }: ReactRouterUiProviderProps) {
  const navigate = useNavigate();

  const adapter = useMemo<RouterAdapter>(
    () => ({
      Link: ReactRouterLink,
      usePathname: () => useLocation().pathname,
      navigate: (to) => navigate(to),
    }),
    [navigate],
  );

  return <UiRouterProvider adapter={adapter}>{children}</UiRouterProvider>;
}

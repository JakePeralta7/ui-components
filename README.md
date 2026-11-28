# UI Components

Shared React UI primitives, app layouts, and design tokens for personal projects. Components are distributed as **source code via a Git submodule** (like shadcn/ui's "open code" model): the consuming app compiles them with its own Vite/Tailwind setup, so there is no package build or bundle to keep in sync.

## Requirements

- React 19, React DOM 19, `lucide-react`, and Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-slot`, `@radix-ui/react-switch`) as peer dependencies.
- `react-router-dom` is an **optional** peer: only needed if you use the react-router adapter.
- `sonner` is an **optional** peer: only needed for `@ui/adapters/sonner`.
- Tailwind CSS v4 with `@tailwindcss/vite` and `tw-animate-css`.
- Node 20+ for Storybook.

## Consuming from another project

Add this repository as a submodule inside the Vite root so Tailwind's scanner and Docker builds see the source:

```sh
git submodule add https://github.com/JakePeralta7/ui-components.git web/ui-components
git submodule update --init --recursive
```

Point an alias at the barrel export:

```ts
// vite.config.ts
resolve: { alias: { '@ui': path.resolve(__dirname, './web/ui-components/src') } }

// tsconfig.json
"paths": { "@ui/*": ["./ui-components/src/*"] },
"baseUrl": "."
```

Import the styles from the app's global stylesheet, and explicitly register the shared source directory so Tailwind generates the utility classes used by the components:

```css
@import 'tailwindcss';
@import 'tw-animate-css';
@import '../ui-components/src/styles/tokens.css';
@import '../ui-components/src/styles/theme.css';

@source '../ui-components/src';
```

Then import components:

```tsx
import { AppLayout, Badge, Button, PageLayout } from '@ui';
```

`Nav`/`AppLayout` take `items`, `brand`, `title`, `subtitle`, `user`, `onLogout`, and `storageKey` as props; keep app-specific links, logos, and auth state in the app. `CommandPalette` already receives `onNavigate`.

## Router adapter

Shared layouts are router-agnostic. Without an adapter they render as plain `<a href>` links and use `window.location` for navigation (`plainRouterAdapter`), so they never crash. Install an adapter once near the app root:

```tsx
import { UiRouterProvider } from '@ui';
import { ReactRouterUiProvider } from '@ui/adapters/react-router';
import { BrowserRouter } from 'react-router-dom';

export function Root() {
  return (
    <BrowserRouter>
      <ReactRouterUiProvider>
        <App />
      </ReactRouterUiProvider>
    </BrowserRouter>
  );
}
```

`react-router-dom` is optional and is never imported by the main `@ui` barrel. For TanStack Router, inject an adapter built with its `createLink`:

```tsx
import { createLink, useLocation, useNavigate } from '@tanstack/react-router';
import { UiRouterProvider, type RouterAdapter, type RouterLinkComponent } from '@ui';

const TanStackLink = createLink(function Link({ to, children, ...rest }) {
  return <a href={to} {...rest}>{children}</a>;
});

export function UiRouterBridge({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const adapter: RouterAdapter = {
    Link: TanStackLink as RouterLinkComponent,
    usePathname: () => useLocation().pathname,
    navigate: (to) => navigate({ to }), // match your route-tree typing
  };
  return <UiRouterProvider adapter={adapter}>{children}</UiRouterProvider>;
}
```

`AppLayout` also accepts `currentPath` and `onNavigate`; `Nav` accepts `pathname`, `onNavigate`, `linkComponent`, and `renderLink` when a provider is not convenient.

## Shared helpers

- `cn(...)` — one class-name joiner used by every primitive.
- `statusTone(status, overrides?)` / `DEFAULT_STATUS_TONES` — the canonical status-to-badge-tone map. Replace app-local status maps with `StatusBadge` and pass `toneMap` only for genuine domain exceptions.
- `graphColor(name, fallback)` / `graphTokenValue(name, fallback)` — read shared tokens as raw CSS values for ReactFlow, Cytoscape, or Monaco.
- `@ui/adapters/sonner` — optional `Toaster` wrapper so apps that already use sonner get the same toast defaults.

## Updating consumers

Submodules pin a commit, not a branch. Update deliberately:

```sh
cd web/ui-components
git fetch origin && git checkout origin/main
cd ../..
git add web/ui-components
git commit -m "chore: update ui-components"
```

Clones need `git clone --recurse-submodules`; CI should use `actions/checkout` with `submodules: true`. Docker builds must run from a checkout where the submodule has been populated.

## Development

```sh
npm install
npm run typecheck
npm test                 # Vitest + Testing Library
npm run check:tokens     # scan this repo's src for legacy/undefined tokens
npm run storybook        # http://localhost:6006
npm run build-storybook
```

Consuming apps can run the same token guardrail against their own source:

```sh
node web/ui-components/scripts/check-tokens.mjs web/src
```

Stories are colocated with components (`*.stories.tsx`) and written in CSF3. Use the toolbar theme switcher to preview light and dark tokens.

## Design tokens

- `src/styles/tokens.css` — raw CSS custom properties (HSL channels) for `:root`, `.light`, and `.dark`.
- `src/styles/theme.css` — Tailwind v4 `@theme inline` mapping, the `.dark` variant, keyframes, and base styles.

Consumers should not redefine these tokens locally. Override a token by redefining its CSS variable after the shared import if an app needs a different accent.

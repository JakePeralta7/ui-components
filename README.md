# UI Components

Shared React UI primitives, app layouts, and design tokens for personal projects. Components are distributed as **source code via a Git submodule** (like shadcn/ui's "open code" model): the consuming app compiles them with its own Vite/Tailwind setup, so there is no package build or bundle to keep in sync.

## Requirements

- React 19, React DOM 19, `lucide-react`, and `react-router-dom` (peer dependencies).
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

`Nav`, `AppLayout`, and `CommandPalette` need a router context. `Nav`/`AppLayout` take `items`, `brand`, `title`, `subtitle`, `user`, `onLogout`, and `storageKey` as props; keep app-specific links, logos, and auth state in the app.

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
npm run storybook        # http://localhost:6006
npm run build-storybook
```

Stories are colocated with components (`*.stories.tsx`) and written in CSF3. Use the toolbar theme switcher to preview light and dark tokens.

## Design tokens

- `src/styles/tokens.css` — raw CSS custom properties (HSL channels) for `:root`, `.light`, and `.dark`.
- `src/styles/theme.css` — Tailwind v4 `@theme inline` mapping, the `.dark` variant, keyframes, and base styles.

Consumers should not redefine these tokens locally. Override a token by redefining its CSS variable after the shared import if an app needs a different accent.

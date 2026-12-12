# AGENTS.md

## Purpose

Shared React UI library for the ui-components product family: primitives, app layouts, router/theme/toast adapters, a React Flow canvas, and design tokens. It is a **source library**, not a published package — consumers compile `src/` themselves, so there is no build artifact to keep in sync.

## Repository layout

- `src/ui/` — UI primitives (Button, Badge, Alert, Card, Menu, Popover, Combobox, Tabs, Meter, Stamp, …). Stories (`*.stories.tsx`, CSF3) and tests are colocated.
- `src/layout/` — `AppLayout`, `Nav`, `PageLayout` (the page-chrome contract).
- `src/adapters/` — `react-router`, `sonner`, `themed-sonner`. Intentionally **no barrel**: a barrel would pull optional peers into every app.
- `src/flow/` — React Flow canvas/editor (`FlowCanvas.tsx`), pure layout helpers (`model.ts`), `flow.css`.
- `src/hooks/` — `useTheme` and related hooks.
- `src/lib/` — `cn`, graph token helpers.
- `src/styles/` — `tokens.css` (raw custom properties) and `theme.css` (`@theme inline` mapping, typography, focus ring, skip link).
- `src/test/` — Vitest setup and axe accessibility helper.
- `src/index.ts` — main barrel; `src/router.tsx` and `src/theme-init.ts` are separate entry points. Subpath exports are declared in `package.json` (`./flow`, `./flow/model`, `./router`, `./styles/*`, `./adapters/*`, `./theme-init`).
- `.storybook/` — Storybook config, preview styles, shared stories.
- `scripts/` — `check-tokens.mjs`, the design-token guardrail.

## Commands

All commands run from the repository root (Node `^20.19.0 || >=22.12.0`; Vite 8 engine floor).

```sh
npm install          # or npm ci in CI
npm run typecheck    # tsc --noEmit
npm run check:tokens # token guardrail over src
npm run lint         # ESLint (react-hooks rules)
npm test             # Vitest run
npm run storybook    # dev server on :6006
npm run build-storybook
```

There is no `lint:tokens` script; the token guardrail is `check:tokens`. `check-tokens.mjs` also runs against a consumer tree, e.g. `node web/ui-components/scripts/check-tokens.mjs web/src`.

## Verification

Before committing, run `npm run typecheck` and `npm run check:tokens` at minimum; CI additionally runs `npm test`, `npm run lint`, and `npm run build-storybook`. A change is not verified until all six pass.

## Conventions

- **Additive APIs only.** New props/aliases are fine; do not break existing component APIs.
- Keep stories and tests colocated with the component; use Vitest + Testing Library and the shared axe helper for a11y checks.
- `cn(...)` is a plain class joiner — it does not merge conflicting Tailwind utilities. Treat `className` as additive, not as an override mechanism.
- One `PageLayout` per screen; `PageHeader` only for sections inside it. Custom controls use the `focus-ring` class instead of a ring color.
- No raw hex/HSL/RGB colors, `!important`, Tailwind `!` prefixes, arbitrary layout values, or local look-alike tokens. The guardrail enforces this; `ui-token-allow` is a line-scoped escape hatch for intentional brand assets only.
- Keep optional peers optional: import router/sonner/flow through their subpaths, never through the main barrel.

## Consumption

The four apps — **ampy3, dossier, mcp-gateway, plogger** — consume this repo as a Git submodule at `web/ui-components`, imported through the `@ui` alias pointing at the submodule's `src` barrel. The app's own Vite/Tailwind build compiles the source; there is no package build or bundle to keep in sync.

- Global stylesheet contract: exactly four imports in order — `tailwindcss`, `tw-animate-css`, `tokens.css`, `theme.css` — plus `@source '../ui-components/src';` so Tailwind sees utilities used inside the submodule.
- Apps may override **only** `--accent-50/100/500/600/700` and `--accent-fg`, in light and dark, imported after the shared styles. All other tokens, layout, and typography come from the library.
- Submodules pin a commit, not a branch. Update deliberately: `cd web/ui-components && git fetch origin && git checkout origin/main`, then stage `web/ui-components` in the parent and commit. Clones need `--recurse-submodules`; CI needs `submodules: true`; Docker builds must start from a populated submodule.

The library itself compiles with TypeScript `^6.0.3`, while consumer apps (e.g. `dossier-web`, `plogger-web`) are on TypeScript `^7.0.2`. That version gap is a known Phase 2 alignment item, not a supported configuration claim.

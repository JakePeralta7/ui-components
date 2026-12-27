# Web library architecture and operations

Long-form reference for the root web library. The root [AGENTS.md](../AGENTS.md)
holds the commands, invariants, safety rules and pointers; this file holds the
detailed module/API/script/consumption notes moved out of it.

## Purpose

Shared React UI library for the ui-components product family: primitives, app
layouts, router/theme/toast adapters, a React Flow canvas, and design tokens.
The web library is consumed from source and published to npm as
`@jakeperalta7/ui-components` (current version in `package.json`) as TypeScript
source with no build step: consumers compile `src/` themselves, so there is no
build artifact to keep in sync. The Android modules are a separate Gradle
build under `android/`; see [docs/android.md](android.md) and
[android/AGENTS.md](../android/AGENTS.md).

## Module layout

- `src/ui/` -- UI primitives (Button, Badge, Alert, Card, Menu, Popover,
  Combobox, Tabs, Meter, Stamp, ...). Stories (`*.stories.tsx`, CSF3) and tests
  are colocated.
- `src/layout/` -- `AppLayout`, `Nav`, `PageLayout` (the page-chrome
  contract).
- `src/adapters/` -- `react-router`, `sonner`, `themed-sonner`. Intentionally
  **no barrel**: a barrel would pull optional peers into every app.
- `src/flow/` -- React Flow canvas/editor (`FlowCanvas.tsx`), pure layout
  helpers (`model.ts`), `flow.css`.
- `src/forms/` -- React Hook Form bridge (`RhfField`/`RhfTextField`/
  `RhfSelectField`/`RhfTextareaField` over the existing `Field` primitives,
  `applyServerFieldErrors`, the `formErrorsToSummaryItems` adapter for the
  existing `ErrorSummary`, and a `zodResolver` re-export), exported only as the
  `./forms` subpath behind the optional `react-hook-form`/`zod`/
  `@hookform/resolvers` peers; the main barrel never imports it.
- `src/hooks/` -- `useTheme` and related hooks.
- `src/lib/` -- `cn`, graph token helpers.
- `src/styles/` -- `tokens.tokens.json` (DTCG source of truth for the shared
  tokens), `tokens.css` (**generated** from it by
  `scripts/generate-tokens.mjs`; never hand-edit), and `theme.css` (`@theme
  inline` mapping, typography, focus ring, skip link).
- `src/test/` -- Vitest setup, the axe accessibility helper, the shared HTTP
  conformance suite and the canonical error-envelope fixture (`errorEnvelopes`).
- `src/index.ts` -- main barrel, **generated** from `src/component-manifest.json`
  by `scripts/generate-barrel.mjs` (`pnpm generate-barrel`); never hand-edit it.
  `src/router.tsx` and `src/theme-init.ts` are separate entry points.
  Subpath exports are declared in `package.json` (`./flow`, `./flow/model`,
  `./forms`, `./router`, `./styles/*`, `./adapters/*`, `./theme-init`, plus the
  other public source/tooling subpaths listed there).

### Manifest and barrel contract

`src/component-manifest.json` is the single registration step: one row per
barrel export block (`name`, `entry`, `exports`, optional `story`/`multiline`),
plus `barrel: false` + `peer` rows for the optional-peer subpath-only entries
(`flow`, `flow/model`, the `adapters/*` wrappers) -- that declaration replaces
the old implicit rule.

`pnpm run check:manifest` is bi-directional and fails when the manifest, the
barrel, or the `package.json` export declarations drift apart, including:

- a missing story file;
- an undeclared extra/reverse `package.json` `exports` key (only `.`,
  `./package.json`, and the documented allowlist of intentional
  source/tooling patterns are exempt);
- a manifest-declared export name that is absent or type-mismatched in the
  entry module (parsed with TS-7-safe `oxc-parser`, never the TypeScript 7
  compiler API).

`./router` is in both the barrel and the subpaths: `src/router.tsx` itself
imports no `react-router-dom` -- only `src/adapters/react-router` does, and
that adapter is subpath-only.

## Storybook

`.storybook/` holds Storybook config, preview styles, and shared stories. The
Host accent toolbar previews each host app's real accent scale
(`.storybook/host-themes.ts`, **generated** by `scripts/storybook-themes.mjs`
from the committed consumer snapshots in `scripts/fixtures/host-accents/` --
verbatim copies of each app's `web/src/accent.css`) stacked on the light/dark
Theme toolbar.

## Scripts

- `check-tokens.mjs` -- the design-token guardrail. Also runs against a
  consumer tree, e.g.
  `node node_modules/@jakeperalta7/ui-components/scripts/check-tokens.mjs src`
  from a host `web/`.
- `check-contrast.mjs` -- the WCAG contrast gate; optionally run against a
  host accent file.
- `check-bundle.mjs` -- the entry-chunk budget check shared with the hosts;
  supports `--base`/`--budget`/`--list-chunks`.
- `check-icons.mjs` -- the shared-icon/public-dir guardrail; in this repo it
  runs against the fixture host in `scripts/fixtures/host`, from a host `web/`
  it takes the host root as its argument.
- `generate-barrel.mjs` -- manifest to `src/index.ts` generator/drift checker,
  tested by `generate-barrel.test.mjs`.
- `check-presentational-layer.mjs` -- presentational-layer guard: `src/ui/**`
  and `src/layout/**` production modules must not import `lib/http`,
  `lib/query-client`, `lib/openapi`, router/optional-peer adapters, or `flow/`;
  tested by `check-presentational-layer.test.mjs`.
- `storybook-themes.mjs` -- consumer accent snapshots to
  `.storybook/host-themes.ts` generator/freshness checker, tested by
  `storybook-themes.test.mjs`.
- `generate-tokens.mjs` -- DTCG `tokens.tokens.json` to
  `src/styles/tokens.css` generator/freshness checker, tested by
  `generate-tokens.test.mjs`.
- `generate-android-tokens.mjs` -- the same DTCG source to committed Kotlin
  under `android/tokens`, generator/freshness checker tested by
  `generate-android-tokens.test.mjs`.
- `check-deprecated-aliases.mjs` -- fails on internal use of the deprecated
  Badge `tone`/`BadgeTone`, MenuItem `destructive`, Field `htmlFor`, and adapter
  `usePathname()` aliases; tested by `check-deprecated-aliases.test.mjs`.
- `check-storybook-a11y.mjs` -- Playwright + axe-core over the built Stories,
  serious/critical gate with a narrow in-script waiver table; tested by
  `check-storybook-a11y.test.mjs`.

There is no `lint:tokens` script; the token guardrail is `check:tokens`.

## Shared host tooling

`tooling/` is shared host tooling, exported as `./tooling/*` so hosts stop
copy-pasting config: `dedupe.mjs`, `shared-icons.mjs`, `theme-init.mjs`,
`host-vite.mjs` (`createHostViteConfig`), `vitest.mjs`
(`createHostVitestConfig`), `playwright.mjs` (`createHostPlaywrightConfig` plus
responsive/a11y spec helpers), `check-query-keys.mjs` (the query-key ownership
guard), `tsconfig.base.json` and `biome.base.json` shared bases,
`theme-snippet.html` (canonical index.html head snippet), and `tooling.d.ts`
(shared declarations for the `.mjs` modules). Adoption contracts,
special-case parameterization, and the mcp-gateway legacy theme-key exception
are documented in [tooling/README.md](../tooling/README.md) -- read it before
changing anything there.

## Token pipeline

`src/styles/tokens.tokens.json` is the single DTCG source of truth.
`src/styles/tokens.css` is generated from it by `scripts/generate-tokens.mjs`;
change the JSON `$value`, run `pnpm run generate:tokens` and
`pnpm run generate:tokens-android`, and commit the JSON with both regenerated
outputs. HSL channel triples stay verbatim in the JSON (never hex) because
consumers compose `hsl(var(--name) / alpha)`. The Kotlin layer keeps the same
triples as `HslColor` and composes alpha through `Color.hsl`. Never hand-edit
the generated CSS or Kotlin token files; `check:tokens-dtcg` and
`check:tokens-android` catch that drift.

## Consumption contract

The six consumer apps -- **ampy3, anchor, dispatch, dossier, mcp-gateway,
plogger** -- consume the published npm package `@jakeperalta7/ui-components`
(exact-pinned in each `web/package.json`, never ranges), imported through the
`@ui` alias pointing at the installed package's `src` barrel
(`node_modules/@jakeperalta7/ui-components/src`). No host consumes a
`web/ui-components` git submodule anymore; Dossier migrated from that submodule
to the npm package. Each app's Vite/Tailwind build compiles the TypeScript
source directly; there is no build artifact to keep in sync. Bump a package
pin deliberately one host at a time with its lockfile.

- Global stylesheet contract: exactly four imports in order -- `tailwindcss`,
  `tw-animate-css`, `tokens.css`, `theme.css` -- plus an `@source` pointing at
  the installed package `src`
  (`../node_modules/@jakeperalta7/ui-components/src` from the host stylesheet)
  so Tailwind sees utilities used inside the package.
- Apps may override **only** `--accent-50/100/500/600/700` and `--accent-fg`,
  in light and dark, imported after the shared styles. All other tokens,
  layout, and typography come from the library.
- `web/icons` remains a commit-pinned git submodule in **ampy3, dispatch,
  dossier, mcp-gateway, plogger** (Anchor keeps a plain `web/icons` directory):
  update with `cd web/icons && git fetch origin && git checkout origin/main`,
  then stage `web/icons` in the parent and commit. Hosts using the icons
  submodule need `--recurse-submodules` clones, CI `submodules: true`, and
  populated submodule checkouts for Docker builds.

The library compiles with TypeScript `^7.0.2`, React `^19.3.1`, and Vite
`^8.4.2`, aligned with the consumer apps' ecosystem matrix. Lint/format is
Biome (`biome check .` / `biome format --write .`); there is no ESLint config.
Repo-side manifest/export and import-boundary guards parse TypeScript with the
pinned `oxc-parser` devDependency, never the TypeScript 7 compiler API
(TS 7.0 exposes none).

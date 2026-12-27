# AGENTS.md

## Purpose

Shared React UI library for the ui-components product family: primitives, app layouts, router/theme/toast adapters, a React Flow canvas, design tokens, and an Android Compose kit. The web library is consumed from source and published to npm as `@jakeperalta7/ui-components` (version in `package.json`) with no build step. The Android modules publish through a human-gated Maven Central path (`android-v*` tags; `0.1.0` is live and exact-pinned by Dispatch). The web library compiles with TypeScript `^7.0.2`, React `^19.3.1`, Vite `^8.4.2`; lint/format is Biome (no ESLint config); manifest/import guards use pinned `oxc-parser`, never the TypeScript 7 compiler API. Web details: [docs/web.md](docs/web.md); Android details: [docs/android.md](docs/android.md) and [android/AGENTS.md](android/AGENTS.md).

Never read or print `.env`, secrets, tokens, or resolved credentials. Never commit keys, tokens, passphrases, or signed release artifacts. Never push, tag, publish, release, or bump a release version without explicit human approval; nothing publishes automatically from local commands.

## Repository layout

- `src/ui/` -- UI primitives; colocated `*.stories.tsx` (CSF3) and tests.
- `src/layout/` -- `AppLayout`, `Nav`, `PageLayout` (the page-chrome contract).
- `src/adapters/` -- `react-router`, `sonner`, `themed-sonner`; intentionally **no barrel** (a barrel would pull optional peers into every app).
- `src/flow/` -- React Flow canvas/editor and pure layout helpers; `src/forms/` -- RHF/Zod bridge exported only via `./forms` behind optional peers; never through the main barrel.
- `src/hooks/`, `src/lib/` -- theme hooks and shared helpers (`cn`, graph token helpers).
- `src/styles/` -- `tokens.tokens.json` (DTCG source of truth), generated `tokens.css` (never hand-edit; `scripts/generate-tokens.mjs`), `theme.css`.
- `src/index.ts` -- generated main barrel from `src/component-manifest.json` (`pnpm generate-barrel`); never hand-edit. `src/router.tsx` and `src/theme-init.ts` are separate entries; subpaths live in `package.json`; `check:manifest` is bidirectional (see [docs/web.md](docs/web.md)).
- `src/test/` -- Vitest setup, axe helper, shared HTTP conformance suite and `errorEnvelopes` fixture.
- `scripts/` -- shared/published checks (`check-tokens`, `check-contrast`, `check-bundle`, `check-icons`) plus local generators/gates (tokens, Android tokens, barrel, storybook themes, deprecated aliases, presentational layer, Storybook a11y); details in [docs/web.md](docs/web.md).
- `tooling/` -- shared host tooling exported as `./tooling/*`; read [tooling/README.md](tooling/README.md) before changing anything there.
- `.storybook/` -- Storybook config; `.storybook/host-themes.ts` is generated from `scripts/fixtures/host-accents/` by `pnpm generate:storybook-themes`.
- `android/` -- separate Gradle build with `:tokens` and `:kit`; generated Kotlin tokens come from the root DTCG JSON (`pnpm generate:tokens-android`), never hand-edit; see [android/AGENTS.md](android/AGENTS.md), [android/README.md](android/README.md), and [docs/android.md](docs/android.md).
- `docs/android.md` -- long-form Android design-system, release and consumption contract; package-local Android metadata is in `android/README.md`, `android/AGENTS.md`, `android/CHANGELOG.md` and `android/gradle.properties`.

## Commands

All commands run from the repository root unless noted (Node `^20.19.0 || >=22.12.0`; Vite 8 engine floor).

```sh
pnpm install                          # or pnpm install --frozen-lockfile in CI
pnpm run typecheck                    # tsc --noEmit
pnpm run check:tokens                 # token guardrail over src
pnpm run check:tokens-dtcg            # freshness: generated tokens.css vs JSON
pnpm run generate:tokens              # regenerate src/styles/tokens.css from DTCG JSON
pnpm run check:tokens-android         # freshness: generated Kotlin vs DTCG JSON
pnpm run generate:tokens-android      # regenerate Kotlin tokens under android/
pnpm run check:manifest               # drift gate: manifest vs barrel vs package.json subpaths
pnpm run generate-barrel              # regenerate src/index.ts from the manifest
pnpm run check:contrast               # WCAG contrast gate over token pairs
pnpm run check:deprecated-aliases     # fails on internal use of deprecated aliases
pnpm run check:presentational         # src/ui + src/layout import-boundary guard
pnpm run check:icons                  # shared-icon/public-dir guardrail
pnpm run generate:storybook-themes    # regenerate .storybook/host-themes.ts
pnpm run check:storybook-themes       # freshness gate: generated matrix vs fixtures
pnpm run lint                         # Biome check .
pnpm run format                       # Biome format --write .
pnpm test                             # Vitest run with coverage thresholds
pnpm test:fast                        # Vitest run without coverage
pnpm run storybook                    # dev server on :6006
pnpm run build-storybook
pnpm run test:storybook-a11y          # axe over every built story (serious/critical)
```

Android commands (`./gradlew ...`, release verification, Central dry-run) are in [android/AGENTS.md](android/AGENTS.md) and [docs/android.md](docs/android.md). There is no `lint:tokens` script; the token guardrail is `check:tokens`. The contrast gate is `check:contrast` (optionally run against a host accent file). `check-tokens.mjs` also runs against a consumer tree, e.g. `node node_modules/@jakeperalta7/ui-components/scripts/check-tokens.mjs src` from a host `web/`. Token edits: change `$value` in `src/styles/tokens.tokens.json`, keep HSL channel triples verbatim (never hex; consumers compose `hsl(var(--name) / alpha)`), run `pnpm run generate:tokens` and `pnpm run generate:tokens-android`, and commit the JSON with both regenerated outputs.

## Verification

Before committing, run these at minimum: `pnpm run typecheck`, `pnpm run check:tokens`, `pnpm run check:tokens-dtcg`, `pnpm run check:tokens-android` (Node only, no Android SDK), `pnpm run check:contrast`, `pnpm run check:manifest`, `pnpm run check:deprecated-aliases`, and `pnpm run check:presentational`. CI additionally runs `pnpm test` (coverage), `pnpm run check:icons`, `pnpm run check:storybook-themes`, `pnpm run lint`, and `pnpm run build-storybook`; the separate Storybook `storybook-a11y` job runs `pnpm run test:storybook-a11y` over every built story. The path-filtered Android CI workflow (`.github/workflows/android.yml`, JDK 17 + Android SDK 37.1/build-tools 37.0.0) runs Gradle `:tokens`/`:kit` tests (including Robolectric Compose UI tests, JVM only, no emulator; see `docs/android.md`), assemble, lint, and the unsigned publishing smoke when `android/**` or the token pipeline changes; a change is not verified until all applicable gates pass.

If a freshness gate reports drift, run the matching generator (`generate-barrel`/`generate:tokens`/`generate:tokens-android`/`generate:storybook-themes`) and commit the regenerated output with its source. Never commit keys, tokens or signed release artifacts, and never push `android-v*` tags or upload to Maven Central without explicit human approval.

## Conventions

- **Additive APIs only.** New props/aliases are fine; do not break existing component APIs. Keep stories and tests colocated with the component; use Vitest + Testing Library and the shared axe helper for a11y checks.
- `cn(...)` is a `tailwind-merge`-backed merger (since 0.2.0) extended with this library's theme utilities: for known utilities the later argument wins (host `className` overrides conflicting component utilities), while unknown utilities (`focus-ring`, arbitrary host classes) pass through to stylesheet cascade.
- One `PageLayout` per screen; `PageHeader` only for sections inside it. Custom controls use the `focus-ring` class instead of a ring color.
- No raw hex/HSL/RGB colors, `!important`, Tailwind `!` prefixes, arbitrary layout values, or local look-alike tokens. The guardrail enforces this; `ui-token-allow` is a line-scoped escape hatch for intentional brand assets only.
- Keep optional peers optional: import peer-gated entries only via subpaths (`./flow`, `./flow/model`, `./forms`, `./adapters/*`), never through the main barrel; multi-peer subpaths declare a `peers` array. (`./router` is also a barrel row, but `src/router.tsx` is framework-agnostic and imports no `react-router-dom`.) Details in [docs/web.md](docs/web.md).
- Keep the presentational layer isolated: production files under `src/ui/**` and `src/layout/**` must not import `lib/http`, `lib/query-client`, `lib/openapi`, router/optional-peer adapters, or `src/flow/**`; stories/tests may mount adapters for demos and are excluded from the guard.
- Add or amend a row in `src/component-manifest.json`, run `pnpm run generate-barrel`, and commit the manifest and regenerated `src/index.ts` together; never hand-edit the barrel. `check:manifest` catches story-file, bidirectional `package.json` exports, and declared-export drift.
- Change shared tokens only through `src/styles/tokens.tokens.json`; run `pnpm run generate:tokens` and `pnpm run generate:tokens-android` and commit the JSON with both outputs. Never hand-edit generated CSS or Kotlin token files. Keep HSL triples verbatim (no hex), and Kotlin `HslColor` composes alpha through `Color.hsl`.
- Android token module is web-free (`:tokens` must not import `android.*`); app accents are an `AccentScale` parameter, never a token fork. `:kit` is app-independent: no user-facing English copy, app status/priority/due semantics, brand marks, or dynamic color.

## Publication and versioning

- npm publish runs only from `.github/workflows/publish.yml` on a `v*` tag; the tag must match `package.json` `version`. Do not push tags or publish from local runs. Consumers exact-pin `@jakeperalta7/ui-components` (not ranges); bump one host at a time with its lockfile.
- Android release tags are `android-v<kitVersion>` (`kitVersion` in `android/gradle.properties`), independent of web `v*` tags; publishing is a human-gated Maven Central (`USER_MANAGED`) upload. Never push `android-v*` tags, upload to Central, or bump `kitVersion` without explicit human approval. Verification-metadata/keyring contract is in [docs/android.md](docs/android.md).
- Consumer contract highlights (full details in README and [docs/web.md](docs/web.md)): six apps (ampy3, anchor, dispatch, dossier, mcp-gateway, plogger) consume the npm package via the `@ui` alias pointing at installed `src`; the global stylesheet imports exactly `tailwindcss`, `tw-animate-css`, `tokens.css`, `theme.css` in order plus `@source` for the package `src`; apps may override only `--accent-50/100/500/600/700` and `--accent-fg` in light and dark. `web/icons` remains a commit-pinned submodule in ampy3, dispatch, dossier, mcp-gateway, plogger (Anchor keeps a plain `web/icons` directory): update via `cd web/icons && git fetch origin && git checkout origin/main`, stage `web/icons` in the parent and commit; host clones, CI and Docker builds need submodules populated.

## Documented deviations

- The npm package publishes TypeScript source via `package.json` `exports` (no build/dist step); `src/` is both the published public API and its types. `tooling/` and the host-facing check scripts listed in `files` are published with the package; `tooling/README.md` stays package-local because npm ships `tooling/`.
- CI-wired check/generator scripts live in `scripts/` rather than `tools/` because `scripts/check-bundle.mjs`, `check-contrast.mjs`, `check-icons.mjs` and `check-tokens.mjs` are part of the published npm `files` surface invoked by host apps; `scripts/` also holds the repo-local gates/generators and has no unowned root scripts.
- The Android subproject is an independently released Gradle build under `android/` with package-local `README.md`, `AGENTS.md`, `CHANGELOG.md` and `kitVersion` in `android/gradle.properties`; long-form docs live in `docs/android.md`. This is a shared library repo, so there is no `app/`, `web/`, `compose.yaml`, `deploy/` or `contracts/`.

## Toolchain baseline and exceptions

The ecosystem baseline is recorded in the hub's `docs/toolchain-baseline.md` (XAPP-09/EAB-8). Dependency updates use Dependabot (`.github/dependabot.yml`) with only the `npm` and `github-actions` groups; there is no Renovate config and no local `docs/toolchain.md`.

- `Node runtime`: CI and publish workflows run Node `24`, not the baseline `26`; `package.json` keeps the library's engine floor `^20.19.0 || >=22.12.0` for consumers.
- `Android toolchain`: AGP 9.4.1's built-in Kotlin and matching Compose compiler plugin are `2.2.10`, while the ecosystem matrix pins Kotlin `2.4.21` (`org.jetbrains.kotlin.android` 2.4.21 is incompatible with AGP 9's new DSL). `docs/android.md` records the convergence trigger; re-check on every AGP/Compose BOM bump. The hub's `docs/toolchain-baseline.md` has no Android/Kotlin rows yet; a hub follow-up should register this exception.
- No Python, PostgreSQL, uv or Docker toolchain exists in this repo, so those baseline rows do not apply. `pnpm` is `12.21.0` and matches the baseline.

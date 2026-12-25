# AGENTS.md

## Purpose

Shared React UI library for the ui-components product family: primitives, app layouts, router/theme/toast adapters, a React Flow canvas, and design tokens. The **web** library is consumed from source and published to npm as `@jakeperalta7/ui-components` (currently 2.2.0) TypeScript source with no build step — consumers compile `src/` themselves, so there is no build artifact to keep in sync (see [Documented deviations](#documented-deviations)). The **Android** modules (`:tokens`, `:kit`) publish through a human-gated Maven Central path (`io.github.jakeperalta7.uicomponents:{tokens,kit}`, `android-v*` tags); release `0.1.0` (`android-v0.1.0`, tag at `e625d1f`, Central deployment `17cc6c14-8240-4db9-9dbf-fc9ac9291b8a`, release key primary `D029DB1C1A45D41AECB9B583BB64C3F5CD029787` / signing subkey `7E900E149F82FEF29A2CB793CBDD775D0B1E9FB5`, anonymously verified on repo1) is live and exact-pinned by Dispatch; future releases require explicit human approval and nothing publishes automatically.

## Repository layout

- `src/ui/` — UI primitives (Button, Badge, Alert, Card, Menu, Popover, Combobox, Tabs, Meter, Stamp, …). Stories (`*.stories.tsx`, CSF3) and tests are colocated.
- `src/layout/` — `AppLayout`, `Nav`, `PageLayout` (the page-chrome contract).
- `src/adapters/` — `react-router`, `sonner`, `themed-sonner`. Intentionally **no barrel**: a barrel would pull optional peers into every app.
- `src/flow/` — React Flow canvas/editor (`FlowCanvas.tsx`), pure layout helpers (`model.ts`), `flow.css`.
- `src/forms/` — React Hook Form bridge (`RhfField`/`RhfTextField`/`RhfSelectField`/`RhfTextareaField` over the existing `Field` primitives, `applyServerFieldErrors`, the `formErrorsToSummaryItems` adapter for the existing `ErrorSummary`, and a `zodResolver` re-export), exported only as the `./forms` subpath behind the optional `react-hook-form`/`zod`/`@hookform/resolvers` peers; the main barrel never imports it.
- `src/hooks/` — `useTheme` and related hooks.
- `src/lib/` — `cn`, graph token helpers.
- `src/styles/` — `tokens.tokens.json` (DTCG source of truth for the shared tokens), `tokens.css` (**generated** from it by `scripts/generate-tokens.mjs`; never hand-edit), and `theme.css` (`@theme inline` mapping, typography, focus ring, skip link).
- `android/` — Android design-system build (Gradle 9.8.2 wrapper, AGP 9.4.1 with its built-in Kotlin 2.2.10 and the matching Compose compiler plugin 2.2.10, Compose BOM 2026.11.01, `compileSdk` 37.1, `minSdk` 24) with two library modules: `:tokens` (`io.github.jakeperalta7.uicomponents.tokens`) and `:kit` (`io.github.jakeperalta7.uicomponents.kit`, Compose UI; depends `api(project(":tokens"))`). The ecosystem matrix pins Kotlin 2.4.21; AGP 9's built-in compiler is 2.2.10 and `org.jetbrains.kotlin.android` 2.4.21 is incompatible with AGP 9's new DSL, so the skew is deliberate and tracked in `docs/android.md` (convergence trigger: AGP built-in Kotlin `>= 2.4.x` or explicit external KGP 2.4.x support on the new DSL; re-check each AGP/BOM bump). `tokens/src/main/kotlin/.../Generated*Tokens.kt` is **generated** from `src/styles/tokens.tokens.json` by `scripts/generate-android-tokens.mjs`; hand-written support types (`HslColor`, `TokenTypes`, `AccentScale`) sit beside it. `tokens/src/test/kotlin/...` proves the generated layer compiles on the JVM and keeps representative WCAG contrast pairs. `kit/` holds the generic presentational layer built on it: `EcosystemTheme` (Material 3 scheme from tokens + app `AccentScale`, no dynamic color), typography/shapes/spacing/tokens composition locals, high-contrast/reduce-motion/insets helpers, scaffold/top bar/rows/buttons/fields/chips/avatar/states primitives, local `ImageVector` icons, and JVM tests for the palette contrast matrix and token mappings. `EcosystemTextField` uses Compose's state-based `TextFieldState` + `OutputTransformation` API (no deprecated `VisualTransformation` in the new overload) with a source-compatible value/transform overload in `EcosystemFields.kt`; `:kit:test` also runs Robolectric 4.18.1 Compose UI tests (test/debug-only deps `org.robolectric:robolectric`, `ui-test-junit4`, `ui-test-manifest` aligned to the BOM; never published) for semantics/`onClickLabel`, 48 dp touch targets, 200% font-scale avatar/chip layout, top-bar inset background padding, live regions, reduced-motion skeleton and text field transformations. It ships no app strings, domain composites or brand marks. Publishing is configured by `android/gradle/publishing.gradle` for both modules: coordinates `io.github.jakeperalta7.uicomponents:{tokens,kit}:<kitVersion>` (single version source `kitVersion` in `android/gradle.properties`, release tag `android-v<kitVersion>` independent of web `v*`), AGP release variant with sources/javadoc jars and Gradle Module Metadata, POM metadata (MIT, URL, SCM, developers), conditional in-memory/local-gpg PGP signing, and the `android/build/staging-deploy` file repo/publishToMavenLocal dry-run path. The Compose BOM stays build/test-internal (never in published POM/.module; `api` Compose deps carry explicit versions). `android/scripts/verify-release.sh`/`.ps1` check tag/version parity, coordinates, POM/module metadata and signatures; `android/scripts/central-portal-upload.sh` builds the Central bundle (`--dry-run` offline) and drives the human-approved Portal `USER_MANAGED` upload; `.github/workflows/android.yml` is path-filtered Android CI (Node token checks, Gradle tests/assemble/lint, unsigned publish smoke), and `.github/workflows/android-publish.yml` is the tag-only publish job in the protected `android-maven-central` environment. Publishing/release gates and the consumption contract (exact pin plus committed Gradle verification metadata/keyring; Dispatch's metadata bootstrap is a deferred follow-up) are documented in `docs/android.md` and hub ADR 0028.
- `docs/android.md` -- long-form Android design-system, release and consumption contract; package-local Android metadata is in `android/README.md`, `android/AGENTS.md`, `android/CHANGELOG.md` and `android/gradle.properties`.
- `src/test/` — Vitest setup, the axe accessibility helper, the shared HTTP conformance suite and the canonical error-envelope fixture (`errorEnvelopes`).
- `src/index.ts` — main barrel, **generated** from `src/component-manifest.json` by `scripts/generate-barrel.mjs` (`pnpm generate-barrel`); never hand-edit it. The manifest is the single registration step: one row per barrel export block (`name`, `entry`, `exports`, optional `story`/`multiline`), plus `barrel: false` + `peer` rows for the optional-peer subpath-only entries (`flow`, `flow/model`, the `adapters/*` wrappers) — that declaration replaces the old implicit rule. `src/router.tsx` and `src/theme-init.ts` are separate entry points. Subpath exports are declared in `package.json` (`./flow`, `./flow/model`, `./forms`, `./router`, `./styles/*`, `./adapters/*`, `./theme-init`); `pnpm check:manifest` is bi-directional and fails when the manifest, the barrel, or those `package.json` declarations drift apart — including a missing story file, an undeclared extra/reverse `package.json` `exports` key (only `.`, `./package.json`, and the documented allowlist of intentional source/tooling patterns are exempt), or a manifest-declared export name that is absent/type-mismatched in the entry module (parsed with TS-7-safe `oxc-parser`, never the TypeScript 7 compiler API). (`./router` is in both the barrel and the subpaths: `src/router.tsx` itself imports no `react-router-dom` — only `src/adapters/react-router` does, and that adapter is subpath-only.)
- `.storybook/` — Storybook config, preview styles, shared stories. The Host accent toolbar previews each host app's real accent scale (`.storybook/host-themes.ts`, **generated** by `scripts/storybook-themes.mjs` from the committed consumer snapshots in `scripts/fixtures/host-accents/` — verbatim copies of each app's `web/src/accent.css`) stacked on the light/dark Theme toolbar.
- `scripts/` — `check-tokens.mjs` (the design-token guardrail), `check-contrast.mjs` (the WCAG contrast gate), `check-bundle.mjs` (the entry-chunk budget check shared with the hosts; `--base`/`--budget`/`--list-chunks`), `check-icons.mjs` (the shared-icon/public-dir guardrail; in this repo it runs against the fixture host in `scripts/fixtures/host`, from a host `web/` it takes the host root as its argument), `generate-barrel.mjs` (manifest → `src/index.ts` generator/drift checker, tested by `generate-barrel.test.mjs`), `check-presentational-layer.mjs` (presentational-layer guard: `src/ui/**` and `src/layout/**` production modules must not import `lib/http`, `lib/query-client`, `lib/openapi`, router/optional-peer adapters, or `flow/`; tested by `check-presentational-layer.test.mjs`), and `storybook-themes.mjs` (consumer accent snapshots → `.storybook/host-themes.ts` generator/freshness checker, tested by `storybook-themes.test.mjs`); `generate-tokens.mjs` (DTCG `tokens.tokens.json` → `src/styles/tokens.css` generator/freshness checker, tested by `generate-tokens.test.mjs`), `generate-android-tokens.mjs` (the same DTCG source → committed Kotlin under `android/tokens`, generator/freshness checker tested by `generate-android-tokens.test.mjs`), `check-deprecated-aliases.mjs` (fails on internal use of the deprecated Badge `tone`/`BadgeTone`, MenuItem `destructive`, Field `htmlFor`, and adapter `usePathname()` aliases; tested by `check-deprecated-aliases.test.mjs`), and `check-storybook-a11y.mjs` (Playwright + axe-core over the built Storybook, serious/critical gate with a narrow in-script waiver table; tested by `check-storybook-a11y.test.mjs`).
- `tooling/` — shared host tooling, exported as `./tooling/*` so hosts stop copy-pasting config: `dedupe.mjs`, `shared-icons.mjs`, `theme-init.mjs`, `host-vite.mjs` (`createHostViteConfig`), `vitest.mjs` (`createHostVitestConfig`), `playwright.mjs` (`createHostPlaywrightConfig` + responsive/a11y spec helpers), `check-query-keys.mjs` (the query-key ownership guard), `tsconfig.base.json` + `biome.base.json` shared bases, `theme-snippet.html` (canonical index.html head snippet), and `tooling.d.ts` (shared declarations for the `.mjs` modules). Adoption contracts, special-case parameterization, and the mcp-gateway legacy theme-key exception are documented in `tooling/README.md` — read it before changing anything here.

## Commands

All commands run from the repository root (Node `^20.19.0 || >=22.12.0`; Vite 8 engine floor).

```sh
pnpm install                          # or pnpm install --frozen-lockfile in CI
pnpm run typecheck                    # tsc --noEmit
pnpm run check:tokens                 # token guardrail over src
pnpm run generate-barrel              # regenerate src/index.ts from the manifest
pnpm run check:manifest               # drift gate: manifest vs barrel vs package.json subpaths
pnpm run check:contrast               # WCAG contrast gate over token pairs
pnpm run check:deprecated-aliases     # fails on internal use of deprecated aliases
pnpm run check:presentational         # src/ui + src/layout import-boundary guard
pnpm run lint                         # Biome check .
pnpm run format                       # Biome format --write .
pnpm test                             # Vitest run with coverage thresholds
pnpm test:fast                        # Vitest run without coverage
pnpm run generate:storybook-themes    # regenerate .storybook/host-themes.ts from host-accents fixtures
pnpm run check:storybook-themes       # freshness gate: generated matrix vs fixtures
pnpm run generate:tokens              # regenerate src/styles/tokens.css from the DTCG JSON
pnpm run check:tokens-dtcg            # freshness gate: generated tokens.css vs JSON
pnpm run generate:tokens-android      # regenerate the Kotlin token layer under android/
pnpm run check:tokens-android         # freshness gate: generated Kotlin vs DTCG JSON
cd android && ./gradlew :tokens:test :tokens:assembleDebug :kit:test :kit:assembleDebug :kit:lintDebug  # Android module proof (Studio JBR + ANDROID_HOME; :kit:test includes JVM + Robolectric Compose UI tests, no emulator)
cd android && ./gradlew :tokens:publishAllPublicationsToStagingDeployRepository :kit:publishAllPublicationsToStagingDeployRepository && bash scripts/verify-release.sh --allow-unsigned  # Android unsigned publishing proof (file repo)
cd android && bash scripts/verify-release.sh --tag android-v0.1.0 --gpg-verify  # Verify signed staging (after signed publish with ORG_GRADLE_PROJECT_signing*)
cd android && bash scripts/central-portal-upload.sh --dry-run  # Build Central bundle locally (no network/token)
pnpm run storybook                    # dev server on :6006
pnpm run build-storybook
pnpm run test:storybook-a11y          # axe over every built Storybook story
pnpm run test:storybook-a11y          # axe over every built Storybook story (serious/critical gate)
```

There is no `lint:tokens` script; the token guardrail is `check:tokens`. The contrast gate is `check:contrast` (`scripts/check-contrast.mjs`, optionally run against a host accent file). `check-tokens.mjs` also runs against a consumer tree, e.g. `node node_modules/@jakeperalta7/ui-components/scripts/check-tokens.mjs src` from a host `web/`. `src/styles/tokens.css` is generated from `src/styles/tokens.tokens.json`: edit the JSON `$value`, run `pnpm run generate:tokens`, and commit both files. HSL channel triples stay verbatim in the JSON (never hex) because consumers compose `hsl(var(--name) / alpha)`.

## Verification

Before committing, run `pnpm run typecheck`, `pnpm run check:tokens`, `pnpm run check:tokens-dtcg`, `pnpm run check:tokens-android`, `pnpm run check:contrast`, `pnpm run check:manifest`, `pnpm run check:deprecated-aliases`, and `pnpm run check:presentational` at minimum; CI additionally runs `pnpm test`, `pnpm run lint`, `pnpm run check:icons`, `pnpm run check:storybook-themes`, and `pnpm run build-storybook` (plus the separate Storybook `storybook-a11y` job, which runs `test:storybook-a11y` over every built story). The verify job also runs `check:tokens-android` (Node only, no Android SDK); the Gradle `:tokens`/`:kit` checks are run by the path-filtered Android CI workflow (`.github/workflows/android.yml`, JDK 17 + Android SDK 37.1/build-tools 37.0.0), which also smoke-tests the unsigned publishing path. A change is not verified until all verify-job gates pass plus the Android job when `android/**` or the token pipeline changed. The Android job's `:kit:test` now includes Robolectric-based Compose UI tests (JVM only, SDK 34; first run downloads Robolectric/`android-all`, no emulator or connected device) in addition to the JVM unit tests; see `docs/android.md` for coverage and limitations. If `check:manifest` reports a stale barrel, run `pnpm run generate-barrel` and commit the regenerated `src/index.ts` with the manifest change. Likewise, if `check:tokens-dtcg` reports a stale `tokens.css`, run `pnpm run generate:tokens` and commit the regenerated CSS with the JSON change; if `check:tokens-android` reports stale Kotlin, run `pnpm run generate:tokens-android` and commit the regenerated Kotlin with the JSON change. Android publishing/verification commands (`publishAllPublicationsToStagingDeployRepository`, `verify-release.sh`, `central-portal-upload.sh --dry-run`) are documented in `docs/android.md` (package-local pointers in `android/README.md`, `android/AGENTS.md`, `android/CHANGELOG.md`); never commit keys, tokens or signed release artifacts to the repo, and never push `android-v*` tags or upload to Central without explicit human approval.

## Conventions

- **Additive APIs only.** New props/aliases are fine; do not break existing component APIs.
- Keep stories and tests colocated with the component; use Vitest + Testing Library and the shared axe helper for a11y checks.
- `cn(...)` is a `tailwind-merge`-backed merger (since 0.2.0), extended with this library's theme utilities: for utilities it knows, the later argument wins (so a host `className` overrides conflicting component utilities), while unknown utilities (`focus-ring`, arbitrary host classes) pass through and fall back to stylesheet cascade.
- One `PageLayout` per screen; `PageHeader` only for sections inside it. Custom controls use the `focus-ring` class instead of a ring color.
- No raw hex/HSL/RGB colors, `!important`, Tailwind `!` prefixes, arbitrary layout values, or local look-alike tokens. The guardrail enforces this; `ui-token-allow` is a line-scoped escape hatch for intentional brand assets only.
- Keep optional peers optional: the manifest marks the peer-gated entries `barrel: false` (flow, forms, + the sonner/react-router adapters; multi-peer subpaths declare a `peers` array) — import those through their subpaths, never through the main barrel. (The `router` barrel row is the exception: `src/router.tsx` is framework-agnostic and imports no `react-router-dom`.)
- Keep the presentational layer isolated: production files under `src/ui/**` and `src/layout/**` must not import `lib/http`, `lib/query-client`, `lib/openapi`, router/optional-peer adapters (`src/adapters/**`, `react-router-dom`, ...), or `src/flow/**`. `pnpm run check:presentational` fails on these edges; stories/tests may mount adapters for demos and are excluded from the guard.
- Add a component/component export: add or amend a row in `src/component-manifest.json`, run `pnpm run generate-barrel`, and commit the manifest and the regenerated `src/index.ts` together. Never hand-edit the generated barrel; `check:manifest` exists to catch exactly that drift, includes story-file existence, bi-directional `package.json` `exports` checks (with a documented allowlist for `.`, `./package.json`, and intentional source/tooling patterns), and declared-export existence in each entry module (via TS-7-safe `oxc-parser`).
- Change a shared token: edit its `$value` in `src/styles/tokens.tokens.json`, run `pnpm run generate:tokens` and `pnpm run generate:tokens-android`, and commit the JSON with both regenerated outputs. Never hand-edit the generated CSS or the generated Kotlin token files; `check:tokens-dtcg` and `check:tokens-android` catch exactly that drift. Keep HSL channel triples verbatim (no hex conversion) so `hsl(var(--x) / alpha)` composition keeps working; the Kotlin layer keeps the same triples as `HslColor` and composes alpha through `Color.hsl`.
- The Android token module is web-free by design: `:tokens` must not import `android.*` (only Compose graphics/unit types) so a later Kotlin Multiplatform move is mechanical. App accents are an `AccentScale` parameter, never a token fork. `:kit` is app-independent: no user-facing English copy (callers pass strings/resources or slots), no app status/priority/due semantics (generic tones only), no brand marks, and no dynamic color.

## Documented deviations

- The npm package publishes TypeScript source via `package.json` `exports` (no
  build/dist step); `src/` is both the published public API and its types.
  `tooling/` and the host-facing check scripts listed in `files` are published
  with the package; `tooling/README.md` stays package-local because npm ships
  `tooling/`.
- CI-wired check/generator scripts live in `scripts/` rather than `tools/`
  because `scripts/check-bundle.mjs`, `check-contrast.mjs`, `check-icons.mjs`
  and `check-tokens.mjs` are part of the published npm `files` surface invoked
  by host apps; `scripts/` also holds the repo-local gates/generators and has
  no unowned root scripts.
- The Android subproject is an independently released Gradle build under
  `android/` with package-local `README.md`, `AGENTS.md`, `CHANGELOG.md` and
  `kitVersion` in `android/gradle.properties`; long-form docs live in
  `docs/android.md`. It is a shared library repo, so there is no
  `app/`, `web/`, `compose.yaml`, `deploy/` or `contracts/`.

## Consumption

The six consumer apps — **ampy3, anchor, dispatch, dossier, mcp-gateway, plogger** — consume the published npm package `@jakeperalta7/ui-components` (currently exact-pinned at `2.2.0` in `web/package.json`), imported through the `@ui` alias pointing at the installed package's `src` barrel (`node_modules/@jakeperalta7/ui-components/src`). No host consumes a `web/ui-components` git submodule anymore; Dossier migrated from that submodule to the npm package. Each app's Vite/Tailwind build compiles the TypeScript source directly; there is no build artifact to keep in sync.

- Global stylesheet contract: exactly four imports in order — `tailwindcss`, `tw-animate-css`, `tokens.css`, `theme.css` — plus an `@source` pointing at the installed package `src` (`../node_modules/@jakeperalta7/ui-components/src` from the host stylesheet) so Tailwind sees utilities used inside the package.
- Apps may override **only** `--accent-50/100/500/600/700` and `--accent-fg`, in light and dark, imported after the shared styles. All other tokens, layout, and typography come from the library.
- Package pins are exact versions, not ranges; bump deliberately one host at a time with its lockfile. `web/icons` remains a commit-pinned git submodule in **ampy3, dispatch, dossier, mcp-gateway, plogger** (Anchor keeps a plain `web/icons` directory): update with `cd web/icons && git fetch origin && git checkout origin/main`, then stage `web/icons` in the parent and commit. Hosts using the icons submodule need `--recurse-submodules` clones, CI `submodules: true`, and populated submodule checkouts for Docker builds.

The library compiles with TypeScript `^7.0.2`, React `^19.3.1`, and Vite `^8.4.2`, aligned with the consumer apps' ecosystem matrix. Lint/format is Biome (`biome check .` / `biome format --write .`); there is no ESLint config. Repo-side manifest/export and import-boundary guards parse TypeScript with the pinned `oxc-parser` devDependency, never the TypeScript 7 compiler API (TS 7.0 exposes none).

## Toolchain baseline and exceptions

The ecosystem baseline is recorded in the hub's `docs/toolchain-baseline.md`
(XAPP-09/EAB-8). Dependency updates use Dependabot
(`.github/dependabot.yml`) with only the `npm` and `github-actions` groups;
there is no Renovate config and no local `docs/toolchain.md`.

Exceptions from the ecosystem baseline:

- `Node runtime`: CI and the publish workflow run Node `24`, not the
  baseline `26`; `package.json` keeps the library's engine floor
  `^20.19.0 || >=22.12.0` for consumers.
- `Android toolchain`: AGP 9.4.1's built-in Kotlin is `2.2.10` (matching the
  Compose compiler plugin), while the ecosystem matrix pins Kotlin `2.4.21`
  (`org.jetbrains.kotlin.android` 2.4.21 is incompatible with AGP 9's new
  DSL). `docs/android.md` records the convergence trigger: revisit when AGP
  ships built-in Kotlin `>= 2.4.x` or supports explicit external KGP 2.4.x on
  the new DSL, and re-check on every AGP/Compose BOM bump. The hub's
  `docs/toolchain-baseline.md` has no Android/Kotlin rows yet; a hub follow-up
  should register this Android baseline/exception.
- No Python, PostgreSQL, uv or Docker toolchain exists in this repo, so those
  baseline rows do not apply.

`pnpm` is `12.21.0` and matches the baseline.

# Changelog

All notable changes to `@jakeperalta7/ui-components` are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/).
Android artifact release notes live in
[android/CHANGELOG.md](android/CHANGELOG.md).

This library is consumed from source via git submodule, so host apps pin it by
commit SHA (or a git tag) rather than by a published npm version. The version
heading below names the changelog entry; the pin is the SHA/tag. From 1.0.1
the library is also published publicly on the npm registry as
`@jakeperalta7/ui-components` (no authentication needed to install);
submodule pinning remains in effect until each host migrates to the registry.

## [Unreleased]

### Added

- Bi-directional manifest/export checks (P0): `scripts/generate-barrel.mjs --check` now fails when a manifest `story` file is missing, when `package.json` `exports` has an undeclared extra subpath or misses a manifest-derived subpath (with a documented allowlist for `.`, `./package.json`, and intentional source/tooling patterns), or when a manifest-declared export name is absent/type-mismatched in its entry module. Entry exports are parsed with the pinned `oxc-parser` devDependency (TS 7-safe, no TypeScript compiler API). Added the `check:presentational` guard (`scripts/check-presentational-layer.mjs`) preventing `src/ui/**` and `src/layout/**` production modules from importing `lib/http`, `lib/query-client`, `lib/openapi`, router/optional-peer adapters, or `flow/`, wired into package scripts and CI; focused negative/positive tests cover each case.
- Android token pipeline (Stage A of the shared Android design system): `scripts/generate-android-tokens.mjs` deterministically emits a committed Kotlin token layer under `android/tokens` (package `io.github.jakeperalta7.uicomponents.tokens`) from the DTCG source `src/styles/tokens.tokens.json`, covering light, dark (overrides plus fully resolved) and reduced-motion modes with `--check` freshness mode and a `--root` test tree. A minimal AGP 9.4.1 Android library build (`android/`) with the Gradle 9.8.2 wrapper, Compose BOM 2026.11.01 and JVM unit tests proves the generated layer compiles and keeps representative WCAG contrast pairs. `AccentScale` carries an app accent override (for example Dispatch amber) instead of forking tokens. New scripts: `generate:tokens-android`, `check:tokens-android`.
- Android Compose kit (first Stage B slice): the `:kit` Android library module under `android/kit` (package `io.github.jakeperalta7.uicomponents.kit`, Compose UI on top of `:tokens`). It provides `EcosystemTheme` (light/dark/high-contrast palettes from the generated tokens plus an `AccentScale` override, a complete Material 3 `ColorScheme` with transparent `surfaceTint` and no dynamic color), `EcosystemTypography`/`EcosystemShapes`/`EcosystemSpacing`/`EcosystemTokens` with composition locals, system-bar/inset and live high-contrast/reduce-motion helpers, and generic presentational primitives: scaffold and content-width wrapper, top app bar with a 48 dp back target and optional scroll hairline, list/section/grouped/settings/property rows, primary/secondary/text/icon buttons, text field, chip/badge/filter pill/key badge/avatar, empty/error/loading/unavailable/error-banner/offline-banner/skeleton states and a divider. All user-facing text is caller-provided (no English copy), tones are generic (`Neutral/Accent/Success/Warning/Danger`), icons are local `ImageVector`s (no `material-icons-extended`), and JVM tests cover the palette/`ColorScheme` contrast matrix in every mode and accent plus the typography/shape/spacing/token mappings.
- Android shared icon set: `EcosystemIcons` in `android/kit` expands from the 5 primitive icons to 28 generic 1.8 dp round-cap/round-join-stroke `ImageVector`s on a 24 dp viewport (no `material-icons-extended`, no brand mark): `ArrowBack`, `ArrowForward`, `ChevronLeft`, `ChevronRight`, `ChevronDown`, `Search`, `Refresh`, `Close`, `Check`, `Info`, `Warning`, `Lock`, `Visibility`, `VisibilityOff`, `Key`, `MoreVert`, `MoreHoriz`, `Add`, `Delete`, `Edit`, `Copy`, `ExternalLink`, `Settings`, `Shield`, `Person`, `ErrorCircle`, `Folder`, `CloudOff`. `EcosystemIconsTest` instantiates every icon and asserts non-empty paths, 1.8 dp round stroke style, 24 dp viewport/default size and distinct non-blank names; app/domain/brand icons remain host-owned.
- Android kit maintenance (EAB-134): `EcosystemTextField` now exposes Compose's state-based text field API (`TextFieldState` + `OutputTransformation`, `KeyboardActionHandler`, `TextFieldLineLimits`) on Compose BOM 2026.11.01 (UI/Foundation 1.13.0, Material3 1.5.0), with the existing `value`/`onValueChange`/`VisualTransformation` overload retained as a source-compatible adapter in `EcosystemFields.kt` (same facade; password/formatting transforms, controlled rejected/normalized edit restoration, keyboard actions including every `ImeAction` and default options resolving to `onDone` on single-line fields preserved; custom `OffsetMapping` not transferred; the handler does not see a platform override of the requested action; external value updates replace text and callbacks only fire on user edits), removing the Compose deprecation warnings. Added a Robolectric 4.18.1 + Compose `ui-test-junit4`/`ui-test-manifest` 1.13.0 JVM UI test harness under `:kit` (test/debug-only, not in published metadata) covering merged row semantics/`onClickLabel`, 48 dp touch targets, avatar/chip layout at 200% font scale, top-bar status-bar inset background padding, live regions and reduced-motion skeleton. Documented the AGP 9.4.1 built-in Kotlin 2.2.10 vs ecosystem 2.4.21 skew and its convergence trigger.
- Android Maven publishing proof + human-gated release flow (EAB-137): plain Gradle `maven-publish` + `signing` (`android/gradle/publishing.gradle`) for `:tokens` and `:kit`, publishing `io.github.jakeperalta7.uicomponents:{tokens,kit}:<kitVersion>` from the single `kitVersion` property in `android/gradle.properties` (`0.1.0`) with release AAR, POM, Gradle Module Metadata, sources/javadoc jars, conditional in-memory or local-gpg PGP signatures and a file-repo `StagingDeploy`/`publishToMavenLocal` dry-run path. POMs carry MIT license, project URL, SCM/developer metadata; `:kit` POM depends on the published `tokens` coordinate. The Compose BOM stays build/test-internal and never leaks into published metadata, while `api` Compose deps carry explicit versions (Compose UI/foundation 1.13.0, Material3 1.5.0; `:kit` runtime `core-ktx` 1.19.1). New scripts `android/scripts/verify-release.sh` + `.ps1` check tag/version parity (`android-v<v>` vs `kitVersion`), expected coordinates/artifacts/signatures, POM/Module Metadata metadata and absence of secret material; `android/scripts/central-portal-upload.sh` builds and dry-runs the Central bundle and documents the Central Publisher Portal `USER_MANAGED` upload/validation flow (no auto-publish, no OIDC assumption). New `.github/workflows/android.yml` (path-filtered `android/**` CI: Node token checks, Gradle tests/assemble/lint, unsigned publishing smoke) and `.github/workflows/android-publish.yml` (tag-only `android-v*` publish in the protected `android-maven-central` environment with named secrets). No external tag, publish, namespace/token or real signing key was created; consumer migration/verification metadata remains follow-up.

### Changed

- Documentation: slimmed the root `AGENTS.md` for token efficiency by moving verbose module/manifest/script/host-consumption reference detail into the new `docs/web.md`; commands, verification gates, invariants, publication/versioning gates and secret/no-publish boundaries remain in `AGENTS.md` with links.

## [2.6.0] - 2027-01-01

### Added

- `DataTable` controlled selection (`selectedKeys`/`onSelectionChange`) now supports shift-click range selection: a plain row checkbox toggle toggles that key and sets an internal anchor, while shift-click toggles the inclusive range between the anchor and the clicked row in current processed (filtered/sorted, pre-pagination) order (target unselected selects the range, target selected deselects it, and shift-click keeps the anchor). A missing or stale anchor (not in the current processed rows) falls back to a plain toggle and re-anchors; select-all and external clearing to an empty selection reset the anchor, while toggling off the last row from a checkbox preserves the anchor set by that toggle. `renderCard` receives an additive optional second selection context (`{ selected, toggle(shiftKey?) }`) when selection is enabled so mobile cards share the same anchor/range logic. Existing row-click suppression, labels, and table checkbox behavior are unchanged.

## [2.5.3] - 2026-12-30

### Changed

- Refactored internal navigation, form-field, dialog/overlay and command-palette helpers into shared pieces (including `DialogShell` and `navGroups`), keeping the public component APIs additive and unchanged.
- Documentation: slimmed the root `AGENTS.md` and moved web implementation detail into `docs/web.md`.
- Tooling: refreshed the Dependabot npm dev-dependency group and GitHub Actions pins.

## [2.5.2] - 2026-12-26

### Fixed

- `AppLayout` now lazy-loads the `KonamiBomb` listener/trigger chunk via dynamic `import()` with `React.lazy`/`Suspense` so host main bundles no longer carry the listener; it attaches as soon as the tiny async chunk resolves, `konamiBomb={false}` skips loading the chunk entirely, and a failed listener chunk load is caught, degrades to a no-op, and retries on a later render instead of breaking the layout. The CSS/SVG/particle overlay remains split into its own lazy `KonamiBombOverlay` JS/CSS chunk, and public exports/API (`KonamiBomb`, `KonamiBombProps`, `KONAMI_SEQUENCE`, `KONAMI_BOMB_DURATION_MS`) and the `AppLayout` `konamiBomb` opt-out are unchanged.

## [2.5.1] - 2026-12-26

### Changed

- `KonamiBomb` pacing, screen vibration and payload split: re-timed to a slower ~4.8s cinematic sequence with 1450ms impact (0–300ms anticipation/peek, a clean outer `easeInQuad` gravity fall split from inner sway/rotation/scale and contact squash, impact flash/fireball/shockwaves, and overlapping debris/embers/smoke tail through 4650ms cleanup before the 4800ms unmount). Fuse glow/spark loops are finite and stop at impact; shockwaves animate only transform/opacity (fixed border, no `border-width` animation). Replaced the CSS `ui-konami-screen-shake` class with a deterministic ~900ms WAAPI trauma² whole-screen transform/rotate vibration on `<html>` (multi-frequency, viewport-clamped, no scale/zoom, starting at 1450ms) that is skipped and cancelled under `prefers-reduced-motion`. Split the CSS/SVG/particle overlay into a lazily loaded `KonamiBombOverlay` async JS/CSS chunk prefetched after the `↑↑↓↓` prefix so host main bundles do not grow. Public exports (`KonamiBomb`, `KonamiBombProps`, `KONAMI_SEQUENCE`, `KONAMI_BOMB_DURATION_MS`) and the `AppLayout` `konamiBomb` opt-out are unchanged.

### Fixed

- `KonamiBomb` overlay loader now recreates its `React.lazy` component after a failed dynamic import so a later trigger retries cleanly instead of staying pinned to an empty fallback; reduced-motion users no longer prefetch the unused overlay chunk/CSS; and `MediaQueryList` change listeners in `KonamiBomb`/`KonamiBombOverlay` use optional chaining like `useTheme`.

## [2.5.0] - 2026-12-26

### Added

- `KonamiBomb` shared easter egg: entering the classic Konami code (↑↑↓↓←→←→BA) drops a custom SVG bomb from the top of the viewport (falling with rotation/wobble and sparking fuse) and detonates it through a multi-stage flash/shockwave/fireball/debris/embers/smoke timeline with a brief screen-shake; skips the animated overlay under `prefers-reduced-motion`, ignores editable controls, modified chords and auto-repeat (honoring nearest `contenteditable` values including nested `contenteditable="false"`, shadow-DOM paths and `isContentEditable`), resets stale partial progress on inactivity/interaction/mismatch/default-prevented keys, suppresses scroll only after the intentional `↑↑↓↓` prefix, and cleans up listeners, timers and root classes on unmount/retrigger. `AppLayout` mounts one automatically with an additive `konamiBomb?: boolean` opt-out (default `true`). Exported `KonamiBomb`, `KonamiBombProps`, `KONAMI_SEQUENCE`, and `KONAMI_BOMB_DURATION_MS`.

## [2.4.0] - 2026-12-26

### Added

- `Nav`/`AppLayout` collapsible grouped navigation: additive `groups` (`NavGroup` with `id`/`label`/`items`), `groupStorageKey`, and `groupExpansionReady` props render disclosure sections with `aria-expanded`/`aria-controls` toggles, active-group auto-expansion, persisted expansion state, stale-group pruning, ready-gated persistence for role-dependent groups, per-copy scoped desktop/mobile ids, and collapsed-mode flattening without group toggles, while flat `items` rendering remains unchanged. Exported `NavGroup`, `NavGroupExpansionOptions`, `DEFAULT_NAV_GROUP_STORAGE_KEY`, `activeNavGroupId`, `parseExpandedGroups`, `serializeExpandedGroups`, and `useNavGroupExpansion`.
- `AppLayout` `renderPalette` slot for host-owned custom palettes (for example server-backed task search) while AppLayout keeps ownership of the header trigger and the single global Ctrl/Cmd+K listener; built-in `CommandPalette` and `paletteItems`/derived-nav behavior are unchanged, and grouped nav items feed derived palette entries when `paletteItems` is omitted.

### Fixed

- `AppLayout`: the `header` slot and command-palette trigger now render in a unified 64px header row matching the sidebar header (`h-16`, bottom border, translucent background/backdrop blur), removing the detached transparent strip; main content starts below the header and the mobile menu offset remains. Grouped navigation preserves active-group expansion, persistence, stale pruning, ready-gated persistence, desktop/mobile scoped ids, and collapsed flattening.

## [2.3.2] - 2026-12-25

### Fixed

- `AppLayout`: the `header` slot now renders in the same toolbar row as the command-palette trigger (when `showCommandPaletteTrigger` is set), instead of its own stacked row below it. A host passing something like a theme toggle via `header` previously saw it float as a disconnected element under the search trigger; it now sits beside it in one row.

## [2.3.1] - 2026-12-25

Release-tag correction: an earlier `v2.3.0` tag was pushed prematurely at
`55038a6`, whose `src/test/http-conformance.test.ts` still hardcoded
`packageJson.version` as `2.2.0` and failed the publish workflow's
`test:coverage` gate before anything reached npm. That remote tag is left
as-is, unpublished; this release — the 2.3.0 contents below plus the fixed
version literal — is tagged `v2.3.1` instead.

### Added

- `BreakdownBar`: generic labeled-breakdown primitive - a horizontal list of rows, each a label, a bar proportional to the largest `count` among `segments`, and the count, colored via the shared semantic tone system (`toneSurfaceStyles`/`normalizeTone`, the same tokens `Badge` uses); `tone` defaults to `neutral` per segment and the width calculation is guarded against dividing by zero when every count is 0.

## [2.2.0] - 2026-12-22

### Added

- Settings UX primitives (EAB-122), additive main-barrel exports with no new peer or runtime dependency:
  - `SettingsGroup`: accessible settings card/disclosure - `<section aria-labelledby>` with a configurable heading level (default `h3`) whose title is a real button carrying `aria-expanded`/`aria-controls`, over a panel that stays mounted and `hidden` by default (`keepMounted`); optional `description`, `summary`, `badges`, `region`, `variant` (`card`/`plain`), controlled (`open`/`onOpenChange`) or uncontrolled (`defaultOpen`) expansion, a `forceOpen` automatic reason that expands the group until a manual choice is made (the manual choice then wins, matching mcp-gateway EAB-121), and focus return to the toggle when a collapse hides focused content. It owns no persistence, advanced/secret policy or auto-expansion rules.
  - `SettingsSaveBar`: sticky (opt-in `sticky`) settings action bar with `role="group"`, summary/children on the left and Discard all/Discard/Save on the right at `sm`+, stacked full-width on mobile; Save is `type="submit"` when no `onSave` handler is given; `saveLabel`/`discardLabel` default to "Save changes"/"Discard"; actions disable when clean, saving or explicitly disabled; Discard all renders only with its handler.
  - `SettingsNavSelect`: `Field`-wrapped native `Select` over `{ value, label }` options for route-bound section navigation; renders nothing with fewer than two options.
  - `fieldErrorsToSummaryItems`: generic (form-library-free) sibling of `formErrorsToSummaryItems` that adapts `Record<string, string | string[] | null | undefined>` to `ErrorSummaryItem[]` with optional ordering, field-id linking and label prefixes; array messages are joined, empties dropped and duplicates collapsed.
- `pb-safe` utility in `theme.css` (12px bottom rhythm plus `env(safe-area-inset-bottom)`) for sticky action bars on notched devices.
## [2.1.0] - 2026-12-20

### Added

- UX refresh (EAB-56-EAB-66): semantic radius, control, row, label, shadow, motion and `border-control` tokens with contrast verified across the library and all five host accents; canonical `focus-ring`/`focus-ring-inset` focus and control-border treatments; neutral light/dark surface ladder and refreshed Card elevation; refreshed Button system with additive `size="lg"` and native/`asChild` loading parity; polished overlay surfaces, reduced-motion-safe motion, and command palette keyboard navigation/surfaces; refreshed form controls with additive `RadioField`/`RadioGroup`; DataTable header/density/state/loading polish; quieter feedback/state surfaces with additive Skeleton `variant` and LoadingSpinner `size`; chrome updates with additive `Badge`/`StatusBadge` `dot` and `NavItem` `group`.
- Fixed the generated Storybook host-theme matrix freshness gate and made its generator emit Biome-compatible output.

### Changed

- The sonner `Toaster` adapter now defaults to a quiet surface (`richColors` defaults to `false`; pass `richColors` to opt into colored toasts). Desktop icon buttons use the 36px control size with a coarse-pointer touch target.

## [2.0.0] - 2026-12-20

### Changed

- **Breaking:** `parseApiErrorBody` (`@jakeperalta7/ui-components/lib/http`) now accepts only the canonical RFC 9457 envelope: `title`, a string `detail`, `status`, `code`, `request_id` and the `errors` array of `{ field, code, detail }`. Legacy wire shapes (`message`, a `fields` map, an `errors` map, an `error` string, a non-string `detail`, `validation_errors`, ...) are ignored: the parser falls back to the status text (`Request failed with status <n>`) or a status-derived default, and never throws. `ApiError.fields` is still derived from the canonical `errors` array; `message` remains the `Error` base. Hosts that still read legacy members from an `ApiError` must switch to `detail`/`title`/`errors` (or their own `parseError`) when bumping.

### Added

- Shared canonical error-envelope fixture (EAB-6): `test/errorEnvelopes` exports `errorEnvelopes` (the six-status 400/401/403/404/409/422 table, canonical members only; 422 carries an `errors` array and no `fields`) and `errorEnvelopeStatuses`, so every host contract test runs the same table from one source of truth.
- HTTP client contract kit (EAB-48): `lib/http` gains `cookieValue(name)` (exact cookie lookup, safe decoding), `csrfRetry(options)` (a one-shot `fetchJson` retry hook with configurable header/status/CSRF marker, sync or async token getter, structural rejection predicate and mutating-methods-only header), `isCsrfRejection`, and `createUnauthorizedSignal()` (single-flight `notify`/`setHandler`/`reset`/`dispose` for a host's 401 reaction). `test/http-conformance` adds the parameterized `describeHttpClientContract({ request, setCsrfToken, fetchMock })` suite covering timeout, caller abort, 204, canonical/legacy envelopes, network failure, 401 signalling, CSRF headers, one retry, a second failure and a non-CSRF 403, with optional timeout/CSRF/401 capabilities. Host adoption and exact pin bumps follow separately.

## [1.2.0] - 2026-12-20

### Added

- Shared host web-check tooling (EAB-46):
  `scripts/check-bundle.mjs` replaces the five host copies with `--base`,
  `--budget` (or `MAIN_CHUNK_BUDGET_KB`) and `--list-chunks` options while
  each host keeps its own budget and base path; `tooling/playwright.mjs`
  exports `createHostPlaywrightConfig` plus `expectNoHorizontalScroll`,
  `expectMinTouchTarget`, `expectNoSeriousAxe` and `screenshot` without
  importing `@playwright/test` (still a host devDependency);
  `tooling/check-query-keys.mjs` is the shared query-key ownership guard for
  the named `*QueryKey` and `QUERY_KEYS` object styles; and
  `lib/openapi` exports the generic `ApiPath<Paths>` type both Dossier and
  mcp-gateway had copied. `scripts/check-bundle.mjs` is listed in
  `package.json` `files`, so hosts get it from the published tarball.

## [1.1.0] - 2026-12-19

### Added

- Framework-agnostic HTTP/error layer at the existing `./lib/*` subpath (`src/lib/http.ts`, importable as `@jakeperalta7/ui-components/lib/http`): `fetchJson` composes the caller's abort signal with a per-attempt timeout (`timeoutMs`, default 30s), preserves the caller's method/headers/body/credentials, resolves `204`/`205`/empty bodies to `undefined`, returns non-JSON success bodies as raw text, and rejects non-ok responses and network failures with one `ApiError`; optional `fetch`, `parseError`, and one-shot `retry` hooks keep app policy (e.g. CSRF refresh-and-retry) local. `ApiError` carries `status`, `code`, a readable `message`, `title`, `detail`, normalized `errors`/`fields`, `requestId`, `body`, and `url` without copying request headers. `parseApiErrorBody` parses the canonical RFC 9457 `application/problem+json` envelope (`ProblemDetails` with `code`, `request_id`, and `errors`) plus the legacy `message`, `fields` map, and bare `detail` shapes during migration.

- Shared frontend utilities at the existing `./lib/*` subpath: `src/lib/query-client.ts` exports `shouldRetryQuery` (the one retry predicate: 4xx client errors never retry, transient failures retry at most twice; the status is read structurally so every host's ApiError works) and `createQueryClient` (fleet TanStack Query defaults: `staleTime` 30s, no refetch on window focus, the retry predicate, mutations never retry; apps override only `gcTime` or a special query at its call site); `src/lib/preloadError.ts` moves the `vite:preloadError` stale-chunk recovery into `installVitePreloadErrorHandler({ storageKey })` with the 10s anti-loop guard parameterized per app. `@tanstack/react-query` is a new optional peer (subpath-only; the main barrel never imports it), and `package.json` declares the `./test/*` subpath so hosts can consume the shared axe helper (`src/test/axe.ts`; requires `vitest` and `axe-core`).

### Removed

- The Playwright visual-regression pilot (`tests/visual/`, its 210 committed baselines and `playwright.config.ts`): screenshot baselines are environment-dependent (Windows dev vs Linux CI rendered differently) and the gate could only be trusted from a pinned Linux container. The axe a11y sweep over every built Storybook story (`test:storybook-a11y`) remains the broad rendering gate, alongside unit, token and contrast checks.

## [1.0.3] - 2026-12-17

### Changed

- Refined the Slideover with responsive panel sizes, right-side transitions, and a playlist-sync example modeled on Ampy3's playlist details view.
- Made Storybook examples use fluid mobile widths while retaining their desktop max widths, preventing narrow-screen overflow in component previews.

## [1.0.2] - 2026-12-17

### Fixed

- `tooling/theme-init.mjs` no longer imports `src/theme-init.ts`. Node refuses to strip TypeScript types for files under `node_modules`, so a host importing the tooling by package specifier crashed before Vite loaded. The tooling now carries a dependency-free plain-JavaScript copy of the script builder, kept in byte-for-byte parity with the TypeScript source by `tooling.test.mjs`.
- `AppLayout` now applies `pt-12 sm:pt-0` top padding to the main content area when the navigation bar is visible, preventing content from being clipped under the mobile top bar.

## [1.0.1] - 2026-12-16

### Added

- React Hook Form bridge at the new additive `./forms` subpath (no breaking changes, no main-barrel exports): `RhfField` (render prop) plus `RhfTextField`/`RhfSelectField`/`RhfTextareaField` render the existing `Field`/`Input`/`Select`/`Textarea` primitives from React Hook Form's `useController` with `aria-invalid`/`aria-describedby` wiring and controller-ref focus (validation focus and `setFocus` land on the control); `applyServerFieldErrors` maps the estate 422 `fields: Record<string, string[]>` shape (or single strings) via `setError` type `server`, focuses the first errored field in the documented `order`-then-payload order, and returns its name, with resubmit/revalidation clearing left to React Hook Form semantics; `formErrorsToSummaryItems` adapts `formState.errors` to the existing `ErrorSummary`; and `zodResolver` is re-exported as the one import home. `react-hook-form`, `zod`, and `@hookform/resolvers` are new **optional** peers (devDependencies pin React Hook Form 7.93, Zod 4.6, resolvers 7.0.20 for the bridge tests/story) — the main barrel does not import the bridge. The component manifest gained a `barrel: false` `forms` row declaring all three peers, and `generate-barrel.mjs` now also accepts a `peers` array on manifest entries (additive; the singular `peer` form still works).
- DTCG token pipeline: `src/styles/tokens.tokens.json` is now the source of truth for the shared design tokens, and `scripts/generate-tokens.mjs` generates `src/styles/tokens.css` from it (`pnpm generate:tokens`); `pnpm run check:tokens-dtcg` (wired into the CI verify job) fails when the committed CSS drifts from the JSON. The generated CSS is declaration-identical to the previous hand-authored file (same 151 custom-property declarations in the same order with the same values; HSL channel triples stay verbatim and are never converted to hex, so `hsl(var(--name) / alpha)` composition is unchanged) — no token, API, or consumer `accent.css` changes. Only the file header comment, one blank line in the dark block, and one rewrapped comment differ.

### Fixed

- Visual test tooling (no shipped code changes): pinned the Storybook-only font stack in `.storybook/preview.css` to Liberation Sans first and regenerated 82 Linux visual baselines, so Playwright screenshots on ubuntu-latest render deterministically instead of resolving to a host-dependent sans (Noto Sans when present, otherwise DejaVu Sans). Test/tooling only — `src/` is unchanged, the package version is bumped to 1.0.1 for this release, and tag `v1.0.0` is untouched.

### Changed

- Package distribution moved to the public npm registry (`registry.npmjs.org`): `publishConfig` no longer overrides the registry, `.npmrc` carries no scoped-registry or auth entries, and the publish workflow uses npm trusted publishing (OIDC, no stored token) and runs `npm publish --access public`. Consumers install `@jakeperalta7/ui-components` without authentication.

## [1.0.0] - 2026-12-15

### Added

- `DataTable` fit-all improvements (D13; additive, no consumer changes required): `globalSearch` single-box search filtering across every column (via `filterValue`, else `sortValue`, else the raw row value; ANDs with the per-column filters and shares their result-count live region), with `globalSearchPlaceholder`/`globalSearchLabel`; `defaultSort` `{ columnId, direction }` for an initial sort (e.g. newest-first audit logs); `onProcessedRowsChange` reporting the filtered/sorted rows before pagination so hosts can export exactly what is visible; controlled row selection via `selectedKeys`/`onSelectionChange` with per-row `selectionLabel` accessible names and a select-all header checkbox (indeterminate when partially selected, scoped to the currently filtered rows); `expandable` chevron toggle column with `aria-expanded`/`aria-controls` wired to the expanded row (controlled mode toggles through `onRowClick`, uncontrolled mode manages expansion internally); per-column `headerDescription` subtext under the header label; and `refreshing` for a slim non-blocking refetch bar that keeps current rows instead of loading skeletons. The Gateway audit results table and the Dossier stats table — the two raw-`<table>` bypasses — can now be served by `DataTable` (their migrations ride the consumer-side tasks).
- Component manifest drift gate: `src/component-manifest.json` is now the single registration point for barrel exports — `scripts/generate-barrel.mjs` regenerates `src/index.ts` from it (`pnpm generate-barrel`), and `pnpm run check:manifest` fails when the barrel or the manifest-declared optional-peer subpaths (`./flow`, the adapters) drift from `package.json` `exports`. The generated barrel is export-identical to the hand-maintained one it replaced (50 entries, 7 derived subpaths).
- CI guardrail set: `.github/workflows/ci.yml` now also runs `check:contrast`, `check:icons`, and `check:manifest` alongside typecheck, coverage tests, `check:tokens`, lint, and the Storybook build, so a red gate blocks merge on every push/PR.
- First registry-published release: `@jakeperalta7/ui-components@1.0.0` is published publicly on GitHub Packages (`npm.pkg.github.com`) by the new tag-triggered `.github/workflows/publish.yml` — a `v*` tag must match `package.json` `version` exactly, and typecheck, coverage tests, and the token/contrast/icon/manifest gates run before `npm publish`. Hosts still consuming via git submodule are unaffected; each migrates submodule→registry in its own follow-up task (see "Consuming from another project" in the README).
### Changed

- `DataTable` empty state: while per-column filters or the global search match nothing, the table now shows "No results match your filters" even when `emptyState` is set (previously a call-to-action `emptyState` such as "add a source" was shown for a filtered-to-zero table). `emptyState` still renders whenever the underlying data itself is empty.
- Host build tooling: `sharedIconsPlugin` (`tooling/shared-icons.mjs`) now consumes `icons.manifest.json` when one is present in its `iconsDir` — it serves the manifest ∩ on-disk SVG set (manifest rows without files are ignored, and a malformed manifest fails the build instead of falling back to the directory scan). With a complete manifest the served set is identical to the previous directory scan, so hosts that ship an icons manifest get manifest-driven serving with no config change.
### Removed

- `DataTable` deprecated gateway-compat aliases `Column.key`, `Column.render`, and the `rows`/`rowKey` props (use `id`/`cell`/`data`/`keyExtractor`). Grep-verified unused across all five consuming apps (Plogger, Dispatch, Ampy3, mcp-gateway, Dossier) before removal; this is the one breaking change in this entry and is flagged here for the 1.0.0 release notes.

## [0.4.1] - 2026-12-14

### Fixed

- `DataTable` row activation (`onRowClick`) now listens on the whole row instead of a button wrapping only the first column, so clicking a row's title/target cell opens details as hosts expect. Clicks on interactive elements (buttons, links, inputs, labels) are ignored, and rows are keyboard-focusable (Enter/Space) when `onRowClick` is set.

## [0.4.0] - 2026-12-14

### Added

- Shared host tooling bases in `tooling/`: `tsconfig.base.json` and `biome.base.json` carrying only the five hosts' common-denominator compiler/lint settings (no new strict flags — `exactOptionalPropertyTypes`/`noUncheckedIndexedAccess` stay per-host decisions; single-quote formatting is encoded in the Biome base as the target style for the separate reformat wave). See `tooling/README.md` for the adoption shape and why location-sensitive options stay host-side.
- `tooling/host-vite.mjs` (`createHostViteConfig`): the host Vite config shell (shared-icons + theme-init plugins, peer dedupe, `@ui` alias in prefix or regex form, proxy/`proxyTarget`, gateway `fs.allow` via `server`, Ampy3 `theme.js` via `theme.fileName`, dist build defaults), plus `tooling/vitest.mjs` (`createHostVitestConfig`) mirroring the resolve shape for tests, and `tooling/tooling.d.ts` shared declarations replacing the per-host copies in Dispatch and mcp-gateway.
- `tooling/theme-snippet.html`: canonical `index.html` head snippet (color-scheme meta + blocking theme script tag, key `ui-components:theme`) for hosts to copy verbatim; documents the mcp-gateway legacy-key exception.
- `scripts/check-icons.mjs` (`pnpm run check:icons` in this repo against `scripts/fixtures/host`; from a host `web/` dir it takes the host root as its argument): canonical home for the per-host icon guardrail — verifies registry references (const, URL-map, themed-pair, and categorized-array shapes) exist in the icons submodule and rejects local SVG assets in `public/` (favicon allowed unless `--no-favicon`).

## [0.3.1] - 2026-12-14

Release-tag correction: an earlier `v0.3.0` tag was pushed prematurely at
`d0eeec9` (a 0.2.1-era commit whose `package.json` still said 0.2.1). That
remote tag is left as-is; this release — the 0.3.0 contents below plus the
final-wave fixes (`PEER_DEDUPE` now includes `sonner` and `@xyflow/react`,
and the `FileDropZone` focus ring is decoupled from the accent) — is tagged
`v0.3.1` instead.

### Added

- `scripts/check-contrast.mjs` (`pnpm run check:contrast`): WCAG contrast gate over the token pairs in light and dark, with optional host accent file arguments (`node ui-components/scripts/check-contrast.mjs src/accent.css` from a consuming `web/` dir). Exits non-zero with pair, mode, ratio and threshold on any failure.
- Token guardrail strict rules: `numeric-z`, `numeric-duration`, `arbitrary-type`,
  `outline-none`, `forced-color-adjust`, `element-animate`, `smooth-scroll`,
  `arbitrary-animate` (all `ui-token-allow` pragma-able).
- `--size-control-touch` token (2.75rem; 44px at the default root size) and the
  `touch-target` utility (`min-height`/`min-width` from the token) for
  coarse-pointer targets in hosts. The dense `--size-control` default is
  unchanged (2.25rem).
- Semantic easing tokens `--ease-standard` and `--ease-emphasized`, mapped
  into the Tailwind `--ease-*` namespace (`ease-standard`/`ease-emphasized`
  utilities, also registered with `cn()`).
- `scroll-padding-block-start: var(--size-header)` on `#main-content`
  (AppLayout's `main` scroller) so keyboard-focused targets are not obscured
  by a sticky app header (WCAG 2.4.11).
- Shared Vite tooling factory under `tooling/` (exported as `./tooling/*`): `dedupe.mjs` peer dedupe/React aliases, `shared-icons.mjs` (`sharedIconsPlugin`), and `theme-init.mjs` (`themeInitPlugin`, CSP-clean pre-paint theme script) — hosts replace copy-pasted `vite.config.ts` fragments with these imports.
- Pattern hardening (additive APIs): `ConfirmDialog` `initialFocus` (defaults to the least destructive Cancel action) plus `Dialog` `onOpenAutoFocus`; `DataTable` `density="compact"` and `containerClassName` with sticky header cells; `EmptyState` `media` slot (preferred over legacy `icon`); `CommandPaletteTrigger` (visible ⌘K shortcut hint) and `AppLayout` `showCommandPaletteTrigger` (opt-in, default off); `TOASTER_DEFAULT_DURATION_MS` (4000) exported from the sonner adapter.
- Storybook five-host accent matrix: a Host accent toolbar (Plogger, Dossier, Ampy3, mcp-gateway, Dispatch) stacked on the light/dark Theme toolbar, values centralized in `.storybook/host-themes.ts`, with a Host accent matrix story for spotting accent collisions.

### Changed

- `ConfirmDialog` initial focus is now explicitly the Cancel action (least destructive) instead of Radix's first-focusable default (the dialog Close button); pass `initialFocus="confirm"` to focus the confirm action instead.
- `DataTable` sticky header now sits on the header cells within its scroll container (previously on `<thead>`, which several browsers ignore); header/body paddings are unchanged by default (`density` defaults to `"comfortable"`).
- Documentation: `AGENTS.md` `cn()` description corrected (tailwind-merge-backed since 0.2.0), the consuming-app count is now five (Dispatch included), and the `check:tokens`/`check:contrast` script names plus `tooling/` are standardized across README and AGENTS.
### Fixed

- Token values adjusted so library defaults pass the new contrast gate at WCAG AA:
  dark `--danger-500` `0 70% 60%` -> `0 70% 50%` and dark `--danger-600`
  `0 75% 68%` -> `0 75% 51%` (white `--danger-fg` now >= 4.5:1 in dark); light
  `--success-600` `142 70% 33%` -> `142 70% 29%` (4.15:1 -> 5.16:1 on
  `--bg-surface`); `--border-strong` `215 14% 75%` -> `215 14% 53%` (light) and
  `222 14% 32%` -> `222 14% 48%` (dark) so it meets 3:1 non-text contrast on
  app/surface/muted backgrounds.
- Length tokens converted from px to rem at a 16px base (typography, spacing,
  sizes, focus ring, scrollbar, radii and shadow offsets); computed values are
  identical at the default root size. `html { font-size: 16px }` became
  `font-size: 100%` so the user's browser font-size preference scales the rem
  tokens (WCAG 1.4.4).
- Font stack now leads with `-apple-system, BlinkMacSystemFont, "Segoe UI",
  Roboto` ahead of the generic fallbacks; emoji fonts are kept.
- Polish token values (contrast gate still green): light `--success-600`
  `142 70% 29%` -> `142 70% 31%` (restores a gap from `--success-700` 28%;
  4.62:1 on `--bg-surface`); dark `--danger-600` `0 75% 51%` ->
  `0 75% 44%` restores the 500-lighter-than-600 hover order (white
  `--danger-fg` 5.93:1 on 600, 500 unchanged at 4.94:1); light
  `--scrollbar-thumb-hover` now resolves via `--fg-faint` (42%), darker than
  the `--border-strong` thumb (53%) — in dark it resolves lighter than the
  thumb (62% vs 48%), so hover is more prominent in both modes.
- Two px literals left in `theme.css` converted to rem (scrollbar thumb border
  `0.125rem`, slideUp `translateY(0.625rem)`); computed values identical at
  the default root size.

### Host migration notes

- `--fg-on-accent` now aliases `--accent-fg` in both modes; in dark its value
  changes from white (`0 0% 100%`) to the dark `--accent-fg`, so
  `text-fg-on-accent` on accent surfaces renders dark text in dark mode
  (matching `--accent-fg`). No action needed unless a host compensated for
  the old white dark value.
- Hosts pinning this commit inherit the token value changes above (solid danger
  and danger tints in dark, `text-success-600` in light, strong borders,
  scrollbar thumbs and the Switch track in both modes). No token names or APIs
  changed.
- Hosts running the extended `check-tokens.mjs` will see new violations for:
  numeric z/duration utilities (`numeric-z`, `numeric-duration`), arbitrary
  typography (`arbitrary-type`), `outline-none`, `forced-color-adjust: none`,
  `element.animate(`, smooth `scrollIntoView`, and `animate-[...]` utilities
  (`outline-none`, `forced-color-adjust`, `element-animate`, `smooth-scroll`,
  `arbitrary-animate`). Fix them or pragma intentional exceptions per line
  (`ui-token-allow: <id>`).
- Hosts should run `check:contrast` against their accent file and tune accent
  steps until it passes in both modes.
- `html { font-size: 100% }` means a user's enlarged browser font-size
  preference now scales rem lengths across the library (intended, WCAG 1.4.4).
  Remove any host `html { font-size: ... }` override that compensated for the
  old fixed 16px root.
- Hosts pinning this commit inherit the polish colour shifts above (light
  `text-success-600` slightly lighter, dark danger 600 step darker, light
  scrollbar-thumb hover darker and dark hover lighter). No token names or APIs
  changed; `touch-target` and the `ease-*` utilities are additive.

- Scroll padding: `#main-content` now carries `scroll-padding-block-start: var(--size-header)` so keyboard-focused targets are not hidden under a sticky app header (WCAG 2.4.11). Hosts measuring their own header offset should drop any compensating scroll padding on that container.
- Vite tooling: replace copy-pasted `vite.config.ts` fragments with the `tooling/` factory (`dedupeResolveConfig`, `sharedIconsPlugin`, `themeInitPlugin`). Adopting `themeInitPlugin` means deleting any existing `public/theme-init.js` copy (the plugin emits it now; a stale copy collides in dist) and removing the inline pre-paint snippet it replaces.
- Touch targets: apply `touch-target` only under `@media (pointer: coarse)` (or Tailwind's `pointer-coarse:touch-target`) so dense pointer layouts keep the 36px `--size-control` height; the 44px minimum is for coarse pointers.
- Confirm dialogs (breaking): `confirmLabel` is now a required prop — the previous bare `Delete` default is removed, so hosts omitting it fail typecheck until they pass an explicit outcome label ("Delete workspace", not "Delete"/"Confirm"). Initial focus also now lands on Cancel by default.
- DataTable: `density` defaults to the existing comfortable padding, and the sticky header now needs a height-constrained scroll container to engage (pass `containerClassName`, e.g. `max-h-96 overflow-y-auto`). Selectors/tests expecting sticky classes on `<thead>` will not match anymore — the sticky classes are on the header cells.
- EmptyState/CommandPalette: `media` is additive (`icon` still works), and the AppLayout palette trigger is opt-in (`showCommandPaletteTrigger`, default off), so no layout changes unless enabled.
- Toasts: no behaviour change — the 4000ms default, hover/interaction pause and polite live region were already the adapter/sonner defaults; they are now exported (`TOASTER_DEFAULT_DURATION_MS`) and documented.

## [0.2.1] - 2026-12-13

### Added

- `ErrorBoundary` `resetKeys` prop: when any key changes, the error state
  resets and children render again (the `react-error-boundary` pattern), so
  callers need no remounting `key`.
- `role="alert"` on the `ErrorBoundary` default fallback.

### Fixed

- `CheckboxField` hint is now associated with the checkbox through
  `aria-describedby` (the hint paragraph carries the matching id).

### Changed

- TypeScript `noUnusedLocals` and `noUnusedParameters` enabled.

## [0.2.0] - 2026-12-12

Toolchain migration (TypeScript 7 / React 19.3 / Vite 8, ESLint → Biome,
npm → pnpm) plus the UI-components hardening pass: accessibility, RTL,
exports/packaging, type strictness and test coverage.

### Added

- Radix-backed `Popover` primitive.
- `./flow/model` subpath export (pure flow model types/helpers, zero
  xyflow/CSS imports) alongside `./flow`.
- Tabs manual-activation mode and APG-conformant orientation arrow-key
  gating (vertical arrows only move focus in vertical tablists).
- Storybook autodocs pages generated via the preview `autodocs` tag.
- Axe coverage for Menu/Switch/Meter/Modal/Stamp open states, using
  `@testing-library/user-event` for realistic pointer/keyboard flows, plus
  contrast tests for accent foreground/background pairs and FormField
  hint+error `aria-describedby` wiring.
- `tailwind-merge`-backed `cn()` helper: conflicting utilities resolve by
  argument order, so a host `className` overrides conflicting component
  utilities while non-conflicting ones (e.g. text size vs text color) are
  preserved. The merger is extended with this library's theme utilities
  (custom font sizes, named spacing, containers, durations, z-indexes and
  animations). `tailwind-merge` is a new peer dependency.
- Exports map aligned with the `@ui` source alias surface (`./ui/*`,
  `./layout/*`, `./hooks/*`, `./lib/*`, `./package.json`) plus
  `sideEffects: ["**/*.css"]`.
- Ratcheting Vitest coverage thresholds (statements, branches, functions,
  lines) with new suites for the adapters, layouts and UI primitives
  (Breadcrumbs, ConfirmDialog, EmptyState, ErrorBoundary, Form, FormField,
  LoadingSpinner, UpdateTimestamp, presentational components, FlowCanvas,
  Nav, PageLayout). The suite now runs 270 tests across 42 files.
- 12 new Storybook story files: FlowCanvas, Breadcrumbs, CopyButton,
  ErrorBoundary, Form, LoadingSpinner, PageHeader, SectionCard, Skeleton,
  StatCard, Switch, UpdateTimestamp.
- Axe sweeps for Breadcrumbs, CopyButton, the ErrorBoundary fallback,
  FileTree, form building blocks, LoadingSpinner, PageHeader, SectionCard,
  Skeleton, StatCard, Switch and UpdateTimestamp; an RTL layout story; and
  token↔theme mapping assertions (every token declared in `tokens.css` is
  mapped into `theme.css` and vice versa, with an exact internal-only
  allowlist).

### Changed

- Peer ranges bounded to current majors (react/react-dom `^19.0.0`,
  `@xyflow/react >=12.0.0 <14.0.0`, `react-router-dom >=7.0.0 <8.0.0`),
  `repository` field added, and `tailwindcss` (`^4.3.5`) /
  `tw-animate-css` (`^1.4.0`) declared as peer dependencies (hosts must
  provide both).
- Lucide alias imports migrated to primary names
  (`TriangleExclamationPoint`, `LoaderCircle`, `Trash`, `House`); peer
  floor raised to `lucide-react ^1.77.0`.
- `forwardRef` components (Button, Switch, Label, Input, Select, Textarea)
  migrated to React 19 ref-as-prop.
- Dev-dependency migration: `@xyflow/react` v13 (peer range still admits
  host v12), `typescript ^6.0.0` as a stepping stone toward the 7.0 matrix
  (`src/vite-env.d.ts` added for the xyflow CSS side-effect import), and
  Storybook `^11.0.5`.
- Ecosystem matrix: TypeScript `^7.0.2`, React and React DOM `^19.3.1`,
  Vite `^8.4.2` (`@types/react` `^19.3.3`, `@types/react-dom` `^19.3.0`).
- Linting migrated from ESLint to Biome (`biome check .` plus a
  `biome format` script); npm replaced by pnpm (`pnpm-lock.yaml`,
  `pnpm-workspace.yaml`, pnpm CI) and `pnpm/action-setup` bumped to v6.
- Biome end state at zero warnings: a11y, correctness, suspicious and style
  rules promoted from `warn` to `error` (including `noExplicitAny`,
  `noNonNullAssertion`, `useExhaustiveDependencies` and
  `noUnusedVariables`), and CSS linting enabled.
- `undici` pin moved from a root-level npm-style `"overrides"` field in
  `package.json` into `pnpm-workspace.yaml` (`overrides.undici`), `engines.node`
  (`^20.19.0 || >=22.12.0`) declared, and CI pinned to Node 24.
- FileTree markup: the ARIA tree is a `div[role="tree"]` with `div`
  wrappers/`div[role="group"]` child containers instead of
  `ul[role="tree"]`/`li[role="none"]`/`ul[role="group"]`; file rows are
  `div[role="treeitem"]` rows that contain the row text and the optional
  remove button. The `tree`/`treeitem`/`group` roles and ownership are
  unchanged.
- ScrollRow: the scroller is a `<section aria-label>` (implicit `region`)
  instead of `div[role="region"]`; the accessible region query is unchanged.
- FlowCanvas: an edge label is `div.flow-edge-label > button.flow-edge-label-button`
  instead of a single `span.flow-edge-label[tabindex]`; the `:focus-visible`
  style now keys on `.flow-edge-label-button`.
- Combobox: the trigger overlay no longer contains the visible value or the
  chip list; chips (and their remove buttons) are siblings of the overlay so
  they are not nested interactive descendants.
- TypeScript strictness: `noUncheckedIndexedAccess` and
  `exactOptionalPropertyTypes` enabled, with the resulting source fixes.
- README: overlay/dialog decision matrix (Dialog vs Modal vs Slideover vs
  ConfirmDialog vs Overlay) and updated `cn()`/peer-dependency docs.

### Fixed

- Meter: `role="meter"` with `aria-valuetext` for the segmented gauge (was
  `role="progressbar"`).
- Button: disabled/loading `asChild` now suppresses click activation on the
  child element (previously only `aria-disabled`; link clicks and child
  `onClick` handlers still fired).
- Overlay: focus restored to the opener on close, matching Dialog.
- Combobox/CommandPalette APG focus carrier and keyboard audit: the
  searchable trigger is `role="button"` and the focused input carries
  `role="combobox"` while open (palette listbox `role="combobox"`,
  live-region result counts, type-ahead for non-searchable comboboxes);
  `aria-activedescendant` option navigation (Down/Up, Home/End), Enter
  selection with focus restore, Escape/Tab close, filter reset on close,
  pointer-only chip removal with an Escape exit, type-ahead while closed,
  and nested-interactive markup; covered by 12 keyboard/interaction tests.
- Chip remove buttons stay clickable above the Combobox trigger overlay.
- FlowCanvas edge-tooltip accessibility: handles render as generic elements,
  so the author-supplied `aria-label` (a prohibited ARIA attribute there) was
  moved to `title`.
- RTL audit: physical CSS properties replaced with logical ones (Nav,
  Combobox, CommandPalette, Meter, ScrollRow) and `ScrollRow` controls now
  move toward the logical edge (direction-aware).

### Removed

- `src/adapters/index.ts` barrel (pulled both optional peers). Import
  specific adapter modules instead (e.g. `@ui/adapters/react-router`).

### Host migration notes

- Combobox queries: searchable comboboxes no longer expose
  `role="combobox"` on the closed trigger — the trigger is
  `role="button"`; the input carries `role="combobox"` while open.
  (Known impact: Dossier `MappingPage.test`, `SubjectQueue.test`.)
- Combobox markup: the visible value/chips are no longer inside the trigger
  overlay. Replace selector- or `within(trigger)`-based queries for the value
  text and chip buttons with a query from the combobox root (`Remove <label>`
  buttons are siblings of the trigger, not descendants).
- FileTree selectors: replace `ul[role="tree"]`, `li[role="none"]` and
  `ul[role="group"]` tag selectors with the role attributes (`[role="tree"]`,
  `[role="treeitem"]`, `[role="group"]`) or `getByRole`; the roles and
  parent/child ownership did not change, only the elements (`div`).
- ScrollRow selectors: replace `div[role="region"]` with `section[aria-label]`
  or a `role="region"` query; the accessible name and behaviour are unchanged.
- FlowCanvas selectors/CSS: replace `span.flow-edge-label[tabindex]` with
  `.flow-edge-label-button` (a `button` inside `div.flow-edge-label`) and move
  any `:focus-visible` rule from `.flow-edge-label` to
  `.flow-edge-label-button`.
- Meter queries: `progressbar` → `meter`.
- Tabs: horizontal tablists ignore ArrowUp/ArrowDown (APG).
- Ensure `lucide-react` `^1.77.0`+, `tailwindcss` `^4.3.5`,
  `tw-animate-css` `^1.4.0`, `tailwind-merge` `^3.0.0` and
  `@radix-ui/react-popover` `^1.1.0` in host apps (now declared peers).
- Replace any `adapters` barrel imports with the specific adapter file.

[1.0.1]: https://github.com/JakePeralta7/ui-components/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JakePeralta7/ui-components/compare/v0.4.1...v1.0.0
[0.4.0]: https://github.com/JakePeralta7/ui-components/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/JakePeralta7/ui-components/compare/v0.2.1...v0.3.1
[0.2.1]: https://github.com/JakePeralta7/ui-components/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/JakePeralta7/ui-components/compare/v0.1.0...v0.2.0

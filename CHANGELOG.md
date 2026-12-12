# Changelog

All notable changes to `@jakeperalta7/ui-components` are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/).

This library is consumed from source via git submodule, so host apps pin it by
commit SHA (or a git tag) rather than by a published npm version. The version
headings below name the changelog entry; the pin is the SHA/tag.

## [0.2.0] - 2026-12-12

Toolchain migration (TypeScript 7 / React 19.3 / Vite 8, ESLint → Biome,
npm → pnpm) plus the UI-components hardening pass: accessibility, RTL,
exports/packaging, type strictness and test coverage.

### Added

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
  Nav, PageLayout). The suite now runs 266 tests across 42 files.
- 12 new Storybook story files: FlowCanvas, Breadcrumbs, CopyButton,
  ErrorBoundary, Form, LoadingSpinner, PageHeader, SectionCard, Skeleton,
  StatCard, Switch, UpdateTimestamp.
- Axe sweeps for Breadcrumbs, CopyButton, the ErrorBoundary fallback, form
  building blocks, LoadingSpinner, PageHeader, SectionCard, Skeleton,
  StatCard, Switch and UpdateTimestamp; an RTL layout story; and
  token↔theme mapping assertions (every token declared in `tokens.css` is
  mapped into `theme.css` and vice versa, with an exact internal-only
  allowlist).

### Changed

- Ecosystem matrix: TypeScript `^7.0.2`, React and React DOM `^19.3.1`,
  Vite `^8.4.2` (`@types/react` `^19.3.3`, `@types/react-dom` `^19.3.0`).
- Linting migrated from ESLint to Biome (`biome check .` plus a
  `biome format` script); npm replaced by pnpm (`pnpm-lock.yaml`,
  `pnpm-workspace.yaml`, pnpm CI) and `pnpm/action-setup` bumped to v6.
- Biome end state at zero warnings: a11y, correctness, suspicious and style
  rules promoted from `warn` to `error` (including `noExplicitAny`,
  `noNonNullAssertion`, `useExhaustiveDependencies` and
  `noUnusedVariables`), and CSS linting enabled.
- `undici` pin consolidated into `pnpm.overrides` in `pnpm-workspace.yaml`
  (pnpm 11 ignores `package.json#pnpm`), `engines.node`
  (`^20.19.0 || >=22.12.0`) declared, and CI pinned to Node 24.
- TypeScript strictness: `noUncheckedIndexedAccess` and
  `exactOptionalPropertyTypes` enabled, with the resulting source fixes.
- README: overlay/dialog decision matrix (Dialog vs Modal vs Slideover vs
  ConfirmDialog vs Overlay) and updated `cn()`/peer-dependency docs.

### Fixed

- Combobox APG audit: `aria-activedescendant` option navigation (Down/Up,
  Home/End), Enter selection with focus restore, Escape/Tab close, filter
  reset on close, pointer-only chip removal with an Escape exit, type-ahead
  while closed, and nested-interactive markup; covered by 12
  keyboard/interaction tests.
- Chip remove buttons stay clickable above the Combobox trigger overlay.
- FlowCanvas edge-tooltip accessibility: handles render as generic elements,
  so the author-supplied `aria-label` (a prohibited ARIA attribute there) was
  moved to `title`.
- RTL audit: physical CSS properties replaced with logical ones (Nav,
  Combobox, CommandPalette, Meter, ScrollRow) and `ScrollRow` controls now
  move toward the logical edge (direction-aware).

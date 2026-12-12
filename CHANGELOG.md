# Changelog

All notable changes to `@jakeperalta7/ui-components` are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/). This library
is consumed from source via git submodule, so host apps pin a commit SHA
rather than a published version.

## [Unreleased]

Changes since the last host-pinned tip (`9769d87`). Not yet pushed;
hosts still pin `9769d87`.

### Added

- Radix-backed `Popover` primitive.
- `./flow/model` subpath export (pure flow model types/helpers, zero
  xyflow/CSS imports) alongside `./flow`.
- Tabs manual-activation mode and APG-conformant orientation arrow-key
  gating (vertical arrows only move focus in vertical tablists).
- Storybook autodocs pages generated via the preview `autodocs` tag
  (25 docs entries).
- Axe coverage for Menu/Switch/Meter/Modal/Stamp open states, using
  `@testing-library/user-event` for realistic pointer/keyboard flows.
- Contrast tests for accent foreground/background pairs and FormField
  hint+error `aria-describedby` wiring.

### Changed

- Peer ranges bounded to current majors (react/react-dom `^19.0.0`,
  `@xyflow/react >=12.0.0 <14.0.0`, `react-router-dom >=7.0.0 <8.0.0`);
  added `repository` field.
- `tailwindcss` (`^4.3.5`) and `tw-animate-css` (`^1.4.0`) declared as
  peerDependencies — hosts must provide both (already the case in all
  four consuming apps).
- Lucide alias imports migrated to primary names
  (`TriangleExclamationPoint`, `LoaderCircle`, `Trash`, `House`); peer
  floor raised to `lucide-react ^1.77.0`.
- `forwardRef` components (Button, Switch, Label, Input, Select,
  Textarea) migrated to React 19 ref-as-prop.
- ESLint now enables typescript-eslint `recommended` and react-hooks
  `recommended-latest` presets; findings fixed (latest-ref effects,
  derived Tabs state, render-adjust prop resets, dead imports).
- Dev dependencies: `@xyflow/react` v13 (spike-verified, zero code
  changes; peer range still admits host v12), `typescript ^6.0.0`
  stepping stone (with `src/vite-env.d.ts` for the xyflow CSS
  side-effect import), Storybook `^11.0.5` (all addons; config
  unchanged).

### Fixed

- Meter: `role="meter"` with `aria-valuetext` for the segmented gauge
  (was `role="progressbar"`).
- Button: disabled/loading `asChild` now suppresses click activation on
  the child element (previously only `aria-disabled`; link clicks and
  child `onClick` handlers still fired).
- Overlay: focus restored to the opener on close, matching Dialog.
- Combobox/CommandPalette APG focus carrier: searchable trigger is
  `role="button"`, the focused input carries `role="combobox"` while
  open; palette listbox has `role="combobox"`; live-region result
  counts; non-searchable combobox gains type-ahead.

### Removed

- `src/adapters/index.ts` barrel (pulled both optional peers). Import
  specific adapter modules instead (e.g. `@ui/adapters/react-router`).

### Host migration notes

- Combobox queries: searchable comboboxes no longer expose
  `role="combobox"` on the closed trigger — the trigger is
  `role="button"`; the input carries `role="combobox"` while open.
  (Known impact: Dossier `MappingPage.test`, `SubjectQueue.test`.)
- Meter queries: `progressbar` → `meter`.
- Tabs: horizontal tablists ignore ArrowUp/ArrowDown (APG).
- Ensure `lucide-react` `^1.77.0`+, `tailwindcss` `^4.3.5` and
  `tw-animate-css` `^1.4.0` in host apps (now declared peers).
- Replace any `adapters` barrel imports with the specific adapter file.

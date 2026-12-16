# UI Components

Shared React UI primitives, app layouts, and design tokens for the ui-components product family. Components are distributed as **source code via a Git submodule** (like shadcn/ui's "open code" model): the consuming app compiles them with its own Vite/Tailwind setup, so there is no package build or bundle to keep in sync.

The shared system is identical across apps: **16px roomy typography**, the same page chrome, states, overlays, toasts, navigation, focus rings and themes. Each app keeps its own brand mark and product name and may override **only** `--accent-*` colors.

## Requirements

- React 19, React DOM 19, `lucide-react`, `tailwind-merge`, and Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-popover`, `@radix-ui/react-slot`, `@radix-ui/react-switch`) as peer dependencies.
- `@xyflow/react` is an **optional** peer: only needed for `@ui/flow`.
- `react-router-dom` is an **optional** peer: only needed if you use the react-router adapter.
- `sonner` is an **optional** peer: only needed for `@ui/adapters/sonner`.
- `react-hook-form`, `zod`, and `@hookform/resolvers` are **optional** peers: only needed for `@ui/forms` (the React Hook Form bridge).
- Tailwind CSS v4 with `@tailwindcss/vite` and `tw-animate-css`.
- Node `^20.19.0 || >=22.12.0` for Storybook and the guardrail scripts (Vite 8 engine floor).

## Consuming from another project

### From the registry (1.0.1+, preferred)

`1.0.1` is published publicly on GitHub Packages as `@jakeperalta7/ui-components`. Point the `@jakeperalta7` scope at the registry in the consuming app's `.npmrc` and supply the token through the `NODE_AUTH_TOKEN` environment variable — never commit a literal token:

```ini
# .npmrc (consuming app root)
@jakeperalta7:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

- Locally, export `NODE_AUTH_TOKEN` holding a GitHub token with `read:packages`. npm expands `${NODE_AUTH_TOKEN}` from the file above; pnpm ignores auth settings in repository-controlled `.npmrc` files (supply-chain policy), so for pnpm installs put the `_authToken` line in your user-level `~/.npmrc` instead — the scoped registry line is honored by both. In GitHub Actions, provide `NODE_AUTH_TOKEN` from a secret (or the workflow `GITHUB_TOKEN` where it has packages access).
- Install the version named in the CHANGELOG, e.g. `pnpm add @jakeperalta7/ui-components@1.0.1`.
- Repoint the host's existing `@ui` Vite alias and tsconfig `paths` at the installed package source (`node_modules/@jakeperalta7/ui-components/src`) so existing `@ui/...` imports stay unchanged, point Tailwind's `@source` and the stylesheet `@import`s at the same place (or use the package specifiers directly — `@jakeperalta7/ui-components`, `@jakeperalta7/ui-components/ui/Button`, `@jakeperalta7/ui-components/forms`, `@jakeperalta7/ui-components/styles/tokens.css`, `@jakeperalta7/ui-components/tooling/host-vite.mjs` — noting that under `tsc` deep package specifiers need explicit file extensions, which the repointed `@ui` alias avoids), and run the host gate scripts from the installed package (`node node_modules/@jakeperalta7/ui-components/scripts/check-tokens.mjs src`, likewise `check-contrast`/`check-icons`) — they ship in the tarball.

### Via git submodule (legacy — until each host migrates)

Existing hosts consume ui-components this way until their registry-migration task lands. Add this repository as a submodule inside the Vite root so Tailwind's scanner and Docker builds see the source:

```sh
git submodule add https://github.com/JakePeralta7/ui-components.git web/ui-components
git submodule update --init --recursive
```

Point an alias at the barrel export:

```ts
// vite.config.ts
resolve: { alias: { '@ui': path.resolve(__dirname, './web/ui-components/src') } }

// tsconfig.json — "paths" entries are relative to the tsconfig location; no baseUrl needed
"paths": { "@ui/*": ["./ui-components/src/*"] }
```

Import the shared styles in the app's global stylesheet. These **four imports are the contract** and must stay in this order; `@source` lets Tailwind see utilities used inside the submodule:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "../ui-components/src/styles/tokens.css";
@import "../ui-components/src/styles/theme.css";

@source "../ui-components/src";
```

`tokens.css` is generated from `src/styles/tokens.tokens.json` (see "Editing tokens" below) and defines raw custom properties (HSL channels plus explicit rem length scales); `theme.css` maps them with `@theme inline`, defines `text-page-title`/`text-section-title`/`text-body`/`text-small`/`text-caption`, `ease-standard`/`ease-emphasized`, `focus-ring`, `touch-target`, `scrollbar-thin`, `skip-link`, semantic z-index helpers, selection and reduced-motion rules. The `html` font size is 100% (the user's browser preference is preserved, WCAG 1.4.4), so rem lengths track it and equal their previous px values at the default size, and `body` uses the shared `--font-sans` system stack.

`touch-target` is opt-in per control: gate it behind Tailwind's `pointer-coarse:` variant (`pointer-coarse:touch-target`) or an equivalent `@media (pointer: coarse)` rule, so dense pointer layouts keep the smaller `--size-control` height while coarse pointers get the 44px (`--size-control-touch`) minimum.

Then import components:

```tsx
import { AppLayout, Badge, Button, PageLayout } from '@ui';
```

`Nav`/`AppLayout` take `items`, `brand`, `title`, `subtitle`, `user`, `onLogout`, and `storageKey` as props; keep app-specific links, logos, and auth state in the app. `CommandPalette` receives `onNavigate` automatically from `AppLayout`.

### Skip link and focus

`AppLayout` renders a `.skip-link` target (`#main-content`) and every interactive element receives the canonical focus ring from `@utility focus-ring`. When adding a custom control, add the `focus-ring` class instead of choosing a ring color.

## Router and navigation

Shared layouts are router-agnostic. Without an adapter they render plain `<a href>` links and use `window.location` for navigation (`plainRouterAdapter`); in development this logs `PLAIN_ROUTER_WARNING`, telling you to install `ReactRouterUiProvider`. Plain mode remains functional for non-SPA use, and the warning is dev-only.

Install an adapter once near the app root:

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

`ReactRouterUiProvider` calls `useLocation`/`useNavigate` in the provider component and passes the pathname as provider state. Its adapter exposes only a deprecated plain `usePathname` closure and a **stable** `navigate` callback backed by a ref; navigating no longer churns context consumers. `useUiPathname()` and `useUiNavigate()` always call a hook, so there are no conditional hook calls in `AppLayout` or `Nav`.

Other routers should supply the pathname as state rather than hiding a hook in the adapter:

```tsx
import { createLink, useLocation, useNavigate } from '@tanstack/react-router';
import { UiRouterProvider, type RouterAdapter, type RouterLinkComponent } from '@ui';

const TanStackLink = createLink(function Link({ to, children, ...rest }) {
  return (
    <a href={to} {...rest}>
      {children}
    </a>
  );
});

export function UiRouterBridge({ children }: { children: React.ReactNode }) {
  const pathname = useLocation().pathname;
  const navigate = useNavigate();
  const adapter: RouterAdapter = {
    Link: TanStackLink as RouterLinkComponent,
    navigate: (to) => navigate({ to }), // match your route-tree typing
  };
  return (
    <UiRouterProvider adapter={adapter} pathname={pathname}>
      {children}
    </UiRouterProvider>
  );
}
```

`AppLayout` still accepts `currentPath` and `onNavigate`; `Nav` still accepts `pathname`, `onNavigate`, `linkComponent`, and `renderLink`. These props override the provider values. Sidebar links and command-palette results use the **same** navigation callback (`onNavigate` when supplied, otherwise `adapter.navigate`), and internal links such as `StatCard` use the adapter `Link`. Footer links remain raw `<a>` elements because they are external.

`AppLayout` accepts `resetScrollOnNavigate?: boolean` (**default `true`**) and resets the `<main>` scroll container when the resolved pathname changes. The `<main>` uses the shared `.scrollbar-thin` styling. Set the prop to `false` only for screens that intentionally preserve scroll position across route changes.

Import `ReactRouterUiProvider` from `@ui/adapters/react-router` and the optional Toaster from `@ui/adapters/sonner` to avoid pulling optional peers into apps that do not use them. There is intentionally no `@ui/adapters` barrel: importing one would pull both optional peers into every app.

## Forms: React Hook Form bridge (`@ui/forms`)

`@ui/forms` bridges React Hook Form + Zod onto the existing `Field`/`Input`/`Select`/`Textarea` primitives and the existing `ErrorSummary`, so complex dialogs do not grow per-app glue. It is an **additive subpath**: the main barrel never imports it, and apps that do not use it do not need the three peers (`react-hook-form >=7.55.0 <8.0.0`, `zod ^3.25.0 || ^4.0.0`, `@hookform/resolvers ^7.0.20` — the resolver's own peer contract; the library's dev line is React Hook Form 7.93 + Zod 4.6, and React Hook Form 8 is still in beta upstream). Install them in the consuming app:

```sh
pnpm add react-hook-form zod @hookform/resolvers
```

```tsx
import {
  RhfSelectField,
  RhfTextField,
  RhfTextareaField,
  applyServerFieldErrors,
  zodResolver,
} from '@ui/forms';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1, 'Name is required.'),
  transport: z.string(),
  notes: z.string(),
});
type Values = z.infer<typeof schema>;

export function SourceDialog() {
  const methods = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', transport: 'webhook', notes: '' },
  });
  const submit = async (values: Values) => {
    try {
      await save(values);
    } catch (error) {
      // Estate 422 shape: `fields: Record<string, string[]>` (e.g. Dispatch `ApiError.fields`).
      if (error instanceof ApiError && error.fields) {
        applyServerFieldErrors(methods, error.fields, { order: ['name', 'transport', 'notes'] });
      }
    }
  };
  return (
    <form onSubmit={methods.handleSubmit(submit)} noValidate>
      <RhfTextField name="name" control={methods.control} label="Name" required />
      <RhfSelectField
        name="transport"
        control={methods.control}
        label="Transport"
        options={[{ value: 'webhook', label: 'Webhook' }]}
      />
      <RhfTextareaField name="notes" control={methods.control} label="Notes" rows={3} />
      <button type="submit">Save</button>
    </form>
  );
}
```

Supported patterns (no universal form framework): the string-valued text-like (`RhfTextField` over `Input`), select (`RhfSelectField` over `Select`, options pattern like `SelectField`), and textarea (`RhfTextareaField` over `Textarea`) convenience components, plus the low-level `RhfField` render prop for a native `input`/`select`/`textarea` or a shared primitive with custom props. `RhfField` renders the existing `Field` and hands the render prop the controller props plus `id`/`invalid`/`error`/`describedBy`/`errorId`/`descriptionId`; wire `aria-invalid`/`aria-describedby` explicitly on native elements (the shared primitives also derive them from `Field` context). The controller `ref` is forwarded to the control, so React Hook Form validation focus, `setFocus`, and manual focus all land on it. Omit `control` when a `FormProvider` supplies the form. Field names and value types are inferred from the `useForm` generics — no casts. Custom non-DOM controls (comboboxes, editors) are out of scope for the convenience components; adapt them to a supported element first.

Contract details:

- **Ids:** a field's control id defaults to `rhfFieldId(name)` (`title`, `address.city` -> `address-city`). Pass an explicit `id` (and `fieldIdByName` to the summary helper) when two mounted forms reuse a field name. `Field` derives the hint/error ids as `<id>-description`/`<id>-error`, and the control's `aria-describedby` points at them when present.
- **`zodResolver`** is re-exported from `@ui/forms` as the one import home; importing `@hookform/resolvers/zod` directly keeps working.
- **Server errors:** `applyServerFieldErrors(methods, fields, { order, focusFirst })` applies each non-empty `fields` entry via `setError` with type `server` (array messages joined with a single space), focuses the first errored field, and returns its name (`null` when nothing non-empty was applied). Focus order is deterministic: `order` (typically schema declaration order) restricted to errored fields, then any remaining fields in `fields` object order; without `order`, `fields` order alone. Clearing is plain React Hook Form semantics — a successful resubmit re-runs validation and replaces manual server errors, with no custom clear step.
- **`ErrorSummary`:** the shared summary already exists, so the bridge adds only the adapter `formErrorsToSummaryItems(errors, { order, fieldIdByName })` (one linked item per errored field, nested paths flattened). Focus precedence: `ErrorSummary` focuses itself on the empty-to-non-empty transition, so when both are mounted the summary (not the mapper's field focus) ends up focused — use field-level focus in dialogs or the summary on pages, with `focusFirst: false` on the mapper if only one is wanted. Metadata-driven schema generation from server field metadata is deliberately deferred to per-app pilots; it is not part of bridge v1.
## Theme and toasts

Add this pre-paint script in `index.html` **before** stylesheets/app JS so the correct theme is applied without a flash. The `color-scheme` meta (also before any CSS) stops the browser chrome/scrollbars flashing the wrong scheme:

```html
<meta name="color-scheme" content="light dark">
<script>
  (function () {
    try {
      var k = 'ui-components:theme';
      var s = localStorage.getItem(k);
      var m = s === 'light' || s === 'dark' || s === 'system' ? s : 'system';
      var d = m === 'dark' || (m === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', d);
    } catch (e) {
      document.documentElement.classList.toggle('dark', false);
    }
  })();
</script>
```

The equivalent generated script is exported as `THEME_INIT_SCRIPT`; `themeInitScript({ storageKey, defaultTheme })` produces a variant for a different key/default. Keep the inline snippet and hook options in sync. Hosts using the shared Vite tooling instead copy `tooling/theme-snippet.html` verbatim into `<head>` (the same meta plus a blocking external script tag that `themeInitPlugin` emits under the default `ui-components:theme` key, CSP-clean); mcp-gateway's legacy `mcp-gateway:theme` key is the one documented exception — see `tooling/README.md`.

- `useTheme({ storageKey, defaultTheme })` returns `{ theme, resolvedTheme, isDark, setTheme, toggleTheme }`, keeps `.dark` on `<html>` in sync, follows `system` changes and other tabs.
- `useIsDark(options)` is the lightweight read used by theme-aware wrappers.
- `@ui/adapters/sonner` exports the existing `Toaster` (now class-aware by default; an explicit `theme` prop still wins) and `ThemedToaster`, which follows `.dark`/`useIsDark`. Defaults: a 4000ms toast lifetime (`TOASTER_DEFAULT_DURATION_MS`); sonner pauses the countdown while a toast is hovered or interacted with, and announces toasts in a polite live region.

Example theme toggle:

```tsx
import { Button, useTheme } from '@ui';
import { Toaster } from '@ui/adapters/sonner';

function ThemeButton() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <Button variant="secondary" onClick={toggleTheme}>
      {isDark ? 'Light' : 'Dark'}
    </Button>
  );
}
```

### Accent override contract (important)

Apps may override **only** `--accent-50`, `--accent-100`, `--accent-500`, `--accent-600`, `--accent-700` and `--accent-fg`, in both light and dark. All other tokens, component styles, layout and typography come from the library. Keep the app's brand mark and product name; do not add `!important`, `!` utility prefixes, raw hex colors or local look-alike tokens.

```css
/* web/src/accent.css — imported after the four shared imports */
:root,
.light {
  --accent-50: 45 100% 96%;
  --accent-100: 48 96% 88%;
  --accent-500: 45 93% 50%;
  --accent-600: 32 90% 42%;
  --accent-700: 26 80% 32%;
  --accent-fg: 222 25% 12%;
}

.dark {
  --accent-50: 32 60% 14%;
  --accent-100: 35 70% 22%;
  --accent-500: 45 95% 58%;
  --accent-600: 45 95% 64%;
  --accent-700: 48 95% 72%;
  --accent-fg: 222 25% 8%;
}
```

`Button variant="brand"`, `Badge variant="info"`, focus rings, selection, graph brand ports and menu highlights all derive from these accent tokens, so branded actions need no local overrides.

## Page chrome

- Use **one `PageLayout` per screen**: it is the single shell with a bordered header, `p-6 lg:p-8` padding, `max-w-7xl` default (`maxWidth="xl"` uses `max-w-screen-2xl` for wide tables) and a 24px/600 `h1` via `text-page-title`.
- Use `PageHeader` **only for sections inside a PageLayout**. It renders an 18px/600 heading via `text-section-title`; existing `title`/`description`/`actions` props still work, with optional `as`, `id` and `className`.
- `Breadcrumbs` is optional (`<Breadcrumbs items={[{ label: 'Settings', to: '/settings' }, { label: 'Sources' }]} />`) and can be passed to `PageLayout` via `breadcrumbs`. Internal `to` entries use the adapter; external `href` entries stay raw anchors.

Nesting multiple `PageLayout`s or building an ad-hoc page header recreates the drift this contract removes.

## Flow canvas

`@ui/flow` exports a reusable React Flow-based canvas/editor plus layout/model helpers. Import it as a subpath to avoid pulling `@xyflow/react` into the main barrel:

```tsx
import { FlowCanvas, autoLayout, sanitizeLayout } from '@ui/flow';
import '@xyflow/react/dist/style.css';
import '@ui/flow/flow.css';
```

`@ui/flow/model` exports only the pure layout/model helpers (no `@xyflow/react` import) for apps that need the model without the canvas.

`FlowCanvas` is domain-agnostic: pass generic nodes/edges/layout and callbacks; keep app-specific data loading, persistence, and domain mapping in the consuming app.

## Components

New APIs are additive; all pre-existing props and aliases still work.

- **Menu / MenuItem**: Radix-backed dropdown (`Menu`, `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuLabel`, `MenuSeparator`, `MenuShortcut`, `MenuGroup`) with roving focus, typeahead, Escape and focus restore. `MenuItem variant="danger"` (or the deprecated `destructive` boolean) uses danger tokens. Keyboard behavior is provided by Radix.
- **Popover**: Radix-backed non-modal floating panel (`Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverTitle`, `PopoverDescription`, `PopoverClose`) with collision-aware placement; Escape/outside-click dismiss with focus restore. Distinct from Menu (action lists) and Dialog (modal flows).
- **Combobox / MultiSelect**: searchable listbox with `multiple`, `value`, `onChange`, disabled options and removable chips. Follows the WAI-ARIA APG combobox/listbox model: the focused element stays the combobox (the filter input when searchable, the trigger otherwise), the active option is exposed with `aria-activedescendant`, Up/Down open at the last/first enabled option and then move, Home/End jump to the edges, Enter selects, Escape closes and restores trigger focus, Tab closes, and Backspace/Delete removes the last selected value. Known gaps: Home/End move the active option rather than the text caret; the filter input is named "Filter options" while the field label sits on the trigger; the input is mounted only while open; arrow keys do not move between chip remove buttons (Backspace/Delete on the trigger removes the last selected value, which may not be the last visible chip because chips render in `options` order); the active option is tracked by index, so reordering `options` while open can move the highlight. Suitable for Ampy3-style target selectors.
- **Button**: new `variant="brand"` derives from `--accent-*` and exposes `data-variant` for styling hooks.
- **ErrorState**: optional `formatError(error)` may return a string or `{ message, detail }`; `ApiErrorView` alias remains.
- **CopyButton**: always keyboard-visible, announces `Copied to clipboard` / `Copy failed` in an `aria-live` region, falls back to a selection copy, and clears its timer on unmount.
- **Tabs**: `role="tablist"`/`role="tab"`, `aria-selected`, roving `tabIndex`, arrow/Home/End keys, plus `variant="segmented"`. Panels can use the generated `id={`${generatedId}-panel-${tab.id}`}` convention.
- **ScrollRow**: labelled horizontal rail (`role="region"` + `aria-label`, keyboard-focusable) with edge fades and hover/focus paging controls. Pass `label` matching the section title, `snap` for scroll-snap alignment, and `controls={false}` only when a visible scrollbar is guaranteed. Never rely on the scrollbar alone for discoverability — it is an invisible overlay on several platforms.
- **Stamp**: rectangular rubber-stamp label (`label`, optional `title`) with a double border, mono uppercase text, transparent fill and the shared semantic tone vocabulary. `rotate="left" | "right"` tilts ±3deg, `size="sm" | "md"`, and `animate` plays one short entrance animation that respects `prefers-reduced-motion`.
- **Meter**: labelled gauge (`role="meter"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax`, plus `aria-valuetext` when `showValue` is set) and an optional ordered `segments` fill. `value`/`max` always describe the accessible range, `showValue` renders the clamped numbers, and `ariaLabel` overrides the visible label as the accessible name. For determinate task progress, prefer a native progress element — `role="meter"` is a gauge within a known range.
- **Badge / Alert**: shared tone vocabulary (`neutral`, `info`, `success`, `warning`, `danger`) from `toneStyles`; `error` and `warn` remain aliases. `Card` padding uses the 16/24/32px spacing tokens (`p-card-sm`, `p-card`, `p-card-lg`).
- **Graph helpers**: `GRAPH_GEOMETRY` (node, port, grid and zoom constants), `GRAPH_TOKEN_NAMES`, `graphSemanticTokenName`, `graphSemanticColor` and `graphBrandPortColor`. `graphColor`/`graphTokenValue` are unchanged.
- **Router helpers**: `useUiPathname`, `useUiNavigate`, `useUiRouterHasProvider`, `PLAIN_ROUTER_WARNING`; `RouterAdapter.usePathname` is deprecated but still supported.
- **First-run setup shell (since v0.3.0)**: `FirstRunShell` (page and `embedded` variants; `headingLevel` defaults to `h1` for page and `h2` for embedded so an embedded setup inside a `PageLayout` never creates a second `h1`), `SetupWizard` (controlled steps; the indicator is status only, never clickable navigation; "Step n of x" only when the step count is stable; `primaryAction.disabled` for gated Continue, `busy` only for real async work), `SetupStep` (per-step heading/focus target — render only the current step), `CompletionPanel` (masked summary whose values are never rendered to the DOM; forward a ref to its heading to move focus on completion), and `ErrorSummary` (keeps focus semantics: focuses only on the empty→non-empty errors transition and prefixes the document title with `Error:` — keep it mounted from first render with empty errors). Use these for every first-access setup screen instead of ad-hoc page chrome or copied markup; the app owns form state, validation, and server calls.

- **ConfirmDialog**: `confirmLabel` is **required** and must be outcome-labelled (e.g. "Delete workspace" — not a bare "Delete"/"Confirm"); initial focus lands on the least destructive action by default (`initialFocus="cancel"`; set `"confirm"` to focus the confirm button instead). The underlying `Dialog` exposes `onOpenAutoFocus` for custom focus placement.
- **DataTable**: optional `caption` rendered as a `<caption>`, `aria-sort` on sorted column headers, sticky header cells inside the scroll container (pass `containerClassName` with a height constraint such as `max-h-96 overflow-y-auto` to engage stickiness), and `density="compact"` for tighter header/body cells. Fit-all additions (D13): `globalSearch` single-box search across columns (plus `globalSearchPlaceholder`/`globalSearchLabel`), `defaultSort` for an initial sort (e.g. newest-first logs), `onProcessedRowsChange` reporting the filtered/sorted rows (for export), controlled selection via `selectedKeys`/`onSelectionChange` (with `selectionLabel` per-row names and a select-all header checkbox scoped to the filtered rows), `expandable` chevron toggle column with `aria-expanded`/`aria-controls`, per-column `headerDescription` subtext, and `refreshing` for a non-blocking refetch bar.
- **EmptyState**: `media`/`title`/`description`/`action` composition. `media` is the preferred media slot; the legacy `icon` prop still works as a fallback.
- **CommandPalette trigger**: `CommandPaletteTrigger` renders a visible search trigger carrying the ⌘K shortcut hint (`aria-keyshortcuts` included). Inside `AppLayout`, `showCommandPaletteTrigger` renders it above the page content (off by default, so existing layouts are unchanged).
  Flows mode switches, local pills/tables/dropdowns and hardcoded dark toasts should migrate to these shared primitives (see the app migration plan).

## Overlays and dialogs

Every overlay shares the same visual language (`src/ui/overlayStyles.ts`) and the same Radix focus trap, Escape handling and scroll lock. Choose by the job, not by the visual result:

| When you need…                                    | Use             | Notes                                                                                                                                                        |
| ------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A full modal flow (form, details, footer actions) | `Dialog`        | Radix dialog composed with `Card`; takes `open`/`onOpenChange`, `title`, `description`, `footer` and a `maxWidth` class (default `max-w-lg`).                |
| A lightweight centered panel                      | `Modal`         | `Overlay` with `placement="center"`; `size` is `sm` \| `md` \| `lg` \| `xl`.                                                                                 |
| A side panel that keeps the page in view          | `Slideover`     | `Overlay` with `placement="right"`, anchored to the right edge at full height.                                                                               |
| A destructive confirmation                        | `ConfirmDialog` | `Dialog` preset with `onConfirm`, cancel, `loading` and a danger confirm button; the default `variant="danger"` also renders “This action cannot be undone.” |
| A bespoke panel or custom placement/chrome        | `Overlay`       | The low-level primitive behind `Modal` and `Slideover`: `placement`, `size`, `panelClassName`, `hideClose`, `zIndex`.                                        |

`Dialog` and `Overlay` are both built on `@radix-ui/react-dialog` and restore focus to the opener manually because controlled overlays have no Radix `Trigger`. Prefer the highest-level component that fits: `ConfirmDialog` for destructive prompts, `Dialog` for rich content, `Modal`/`Slideover` when you already have the `isOpen`/`onClose` overlay API, and `Overlay` only when the presets do not fit.

## Shared helpers

- `cn(...)` — the class-name helper used by every primitive, backed by `tailwind-merge` extended with this library's theme utilities (custom font sizes, named spacing/containers, durations, z-indexes and animations from `src/lib/cn.ts`). For utilities the merger knows, the later argument wins, so a host `className` overrides conflicting component utilities (e.g. padding) while non-conflicting ones are preserved (text size vs text color). Unknown utilities (standalone `@utility` names such as `focus-ring`, arbitrary host classes) pass through untouched and fall back to the stylesheet cascade. Components that concatenate `className` instead of merging it treat the value as additive: conflicting utilities are not resolved, so a host override may not win.
- `statusTone(status, overrides?)` / `DEFAULT_STATUS_TONES` — the canonical status-to-badge-tone map. Replace app-local status maps with `StatusBadge` and pass `toneMap` only for genuine domain exceptions.
- `graphColor(name, fallback)` / `graphTokenValue(name, fallback)` — read shared tokens as raw CSS values for ReactFlow, Cytoscape, or Monaco.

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

## Development and guardrails

```sh
pnpm install
pnpm run typecheck
pnpm test                 # Vitest + Testing Library
pnpm run check:tokens     # raw colors, escapes, arbitrary layout, undefined tokens
pnpm run check:contrast   # WCAG contrast gate over token pairs (see below)
pnpm run check:deprecated-aliases # fails on internal use of deprecated aliases (Badge tone, MenuItem destructive, Field htmlFor, adapter usePathname)
pnpm run generate:tokens  # regenerate src/styles/tokens.css from the DTCG JSON
pnpm run check:tokens-dtcg # freshness gate: generated tokens.css vs JSON (also in CI)
pnpm run lint             # Biome check (lint + format)
pnpm run format           # Biome format --write .
pnpm run storybook        # http://localhost:6006
pnpm run build-storybook
pnpm run test:visual      # Playwright visual pilot (needs build-storybook first; see below)
pnpm run test:storybook-a11y # axe over every built Storybook story (see below)
```

### Editing tokens

`src/styles/tokens.css` is generated — never edit it by hand. To change a shared token, edit its `$value` in `src/styles/tokens.tokens.json` (the DTCG source of truth; same names and order as the CSS), run `pnpm generate:tokens`, and commit both files. `pnpm run check:tokens-dtcg` fails when the committed CSS drifts from the JSON. Color tokens stay bare HSL channel triples in the JSON — not hex — because consumers compose alpha as `hsl(var(--name) / alpha)`; converting would round the values and break that composition. The JSON's top-level `$extensions` notes document this representation contract (each token declares its value kind there, and the generator validates `$value` against it).

`pnpm run check:tokens` also runs against consuming repos:

```sh
node web/ui-components/scripts/check-tokens.mjs web/src
node web/ui-components/scripts/check-tokens.mjs web/src web/app
```

It flags undefined `var(--*)`, legacy token names, raw hex/HSL/RGB or `var()` color utilities, `text-white`/`bg-black`/`text-black`/`bg-white`, `!important` and Tailwind `!` prefixes, arbitrary `z-*`/spacing/top/inset utilities, inline animation/timing, non-semantic ring colors, and any shared token redefined outside the library (only `--accent-*` overrides are allowed). The strict set also covers numeric `z-<n>`/`duration-<n>` bypasses, arbitrary `text-[...]`/`leading-[...]`/`tracking-[...]` typography, `outline-none` (any variant), `forced-color-adjust: none`, `element.animate(`, smooth `scrollIntoView({ behavior: 'smooth' })`, and `animate-[...]` utilities — each with its own `ui-token-allow` pragma id (`numeric-z`, `numeric-duration`, `arbitrary-type`, `outline-none`, `forced-color-adjust`, `element-animate`, `smooth-scroll`, `arbitrary-animate`). Intentional brand assets can opt out with a line-scoped pragma (same line or line above):

```tsx
// ui-token-allow: raw-color, arbitrary-color
const brandMark = <span className="text-[#f5c518]">Plex</span>;
```

Prefer the accent override contract over an allowlist.

### Shared Vite tooling (`tooling/`)

Hosts compiling this source should import the shared Vite factory instead of copy-pasting config: `dedupe.mjs` (`dedupeResolveConfig`/`PEER_DEDUPE` — single-copy peer resolution and the React aliases), `shared-icons.mjs` (`sharedIconsPlugin` — serves/emits the shared icon SVGs), and `theme-init.mjs` (`themeInitPlugin` — emits and injects the CSP-clean pre-paint theme script). On top of those, `host-vite.mjs` (`createHostViteConfig`) composes the whole host Vite config shell and `vitest.mjs` (`createHostVitestConfig`) mirrors its resolve shape for tests; `tsconfig.base.json`/`biome.base.json` are the shared compiler/lint bases hosts extend (common denominator only — stricter flags stay per-host decisions), `theme-snippet.html` is the canonical `index.html` head snippet, and `tooling.d.ts` holds the shared declarations for the `.mjs` modules. Import from the submodule, e.g. `import { sharedIconsPlugin } from './ui-components/tooling/shared-icons.mjs'` (also exported as `./tooling/*`). Each module documents its host usage and migration notes in its header; adoption contracts and special-case parameterization live in `tooling/README.md`.

### Contrast gate (`check:contrast`)

```sh
# from this repo's root:
pnpm run check:contrast
# from a consuming app's web/ dir, against the app's accent file:
node ui-components/scripts/check-contrast.mjs src/accent.css
```

`check-contrast.mjs` resolves the HSL-channel values in `src/styles/tokens.css` (relative to the script, so the submodule copy is used) for light (`:root`/`.light`) and dark (`.dark` layered over light), computes WCAG relative-luminance contrast, and exits non-zero listing each failing pair with its mode, measured ratio and required threshold. File arguments are accent stylesheets: only `--accent-*` declarations override library values, per mode; other declarations are reported and ignored. Alpha values (`hsl(var(--x) / 0.5)`, token tints) are composited over the pair's underlying surface before measuring.

Accent files must declare light values in a top-level `:root, .light { ... }` block and dark values in a top-level `.dark { ... }` block (`html.dark` is also accepted for dark). `--accent-*` declarations inside `@media` blocks or under any other selector are not applied: the gate fails and lists them instead of silently checking the library values.

Pairs checked in both modes (78 checks): text pairs at >= 4.5:1 — `--fg-default`/`--fg-muted`/`--fg-faint` on `--bg-app`/`--bg-surface`/`--bg-muted`/`--bg-inset`; `--accent-fg` and `--fg-on-accent` (an alias of `--accent-fg`) on `--accent-500`/`--accent-600`; `--accent-600`/`--accent-700` on `--bg-surface`/`--bg-app`; `--danger-fg` on `--danger-500`/`--danger-600`; `--success-600` on `--bg-surface`; `--selection-fg` on `--selection-bg`; `--overlay-fg` on `--overlay-scrim`; `--accent-700` on `--accent-50`; the rendered tone tints (`--success-700`/`--danger-700`/`--warning-700` on their 10% tints over `--bg-surface`) and `--overlay-fg` on `--overlay-scrim`/60 over `--bg-app`. Non-text pairs at >= 3:1 — `--border-focus`, `--border-strong` and `--accent-500` against `--bg-app`/`--bg-surface`/`--bg-muted`.

Excluded, by design (also printed by the script): `--fg-subtle` is decorative-only per `tokens.css` and is not gated. `--fg-on-accent` aliases `--accent-fg` in both modes (see the token corrections below) and is gated on the accent steps alongside it.

Layering the gate onto the library defaults required small token corrections so the defaults themselves pass AA (see CHANGELOG `[0.3.0]`): dark `--danger-500`/`--danger-600` set to `0 70% 50%` / `0 75% 44%` so white `--danger-fg` passes while 500 stays lighter than 600 (hover darkens); light `--success-600` set to `142 70% 31%` (a 3-point lightness gap above `--success-700` at 28%, 4.62:1 on `--bg-surface`); and `--border-strong` strengthened to `215 14% 53%` (light) / `222 14% 48%` (dark) so it meets the 3:1 non-text threshold. `--fg-on-accent` now aliases `--accent-fg` in both modes (its dark value changes from white to the dark accent foreground). Derive each host accent step so these pairs pass in both modes; the gate is the authority.

CI runs typecheck, tests, token check, the DTCG token freshness check (`check:tokens-dtcg`), lint, the Storybook-theme freshness check, the deprecated-alias gate (`check:deprecated-aliases`) and the Storybook build, plus a separate Playwright visual job that also runs the Storybook a11y test-mode (see below). Stories are colocated (`*.stories.tsx`, CSF3); the toolbar theme switcher previews light and dark tokens, and a second Host accent toolbar stacks each host app's real accent scale (Library default, Plogger, Dossier, Ampy3, mcp-gateway, Dispatch — generated into `.storybook/host-themes.ts` by `scripts/storybook-themes.mjs` from the committed snapshots in `scripts/fixtures/host-accents/`, which are verbatim copies of each app's `web/src/accent.css`) on either mode; see the "Host accent matrix" story.

### Visual regression pilot (`test:visual`)

A bounded self-hosted Playwright pilot (chromium only, no vendor service) screenshots core stories from the **built** Storybook (`storybook-static/`, served statically — no dev server, no network at test time) in every generated consumer accent theme at two viewports (1280 desktop and 320 mobile, `deviceScaleFactor` 1). Coverage: Button (primary + brand), Badge, ConfirmDialog (the Dialog), Menu (resting trigger state), FormField text input and select, and DataTable — the default state in all five accents × light/dark, plus the rich states (loading, empty, selectable, expandable, global search) in all five accents × light. That is 210 committed baselines in `tests/visual/visual.spec.ts-snapshots/` (about 1.7 MB). Determinism: animations/transitions disabled (config `animations: 'disabled'` plus injected CSS), caret hidden, scrollbars suppressed, mouse parked offscreen, `document.fonts.ready` awaited, reduced-motion + fixed locale/timezone, and a readiness poll that waits until the applied accent custom properties and dark class match the requested theme before shooting. Comparison budget: per-pixel threshold 0.2 with at most 0.2% differing pixels (`maxDiffPixelRatio: 0.002`).

```sh
pnpm exec playwright install chromium   # once per machine (browser download)
pnpm run build-storybook
pnpm run test:visual                    # compare against committed baselines
pnpm run test:visual:update             # regenerate baselines after an intended visual change
```

Re-baseline (and commit the PNG changes) only for intentional component, token, or story changes, or a `@playwright/test` version bump; review every changed snapshot — a baseline update is never a way to silence an unexplained diff. On failure CI uploads `test-results/` (expected/actual/diff images and traces, 7-day retention) from the `visual` job. Caveats: baselines were generated on Windows; the first Linux CI run is the cross-platform proof (system-font rendering is the known variance source — if it exceeds the budget, regenerate the baselines in the Linux environment and commit those instead). Menu open-state, dark-mode DataTable rich states, Firefox/WebKit, and visual tests inside consumer apps are deliberate follow-ups, not pilot scope.

### Storybook a11y test-mode (`test:storybook-a11y`)

`scripts/check-storybook-a11y.mjs` loads every story from the built Storybook (`storybook-static/index.json`; 194 stories at the 2026-12-15 census) in Chromium via Playwright, injects axe-core, and fails on `serious`/`critical` violations — the same blocking policy as the Vitest helper in `src/test/axe.ts` (jsdom cannot evaluate color contrast; the browser can). It is the repo-incumbent equivalent of `@storybook/test-runner`: test-runner 0.26.1 peers Storybook ^10 only, its support has ended, and it crashes on Storybook 11 (`previewConfig.getFieldValue is not a function`), so the already-present Playwright + axe-core stack drives the same built Storybook as the visual pilot. Moderate/minor findings are counted, not gated. Known findings triaged at census time live in the script's `A11Y_WAIVERS` table (story + rule + reason); a new story or rule fails until triaged there or fixed.

```sh
pnpm exec playwright install chromium   # once per machine (shared with the visual pilot)
pnpm run build-storybook
pnpm run test:storybook-a11y
node scripts/check-storybook-a11y.mjs --filter ui-button--   # subset run while debugging
```
When a host app changes its accent scale, refresh its snapshot and regenerate the matrix:

```sh
cp <app>/web/src/accent.css scripts/fixtures/host-accents/<id>.css
pnpm run generate:storybook-themes
pnpm run check:storybook-themes   # freshness gate (also runs in CI)
pnpm run test:visual:update       # then re-baseline the accent-tinted snapshots
```

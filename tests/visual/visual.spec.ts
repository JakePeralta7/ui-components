import { expect, type Page, test } from '@playwright/test';
import {
  HOST_ACCENT_THEMES,
  HOST_ACCENT_VAR_NAMES,
  type HostAccentTheme,
} from '../../.storybook/host-themes';

/**
 * Visual-regression pilot (D14): core stories screenshotted in every
 * generated consumer accent theme (the real accent.css scales from
 * .storybook/host-themes.ts, applied through the same CSS custom properties
 * the apps use) at both pilot viewports (1280 desktop, 320 mobile).
 *
 * Bounded pilot scope — expansion (more stories/states, open-overlay states)
 * is a follow-up, deliberately not here:
 * - Core components + DataTable default: all 5 host accents x light/dark.
 * - DataTable rich states (loading/empty/selectable/expandable/global-search,
 *   the T33 capabilities): all 5 host accents x light; dark-mode rendering of
 *   the table chrome is already guarded by the default-state cross above.
 * Story IDs are the Storybook-auto-generated ids of the existing stories
 * (verified against storybook-static/index.json); no new stories were added.
 * Menu is captured in its resting (closed-trigger) story state.
 */

interface PilotStory {
  label: string;
  slug: string;
  storyId: string;
}

const CORE_STORIES: PilotStory[] = [
  { label: 'Button primary', slug: 'button-primary', storyId: 'ui-button--primary' },
  { label: 'Button brand', slug: 'button-brand', storyId: 'ui-button--brand' },
  { label: 'Badge success', slug: 'badge-success', storyId: 'ui-badge--success' },
  {
    label: 'Dialog confirm (danger)',
    slug: 'dialog-confirm-danger',
    storyId: 'ui-confirmdialog--danger',
  },
  { label: 'Menu default', slug: 'menu-default', storyId: 'ui-menu--default' },
  { label: 'FormField text input', slug: 'formfield-text', storyId: 'ui-form-fields--text' },
  { label: 'FormField select', slug: 'formfield-select', storyId: 'ui-form-fields--select' },
  { label: 'DataTable default', slug: 'datatable-default', storyId: 'ui-datatable--default' },
];

const DATATABLE_RICH_STORIES: PilotStory[] = [
  { label: 'DataTable loading', slug: 'datatable-loading', storyId: 'ui-datatable--loading' },
  { label: 'DataTable empty', slug: 'datatable-empty', storyId: 'ui-datatable--empty' },
  {
    label: 'DataTable selectable',
    slug: 'datatable-selectable',
    storyId: 'ui-datatable--selectable',
  },
  {
    label: 'DataTable expandable',
    slug: 'datatable-expandable',
    storyId: 'ui-datatable--expandable',
  },
  {
    label: 'DataTable global search',
    slug: 'datatable-global-search',
    storyId: 'ui-datatable--global-search',
  },
];

/** Neutralizes animation/transition/caret/scrollbar nondeterminism in-page. */
const STABILIZE_CSS = `
  *,
  *::before,
  *::after {
    animation-duration: 0s !important;
    animation-delay: 0s !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    scroll-behavior: auto !important;
    caret-color: transparent !important;
  }
  html {
    scrollbar-width: none !important;
  }
  ::-webkit-scrollbar {
    display: none !important;
    width: 0 !important;
    height: 0 !important;
  }
`;

function storyUrl(storyId: string, hostAccentId: string, theme: 'light' | 'dark'): string {
  const globals = `theme:${theme};hostAccent:${hostAccentId}`;
  return `/iframe.html?id=${storyId}&viewMode=story&globals=${encodeURIComponent(globals)}`;
}

async function stabilize(page: Page): Promise<void> {
  await page.addStyleTag({ content: STABILIZE_CSS });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
}

async function captureStory(
  page: Page,
  story: PilotStory,
  host: HostAccentTheme,
  theme: 'light' | 'dark',
): Promise<void> {
  await page.goto(storyUrl(story.storyId, host.id, theme));
  await page.waitForLoadState('load');
  await expect(page.locator('#storybook-root')).toBeAttached();
  // Deterministic readiness: the Storybook iframe first paints a loading
  // spinner inside #storybook-root, so DOM presence alone races the mount
  // under parallel load. The host-accent decorator runs in a useEffect after
  // the story commits and stamps the scale as inline custom properties on
  // <html>; the dark class comes from the theme decorator. Poll until both
  // match the requested theme exactly — only then is the story on screen.
  const scale = theme === 'dark' ? host.dark : host.light;
  await expect
    .poll(() =>
      page.evaluate(
        (args: { names: string[]; expected: string[]; wantDark: boolean }) => {
          const root = document.documentElement;
          const darkOk = root.classList.contains('dark') === args.wantDark;
          const varsOk = args.names.every(
            (name, index) => root.style.getPropertyValue(name).trim() === args.expected[index],
          );
          return darkOk && varsOk;
        },
        {
          names: [...HOST_ACCENT_VAR_NAMES],
          expected: HOST_ACCENT_VAR_NAMES.map((name) => scale[name]),
          wantDark: theme === 'dark',
        },
      ),
    )
    .toBe(true);
  await stabilize(page);
  await page.mouse.move(-100, -100);
  await expect(page).toHaveScreenshot(`${story.slug}-${host.id}-${theme}.png`);
}

for (const story of CORE_STORIES) {
  test.describe(story.label, () => {
    for (const host of HOST_ACCENT_THEMES) {
      for (const theme of ['light', 'dark'] as const) {
        test(`${host.label} ${theme}`, async ({ page }) => {
          await captureStory(page, story, host, theme);
        });
      }
    }
  });
}

for (const story of DATATABLE_RICH_STORIES) {
  test.describe(story.label, () => {
    for (const host of HOST_ACCENT_THEMES) {
      test(`${host.label} light`, async ({ page }) => {
        await captureStory(page, story, host, 'light');
      });
    }
  });
}

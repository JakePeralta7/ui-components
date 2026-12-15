#!/usr/bin/env node
/**
 * Storybook a11y test-mode: run axe over every story in the BUILT Storybook
 * (storybook-static/index.json) in a real Chromium page and fail on
 * `serious`/`critical` violations — the same blocking policy as the Vitest
 * helper in src/test/axe.ts. `moderate`/`minor` findings are counted and
 * reported but do not gate.
 *
 * Usage (from the ui-components repo root):
 *   pnpm run build-storybook          # prerequisite (storybook-static/)
 *   pnpm run test:storybook-a11y
 *   node scripts/check-storybook-a11y.mjs --filter <substring>  # subset run
 *
 * Why not @storybook/test-runner? Census (2026-12-15): test-runner 0.26.1
 * peers Storybook ^10 only, announces end-of-support, and crashes on
 * Storybook 11 (`previewConfig.getFieldValue is not a function`). This is
 * the repo-incumbent equivalent instead: Playwright (already used by the
 * visual pilot in tests/visual/) + axe-core (already a devDependency),
 * driving the same built Storybook the visual pilot screenshots. The
 * static server is the visual pilot's tests/visual/serve-storybook.mjs,
 * spawned here and torn down on exit.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = process.env.STORYBOOK_A11Y_URL ?? 'http://127.0.0.1:6006';
const AXE_PATH = path.join(repoRoot, 'node_modules', 'axe-core', 'axe.min.js');
const BLOCKING_IMPACTS = new Set(['serious', 'critical']);

/** Story entries of a built index.json, optionally substring-filtered by id. */
export function selectStories(index, filter) {
  const entries = Object.values(index?.entries ?? {}).filter((entry) => entry.type === 'story');
  if (!filter) return entries;
  return entries.filter((entry) => entry.id.includes(filter));
}

// Narrow, auditable waivers: (story, rule) pairs that are known findings
// triaged at census time. A waiver never hides a NEW story or rule — CopyButton
// reuse in a future story fails until triaged here. Reasons cite the
// component line and the follow-up in the T75-UI report.
//
// Background: --fg-subtle is the decorative-only text token in
// src/styles/tokens.css ("masked values, separators") and is already
// excluded by scripts/check-contrast.mjs; in a real browser axe still
// reports its 3.36:1 pair as a serious color-contrast violation wherever
// functional copy mistakenly uses it.
export const A11Y_WAIVERS = [
  {
    storyId: 'flow-flowcanvas--empty',
    rule: 'color-contrast',
    reason:
      'FlowCanvas place-a-node hint in --fg-subtle (src/flow/FlowCanvas.tsx:811); follow-up F1: informational copy belongs in --fg-faint',
  },
  {
    storyId: 'flow-flowcanvas--with-routes',
    rule: 'color-contrast',
    reason:
      'FlowCanvas place-a-node hint in --fg-subtle (src/flow/FlowCanvas.tsx:811); follow-up F1: informational copy belongs in --fg-faint',
  },
  {
    storyId: 'ui-copybutton--custom-label',
    rule: 'color-contrast',
    reason:
      'CopyButton label in --fg-subtle (src/ui/CopyButton.tsx:83); follow-up F2: functional label belongs in --fg-faint',
  },
  {
    storyId: 'ui-copybutton--with-label',
    rule: 'color-contrast',
    reason:
      'CopyButton label in --fg-subtle (src/ui/CopyButton.tsx:83); follow-up F2: functional label belongs in --fg-faint',
  },
  {
    storyId: 'ui-form-fields--password-with-saved-secret',
    rule: 'color-contrast',
    reason:
      'masked secret value in --fg-subtle is the tokens.css contract for masked values (src/ui/FormField.tsx:250)',
  },
  {
    storyId: 'ui-primitives--copy',
    rule: 'color-contrast',
    reason:
      'CopyButton label in --fg-subtle (src/ui/CopyButton.tsx:83); follow-up F2: functional label belongs in --fg-faint',
  },
  {
    storyId: 'ui-shared-states--section-chrome',
    rule: 'color-contrast',
    reason:
      'CopyButton label in --fg-subtle (src/ui/CopyButton.tsx:83); follow-up F2: functional label belongs in --fg-faint',
  },
  {
    storyId: 'ui-shared-states--typography',
    rule: 'color-contrast',
    reason:
      'story intentionally showcases the --fg-subtle token itself (decorative-only per tokens.css)',
  },
];

/** Split blocking violations into waived (known, reasoned) and gating. */
export function partitionWaived(storyId, violations, waivers = A11Y_WAIVERS) {
  const blocking = [];
  const waived = [];
  for (const violation of violations) {
    const match = waivers.find(
      (waiver) => waiver.storyId === storyId && waiver.rule === violation.id,
    );
    if (match) waived.push({ ...violation, reason: match.reason });
    else blocking.push(violation);
  }
  return { blocking, waived };
}

/** Flatten axe violations to the blocking (serious/critical) subset. */
export function blockingViolations(violations) {
  const blocking = [];
  for (const violation of violations ?? []) {
    if (!BLOCKING_IMPACTS.has(violation.impact)) continue;
    blocking.push({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: (violation.nodes ?? []).map((node) =>
        Array.isArray(node.target) ? node.target.join(' ') : String(node.target ?? ''),
      ),
    });
  }
  return blocking;
}

async function waitForServer(url, attempts = 60) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return true;
    } catch {
      // server not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

async function runStoryAxe(page, storyId) {
  const url = `${baseUrl}/iframe.html?id=${encodeURIComponent(storyId)}&viewMode=story`;
  await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
  // Deterministic readiness: the iframe first paints a loading spinner
  // inside #storybook-root, several stories render only into a Radix
  // portal at body level (Modal, ConfirmDialog: #storybook-root stays
  // empty), and others render no text at all (Skeleton, Switch). So
  // neither DOM presence nor text content identifies "mounted". Poll a
  // signature of the mounted surface (root markup + body-level dialog
  // count) until it is present and stable across two samples 250ms apart.
  let previousSignature = null;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const signature = await page.evaluate(() => {
      const root = document.querySelector('#storybook-root');
      const dialogs = document.querySelectorAll('[role="dialog"]').length;
      const mounted = Boolean(root && root.children.length > 0) || dialogs > 0;
      return { mounted, sig: `${String(root?.innerHTML.length ?? 0)}|${dialogs}` };
    });
    if (signature.mounted && signature.sig === previousSignature) break;
    previousSignature = signature.sig;
    await page.waitForTimeout(250);
    if (attempt === 59) throw new Error(`story did not mount within 15s: ${storyId}`);
  }
  // Inject a fresh axe instance AFTER mount: addon-a11y bundles its own
  // axe and auto-runs it on story render, so a pre-navigation injection
  // collides with that run ('Axe is already running'). Overwriting
  // window.axe here only affects this evaluate; the addon's module-scoped
  // instance is untouched.
  await page.addScriptTag({ path: AXE_PATH });
  const runAxe = () =>
    page.evaluate(async () => {
      const axe = window.axe;
      if (!axe) throw new Error('axe-core was not injected into the story frame');
      const results = await axe.run(document, { resultTypes: ['violations'] });
      return results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        help: violation.help,
        nodes: violation.nodes.map((node) => ({ target: node.target })),
      }));
    });
  try {
    return await runAxe();
  } catch (error) {
    // addon-a11y's own axe run may still be active on a slow mount.
    if (!String(error?.message ?? error).includes('already running')) throw error;
    await page.waitForTimeout(750);
    return runAxe();
  }
}

export async function main(argv = process.argv.slice(2)) {
  const filterIndex = argv.indexOf('--filter');
  const filter = filterIndex >= 0 ? argv[filterIndex + 1] : undefined;

  const indexPath = path.join(repoRoot, 'storybook-static', 'index.json');
  if (!existsSync(indexPath)) {
    console.error(
      'storybook-a11y: storybook-static/index.json not found. Run `pnpm run build-storybook` first.',
    );
    process.exitCode = 1;
    return;
  }
  if (!existsSync(AXE_PATH)) {
    console.error(
      `storybook-a11y: axe-core bundle not found at ${AXE_PATH}. Run \`pnpm install\` first.`,
    );
    process.exitCode = 1;
    return;
  }
  const stories = selectStories(JSON.parse(readFileSync(indexPath, 'utf8')), filter);
  if (stories.length === 0) {
    console.error(`storybook-a11y: no stories matched${filter ? ` filter '${filter}'` : ''}.`);
    process.exitCode = 1;
    return;
  }

  const server = spawn('node', [path.join(repoRoot, 'tests', 'visual', 'serve-storybook.mjs')], {
    cwd: repoRoot,
    stdio: 'ignore',
  });
  let browser;
  const failures = [];
  const waivedList = [];
  let checked = 0;
  let nonBlocking = 0;
  try {
    if (!(await waitForServer(`${baseUrl}/iframe.html`))) {
      console.error(`storybook-a11y: static server did not come up at ${baseUrl}.`);
      process.exitCode = 1;
      return;
    }
    browser = await chromium.launch();
    const concurrency = 4;
    let next = 0;
    const workers = Array.from({ length: concurrency }, async () => {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      while (next < stories.length) {
        const story = stories[next];
        next += 1;
        checked += 1;
        try {
          const violations = await runStoryAxe(page, story.id);
          const allBlocking = blockingViolations(violations);
          const { blocking, waived } = partitionWaived(story.id, allBlocking);
          nonBlocking += violations.length - allBlocking.length;
          for (const entry of waived) waivedList.push({ storyId: story.id, ...entry });
          if (blocking.length > 0) {
            failures.push({
              storyId: story.id,
              title: story.title,
              name: story.name,
              violations: blocking,
            });
          }
        } catch (error) {
          failures.push({
            storyId: story.id,
            title: story.title,
            name: story.name,
            violations: [
              {
                id: '(harness)',
                impact: 'critical',
                help: String(error?.message ?? error),
                nodes: [],
              },
            ],
          });
        }
      }
      await page.close();
    });
    await Promise.all(workers);
  } finally {
    await browser?.close().catch(() => {});
    server.kill();
  }

  failures.sort((a, b) => a.storyId.localeCompare(b.storyId));
  for (const failure of failures) {
    console.error(`FAIL ${failure.storyId} (${failure.title} / ${failure.name})`);
    for (const violation of failure.violations) {
      console.error(`  [${violation.impact}] ${violation.id}: ${violation.help}`);
      for (const node of violation.nodes.slice(0, 3)) console.error(`    ${node}`);
    }
  }
  waivedList.sort((a, b) => a.storyId.localeCompare(b.storyId));
  for (const entry of waivedList) {
    console.log(`WAIVED ${entry.storyId} [${entry.impact}] ${entry.id}: ${entry.reason}`);
  }
  const blockingCount = failures.reduce((sum, failure) => sum + failure.violations.length, 0);
  console.log(
    'Storybook a11y: ' +
      checked +
      ' stories checked, ' +
      (checked - failures.length) +
      ' passed, ' +
      failures.length +
      ' failed ' +
      '(' +
      blockingCount +
      ' serious/critical violations, ' +
      waivedList.length +
      ' waived, ' +
      nonBlocking +
      ' moderate/minor non-blocking).',
  );
  if (failures.length > 0) process.exitCode = 1;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main().catch((error) => {
    console.error(`storybook-a11y: ${error?.stack ?? error}`);
    process.exitCode = 1;
  });
}

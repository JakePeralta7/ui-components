import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const readRepo = (relative) => readFileSync(path.join(repoRoot, relative), 'utf8');
const pkg = JSON.parse(readRepo('package.json'));
const npmrc = readRepo('.npmrc');
const publishYml = readRepo('.github/workflows/publish.yml');
const ciYml = readRepo('.github/workflows/ci.yml');

/**
 * Minimal package.json "exports" resolution for the string-form targets this
 * package ships: exact keys win over patterns, and among patterns the
 * longest prefix wins (the Node.js specificity rule). Returns the target
 * path with the captured subpath substituted, or null when no key matches.
 */
function resolveExportTarget(exportsField, subpath) {
  const key = subpath === '' ? '.' : `./${subpath}`;
  if (Object.hasOwn(exportsField, key)) return exportsField[key];
  let best = null;
  for (const [pattern, target] of Object.entries(exportsField)) {
    if (!pattern.includes('*')) continue;
    const [prefix, suffix] = pattern.split('*');
    if (!key.startsWith(prefix) || !key.endsWith(suffix)) continue;
    if (!best || prefix.length > best.prefix.length) {
      const captured = key.slice(prefix.length, key.length - suffix.length);
      best = { prefix, resolved: String(target).replace('*', captured) };
    }
  }
  return best?.resolved ?? null;
}

const PROBE_EXTENSIONS = ['', '.ts', '.tsx', '.mts', '.mjs', '.js', '.jsx', '.json', '.css'];

function targetExists(target) {
  return PROBE_EXTENSIONS.some((ext) => existsSync(path.join(repoRoot, target + ext)));
}

describe('package.json publish shape', () => {
  it('is the documented release version, not private, and publishes publicly to npm', () => {
    expect(pkg.name).toBe('@jakeperalta7/ui-components');
    // The version is a release fact owned by the CHANGELOG heading, not a
    // literal to re-edit here: the top `## [x.y.z] - date` entry must match
    // package.json so a bump cannot ship undocumented (or a tag publish an
    // undocumented version).
    const documented = /^## \[(\d+\.\d+\.\d+)\] - /m.exec(readRepo('CHANGELOG.md'))?.[1];
    expect(documented, 'CHANGELOG has a release heading').toBeTruthy();
    expect(pkg.version).toBe(documented);
    expect(pkg.private).not.toBe(true);
    expect(pkg.publishConfig).toEqual({
      access: 'public',
    });
  });

  it('ships src, tooling, and the host-run check scripts (no build output)', () => {
    expect(pkg.files).toContain('src');
    expect(pkg.files).toContain('tooling');
    // Hosts run these gates by path from their web/ dir
    // (node node_modules/@jakeperalta7/ui-components/scripts/... after the
    // registry migration), so they must be in the tarball.
    expect(pkg.files).toContain('scripts/check-bundle.mjs');
    expect(pkg.files).toContain('scripts/check-tokens.mjs');
    expect(pkg.files).toContain('scripts/check-contrast.mjs');
    expect(pkg.files).toContain('scripts/check-icons.mjs');
    for (const entry of pkg.files) {
      expect(existsSync(path.join(repoRoot, entry)), entry).toBe(true);
    }
  });

  it('exports cover every consumer-imported subpath shape', () => {
    // Subpaths gathered from the five consuming apps (Plogger, Dispatch,
    // Ampy3, mcp-gateway, Dossier): their `@ui/...` imports, the relative
    // `ui-components/src/...` stylesheet imports, and the relative tooling
    // imports, each rewritten to its package-specifier form.
    const consumerSubpaths = [
      '',
      'adapters/react-router',
      'adapters/sonner',
      'adapters/themed-sonner',
      'flow',
      'flow/model',
      'flow/flow.css',
      'forms',
      'router',
      'theme-init',
      'hooks/useTheme',
      'lib/cn',
      'lib/graphTokens',
      'lib/http',
      'lib/openapi',
      'lib/preloadError',
      'lib/query-client',
      'layout/AppLayout',
      'layout/CompletionPanel',
      'layout/ErrorSummary',
      'layout/FirstRunShell',
      'layout/Nav',
      'layout/PageLayout',
      'layout/SetupStep',
      'layout/SetupWizard',
      'ui/Badge',
      'ui/Button',
      'ui/Card',
      'ui/ConfirmDialog',
      'ui/CopyButton',
      'ui/DataTable',
      'ui/Dialog',
      'ui/EmptyState',
      'ui/ErrorBoundary',
      'ui/ErrorState',
      'ui/FileDropZone',
      'ui/FileTree',
      'ui/Form',
      'ui/FormField',
      'ui/LoadingSpinner',
      'ui/Menu',
      'ui/Skeleton',
      'ui/StatCard',
      'ui/StatusBadge',
      'ui/Switch',
      'ui/Tabs',
      'styles/tokens.css',
      'styles/theme.css',
      'test/axe',
      'tooling/biome.base.json',
      'tooling/dedupe.mjs',
      'tooling/check-query-keys.mjs',
      'tooling/host-vite.mjs',
      'tooling/playwright.mjs',
      'tooling/shared-icons.mjs',
      'tooling/theme-init.mjs',
      'tooling/theme-snippet.html',
      'tooling/tooling.d.ts',
      'tooling/tsconfig.base.json',
      'tooling/vitest.mjs',
      'package.json',
    ];
    for (const subpath of consumerSubpaths) {
      const target = resolveExportTarget(pkg.exports, subpath);
      expect(target, `exports resolution for '${subpath}'`).not.toBeNull();
      expect(targetExists(target), `'${subpath}' -> '${target}'`).toBe(true);
    }
  });

  it('ships the Playwright helpers without a Playwright runtime dependency', () => {
    // Playwright stays a host devDependency: the factory returns a plain
    // object and the helpers are structurally typed, so ui-components must
    // never declare or import it as a runtime/peer dependency.
    expect(pkg.dependencies ?? {}).not.toHaveProperty('@playwright/test');
    expect(pkg.peerDependencies ?? {}).not.toHaveProperty('@playwright/test');
    expect(readRepo('tooling/playwright.mjs')).not.toMatch(
      /^\s*import\b[^\n]*['"]@playwright\/test['"]/m,
    );
  });

  it('keeps exact entries exact (flow/model is not swallowed by flow/*)', () => {
    expect(resolveExportTarget(pkg.exports, 'flow/model')).toBe('./src/flow/model.ts');
    expect(resolveExportTarget(pkg.exports, 'flow/flow.css')).toBe('./src/flow/flow.css');
    expect(resolveExportTarget(pkg.exports, '')).toBe('./src/index.ts');
  });
});

describe('.npmrc registry config', () => {
  it('targets the public npm registry with no committed auth', () => {
    expect(npmrc).not.toContain('npm.pkg.github.com');
    expect(npmrc).not.toContain('_authToken');
    expect(npmrc).not.toMatch(/ghp_[A-Za-z0-9]+|github_pat_[A-Za-z0-9_]+|npm_[A-Za-z0-9]+/);
  });
});

function actionPins(yml) {
  const pins = new Map();
  for (const match of yml.matchAll(/uses:\s*([^\s@]+)@([0-9a-f]{40})\b/g))
    pins.set(match[1], match[2]);
  return pins;
}

describe('publish workflow', () => {
  it('triggers only on v* tags and never cancels an in-flight publish', () => {
    expect(publishYml).toMatch(/tags:\s*\n\s*-\s*['"]v\*['"]/);
    expect(publishYml).toContain('cancel-in-progress: false');
    expect(publishYml).toMatch(/timeout-minutes:\s*\d+/);
  });

  it('grants only contents: read and id-token: write for trusted publishing', () => {
    const lines = publishYml.split(/\r?\n/);
    const start = lines.indexOf('permissions:');
    expect(start).toBeGreaterThan(-1);
    const blockLines = [];
    for (const line of lines.slice(start + 1)) {
      if (line.trim() === '' || !/^\s/.test(line)) break;
      blockLines.push(line);
    }
    const granted = blockLines.map((line) => line.trim().split(':')[0]);
    expect(granted).toEqual(['contents', 'id-token']);
    expect(blockLines.join('\n')).toContain('contents: read');
    expect(blockLines.join('\n')).toContain('id-token: write');
  });

  it('reuses ci.yml exact action pins (40-hex SHAs)', () => {
    const publishPins = actionPins(publishYml);
    const ciPins = actionPins(ciYml);
    expect(publishPins.size).toBeGreaterThan(0);
    for (const [action, sha] of publishPins) {
      expect(ciPins.get(action), action).toBe(sha);
    }
    expect(publishYml).not.toMatch(/uses:\s*[^\s@]+@(?!\b[0-9a-f]{40}\b)\S+/);
  });

  it('checks out without persisted credentials and registers the npm registry', () => {
    expect(publishYml).toContain('persist-credentials: false');
    expect(publishYml).toMatch(/registry-url:\s*['"]https:\/\/registry\.npmjs\.org['"]/);
    expect(publishYml).toContain('pnpm install --frozen-lockfile');
  });

  it('fails when the tag does not match package.json version', () => {
    expect(publishYml).toContain('GITHUB_REF_NAME');
    expect(publishYml).toContain("require('./package.json').version");
    expect(publishYml).toContain('does not match package.json version');
  });

  it('runs every repo gate before publishing with the workflow token', () => {
    const gates = [
      'pnpm run typecheck',
      'pnpm run test:coverage',
      'pnpm run check:tokens',
      'pnpm run check:contrast',
      'pnpm run check:icons',
      'pnpm run check:manifest',
      'pnpm run check:presentational',
      'pnpm run lint',
      'pnpm run build-storybook',
    ];
    const publishIndex = publishYml.indexOf('npm publish');
    expect(publishIndex).toBeGreaterThan(-1);
    for (const gate of gates) {
      const gateIndex = publishYml.indexOf(gate);
      expect(gateIndex, gate).toBeGreaterThan(-1);
      expect(gateIndex, gate).toBeLessThan(publishIndex);
    }
    // Trusted publishing: OIDC identity from the runner, no stored token.
    expect(publishYml).toContain('id-token: write');
    expect(publishYml).not.toContain('NODE_AUTH_TOKEN');
    expect(publishYml).not.toContain('secrets.NPM_TOKEN');
    expect(publishYml).toContain('npm publish --access public');
    expect(publishYml).not.toContain('npm publish --provenance');
  });
});

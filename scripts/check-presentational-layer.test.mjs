import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { checkPresentationalLayer } from './check-presentational-layer.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const scriptPath = path.join(scriptsDir, 'check-presentational-layer.mjs');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function makeTree(files) {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-presentational-'));
  tempDirs.push(root);
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(root, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return root;
}

function runCli(args) {
  return spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
}

describe('presentational-layer guard', () => {
  it('passes when ui/layout import only presentational, hook, lib, and router contract modules', () => {
    const root = makeTree({
      'src/ui/Button.tsx': [
        "import type { ReactNode } from 'react';",
        "import { useTheme } from '../hooks/useTheme';",
        "import { useUiRouter } from '../router';",
        "import { cn } from '../lib/cn';",
        "import { Card } from './Card';",
        'export const Button = () => null;',
      ].join('\n'),
      'src/layout/AppLayout.tsx': [
        "import { useUiNavigate } from '../router';",
        "import { Nav } from './Nav';",
        'export const AppLayout = () => null;',
      ].join('\n'),
      // Stories and tests may mount adapters/optional peers for demos/tests.
      'src/ui/Button.stories.tsx': [
        "import { MemoryRouter } from 'react-router-dom';",
        "import { ReactRouterUiProvider } from '../adapters/react-router';",
        'export default {};',
      ].join('\n'),
      'src/ui/Button.test.tsx': [
        "import { MemoryRouter } from 'react-router-dom';",
        "import { ReactRouterUiProvider } from '../adapters/react-router';",
        'export {};',
      ].join('\n'),
    });
    expect(checkPresentationalLayer(root).problems).toEqual([]);
    const checked = runCli(['--root', root]);
    expect(checked.status).toBe(0);
    expect(checked.stdout).toContain('Presentational layer check passed (2 files');
  });

  it('recursively guards nested ui/layout folders and allows new presentational files', () => {
    const root = makeTree({
      'src/ui/forms/NewField.tsx': [
        "import { Button } from '../Button';",
        "import { useUiRouter } from '../../router';",
        'export const NewField = () => null;',
      ].join('\n'),
      'src/layout/settings/SettingsRow.tsx': [
        "import { Field } from '../../ui/FormField';",
        'export const SettingsRow = () => null;',
      ].join('\n'),
      'src/layout/settings/BadRow.tsx':
        "import { clip } from '../../flow/model';\nexport const X = 1;\n",
    });
    const { problems, filesChecked } = checkPresentationalLayer(root);
    expect(filesChecked).toBe(3);
    expect(problems).toEqual([
      expect.stringContaining(
        "src/layout/settings/BadRow.tsx:1: forbidden import '../../flow/model'",
      ),
    ]);
  });

  it('flags transport, query-client, and openapi imports in ui', () => {
    const root = makeTree({
      'src/ui/Button.tsx': [
        "import { fetchJson } from '../lib/http';",
        "import { createQueryClient } from '../lib/query-client';",
        "import type { paths } from '../lib/openapi';",
        'export const Button = () => null;',
      ].join('\n'),
    });
    const { problems } = checkPresentationalLayer(root);
    expect(problems).toHaveLength(3);
    expect(problems.join('\n')).toContain("forbidden import '../lib/http'");
    expect(problems.join('\n')).toContain("forbidden import '../lib/query-client'");
    expect(problems.join('\n')).toContain("forbidden import '../lib/openapi'");
    const checked = runCli(['--root', root]);
    expect(checked.status).toBe(1);
    expect(checked.stderr).toContain('check-presentational-layer:');
  });

  it('flags router adapters, router packages, and flow imports in layout and ui', () => {
    const root = makeTree({
      'src/layout/AppLayout.tsx': [
        "import { ReactRouterUiProvider } from '../adapters/react-router';",
        "import { MemoryRouter } from 'react-router-dom';",
        "import { layoutFlow } from '../flow/model';",
        'export const AppLayout = () => null;',
      ].join('\n'),
      'src/ui/Button.tsx': [
        "import '@jakeperalta7/ui-components/flow';",
        "export { fetchJson } from '../lib/http';",
        "const load = () => import('../flow/FlowCanvas');",
        'export const Button = () => null;',
      ].join('\n'),
    });
    const { problems } = checkPresentationalLayer(root);
    const joined = problems.join('\n');
    expect(joined).toContain("forbidden import '../adapters/react-router'");
    expect(joined).toContain("forbidden import 'react-router-dom'");
    expect(joined).toContain("forbidden import '../flow/model'");
    expect(joined).toContain("forbidden import '@jakeperalta7/ui-components/flow'");
    expect(joined).toContain("forbidden import '../lib/http'");
    expect(joined).toContain("forbidden import '../flow/FlowCanvas'");
    expect(problems).toHaveLength(6);
  });
});

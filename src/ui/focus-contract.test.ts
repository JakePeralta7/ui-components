import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Source-level contract for EAB-58: no legacy 1px/40% accent ring, and the
// canonical focus-ring never coexists with the outline suppression utility.
const OUTLINE_SUPPRESSION = ['outline', 'none'].join('-');
const uiDir = path.dirname(fileURLToPath(import.meta.url));

function sourceFiles(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      sourceFiles(full, files);
    } else if (/\.(tsx?|css)$/.test(entry.name) && !/\.(test|stories)\.tsx?$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const files = sourceFiles(uiDir).map((file) => ({
  name: path.relative(uiDir, file).replaceAll('\\', '/'),
  source: readFileSync(file, 'utf8'),
}));

describe('focus and control-border contract', () => {
  it('never uses the legacy 1px/40% accent focus ring', () => {
    const offenders = files
      .filter(({ source }) => /focus:ring-1\b|focus:ring-accent-500\/40/.test(source))
      .map(({ name }) => name);
    expect(offenders).toEqual([]);
  });

  it('never combines focus-ring with outline suppression', () => {
    const offenders: string[] = [];
    for (const { name, source } of files) {
      for (const [index, line] of source.split(/\r?\n/).entries()) {
        if (line.includes('focus-ring') && line.includes(OUTLINE_SUPPRESSION)) {
          offenders.push(`${name}:${index + 1}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps the canonical focus-ring in the EAB-58 migrated controls', () => {
    const byName = new Map(files.map((file) => [file.name, file.source]));
    for (const name of ['DataTable.tsx', 'FormField.tsx', 'Menu.tsx']) {
      expect(byName.get(name)).toContain('focus-ring');
    }
  });

  it('uses the control boundary token for native form controls', () => {
    const byName = new Map(files.map((file) => [file.name, file.source]));
    expect(byName.get('FormField.tsx')).toContain('border-control');
    expect(byName.get('DataTable.tsx')).toContain('border-control');
  });
});

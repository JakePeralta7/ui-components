import { describe, expect, it } from 'vitest';
import { collectViolations } from './check-deprecated-aliases.mjs';

const scan = (path, content) => collectViolations([{ path, content }]);

describe('collectViolations', () => {
  it('flags the Badge tone prop but not data-tone attributes', () => {
    expect(scan('src/ui/X.tsx', '<Badge tone="warn">x</Badge>')).toHaveLength(1);
    expect(scan('src/ui/X.tsx', '<Badge variant="warning">x</Badge>')).toHaveLength(0);
    expect(scan('src/ui/X.tsx', '<span data-tone={t}>x</span>')).toHaveLength(0);
  });

  it('flags BadgeTone outside its defining file', () => {
    expect(scan('src/ui/X.tsx', 'import type { BadgeTone } from "./Badge";')).toHaveLength(1);
    expect(scan('src/ui/Badge.tsx', 'export type BadgeTone = "warn";')).toHaveLength(0);
  });

  it('flags MenuItem destructive but not the word in prose', () => {
    expect(scan('src/ui/X.tsx', '<MenuItem destructive>Delete</MenuItem>')).toHaveLength(1);
    expect(scan('src/ui/X.tsx', '<MenuItem variant="danger">Delete</MenuItem>')).toHaveLength(0);
    expect(scan('src/ui/ConfirmDialog.tsx', '/** least destructive action */')).toHaveLength(0);
  });

  it('flags Field htmlFor but not a raw label htmlFor', () => {
    expect(scan('src/ui/X.tsx', '<Field htmlFor="n" label="Name">')).toHaveLength(1);
    expect(scan('src/ui/X.tsx', '<label htmlFor="n">Name</label>')).toHaveLength(0);
    expect(scan('src/ui/X.tsx', '<Field label="Name">')).toHaveLength(0);
  });

  it('flags adapter usePathname() calls outside the provider', () => {
    expect(scan('src/ui/X.tsx', 'const p = adapter.usePathname();')).toHaveLength(1);
    expect(scan('src/router.tsx', 'resolvedAdapter.usePathname();')).toHaveLength(0);
  });

  it('excludes test files and the generated barrel from the scan', () => {
    expect(scan('src/ui/X.test.tsx', '<MenuItem destructive>x</MenuItem>')).toHaveLength(0);
    expect(scan('src/index.ts', 'export { type BadgeTone } from "./ui/Badge";')).toHaveLength(0);
  });

  it('reports 1-based line numbers', () => {
    const violations = scan('src/ui/X.tsx', 'line one\nline two\n<Badge tone="warn">x</Badge>');
    expect(violations[0].line).toBe(3);
    expect(violations[0].rule).toBe('badge-tone-prop');
  });
});

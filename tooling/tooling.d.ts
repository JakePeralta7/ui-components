/**
 * Type declarations for the shared Vite/Vitest tooling modules in this
 * directory (tooling/*.mjs ships without declaration files).
 *
 * This file replaces the near-identical hand-declared copies previously
 * living in the hosts: Dispatch web/src/tooling.d.ts and mcp-gateway
 * web/tooling.d.ts (identical except quoting and one paragraph about
 * Dispatch's Dockerfile copying src/ wholesale). Adopting hosts delete
 * their copy and instead include this file from their tsconfig, e.g.
 * "include": ["src", "vite.config.ts", "ui-components/tooling/tooling.d.ts"]
 * (path relative to the host tsconfig, which sits in web/). Dispatch
 * keeps its copy under src/ only if its Docker build still needs it
 * there; the declarations themselves are identical either way.
 *
 * Each module gets its own suffix wildcard declaration, so named-export
 * checking stays per file: a host importing
 * './ui-components/tooling/dedupe.mjs' is matched by the 'dedupe.mjs'
 * declaration below even though the specifier is relative. Argument
 * shapes are typed from the JSDoc contracts in each .mjs module.
 */

declare module '*/tooling/dedupe.mjs' {
  export interface DedupeAlias {
    find: RegExp;
    replacement: string;
  }

  export interface DedupeResolveConfig {
    dedupe: string[];
    alias: DedupeAlias[];
  }

  export const PEER_DEDUPE: string[];

  export function dedupeResolveConfig(nodeModulesDir: string): DedupeResolveConfig;
}

declare module '*/tooling/shared-icons.mjs' {
  import type { Plugin } from 'vite';

  export interface SharedIconsPluginOptions {
    iconsDir: string;
    publicDir?: string | false;
    base?: string;
  }

  export function sharedIconsPlugin(options: SharedIconsPluginOptions): Plugin;
}

declare module '*/tooling/theme-init.mjs' {
  import type { Plugin } from 'vite';

  export interface ThemeInitPluginOptions {
    storageKey?: string;
    defaultTheme?: 'light' | 'dark' | 'system';
    fileName?: string;
  }

  export function themeInitPlugin(options?: ThemeInitPluginOptions): Plugin;
}

declare module '*/tooling/host-vite.mjs' {
  import type { BuildOptions, Plugin, ProxyOptions, ServerOptions, UserConfig } from 'vite';

  export interface HostThemeOptions {
    storageKey?: string;
    defaultTheme?: 'light' | 'dark' | 'system';
    fileName?: string;
  }

  export interface HostViteConfigOptions {
    base?: string;
    iconsDir: string;
    publicDir?: string | false;
    theme?: HostThemeOptions | false | null;
    proxy?: Record<string, string | ProxyOptions>;
    proxyTarget?: string;
    server?: ServerOptions;
    build?: Partial<BuildOptions>;
    plugins?: Plugin[];
    extraPlugins?: Plugin[];
    aliasStyle?: 'prefix' | 'regex';
    uiSource?: string;
    nodeModulesDir?: string;
    dedupe?: boolean;
    overrides?: UserConfig;
    mergeConfig?: (base: UserConfig, override: UserConfig) => UserConfig;
  }

  export function createHostViteConfig(options: HostViteConfigOptions): UserConfig;
}

declare module '*/tooling/vitest.mjs' {
  import type { Plugin } from 'vite';

  export interface HostVitestConfigOptions {
    plugins?: Plugin[];
    uiSource?: string;
    nodeModulesDir?: string;
    aliasStyle?: 'prefix' | 'regex';
    peerDedupe?: boolean;
    setupFiles?: string | string[];
    include?: string[];
    test?: Record<string, unknown>;
  }

  export interface HostVitestConfig {
    plugins: Plugin[];
    resolve: {
      dedupe?: string[];
      alias: Array<{ find: RegExp | string; replacement: string }>;
    };
    test: Record<string, unknown>;
  }

  export function createHostVitestConfig(options?: HostVitestConfigOptions): HostVitestConfig;
}

declare module '*/tooling/playwright.mjs' {
  /**
   * Structural stand-ins for the Playwright objects the helpers touch, so
   * this declaration never imports '@playwright/test' (it stays a host
   * devDependency, not a dependency of ui-components).
   */
  export interface PageLike {
    evaluate(callback: (arg: unknown) => unknown, arg?: unknown): Promise<unknown>;
    addScriptTag(options: { content?: string; path?: string }): Promise<unknown>;
    screenshot(options: { path: string; fullPage?: boolean }): Promise<unknown>;
  }

  export interface BoundingBoxLocator {
    boundingBox(): Promise<{ x: number; y: number; width: number; height: number } | null>;
  }

  export interface PlaywrightProject {
    name: string;
    use: Record<string, unknown>;
  }

  export interface HostWebServerOptions {
    command: string;
    url?: string;
    reuseExistingServer?: boolean;
    timeout?: number;
    /** Any other Playwright webServer field (cwd, env, stdout, gracefulShutdown, ...) is preserved. */
    [key: string]: unknown;
  }

  export interface HostPlaywrightConfigOptions {
    baseURL?: string;
    port?: number;
    host?: string;
    basePath?: string;
    webServer?: HostWebServerOptions;
    projects?: Array<'desktop' | 'tablet' | 'mobile' | PlaywrightProject>;
    testDir?: string;
    outputDir?: string;
    reporter?: string | unknown[];
    retries?: number;
    timeout?: number;
    expectTimeout?: number;
    fullyParallel?: boolean;
    forbidOnly?: boolean;
    use?: Record<string, unknown>;
    overrides?: Record<string, unknown>;
  }

  export interface HostPlaywrightConfig {
    [key: string]: unknown;
    use: Record<string, unknown>;
    projects: PlaywrightProject[];
    webServer?: HostWebServerOptions;
  }

  export interface ScrollMetrics {
    scrollWidth: number;
    clientWidth: number;
  }

  export interface AxeViolationSummary {
    id: string;
    impact: string | null;
    help: string;
    nodes: string[];
  }

  export const VIEWPORT_PRESETS: Record<'desktop' | 'tablet' | 'mobile', PlaywrightProject>;

  export function createHostPlaywrightConfig(
    options?: HostPlaywrightConfigOptions,
  ): HostPlaywrightConfig;

  export function expectNoHorizontalScroll(
    page: PageLike,
    options?: { label?: string; tolerance?: number; selector?: string; maxWidth?: number },
  ): Promise<ScrollMetrics>;

  export function expectMinTouchTarget(
    locator: BoundingBoxLocator,
    options?: { label?: string; minHeight?: number },
  ): Promise<{ x: number; y: number; width: number; height: number }>;

  export function resolveAxePath(options?: { cwd?: string }): string;

  export function expectNoSeriousAxe(
    page: PageLike,
    options?: { axePath?: string; axeSource?: string; exclude?: string[]; context?: string },
  ): Promise<AxeViolationSummary[]>;

  export function screenshot(
    page: PageLike,
    name: string,
    options?: { dir?: string; fullPage?: boolean; cwd?: string },
  ): Promise<string>;
}

declare module '*/tooling/check-query-keys.mjs' {
  export type QueryKeyStyle = 'auto' | 'named' | 'object';

  export interface QueryKeyCheckOptions {
    root?: string;
    owner?: string;
    srcDir?: string;
    style?: QueryKeyStyle;
    objectName?: string;
    keySuffix?: string;
  }

  export interface QueryKeyCheckResult {
    style: 'named' | 'object';
    ownerPath: string;
    declaredKeys: string[];
    scanned: number;
    errors: string[];
  }

  export function parseQueryKeyArgs(argv: string[]): Required<
    Pick<QueryKeyCheckOptions, 'root' | 'srcDir' | 'style' | 'objectName' | 'keySuffix'>
  > & {
    owner: string | undefined;
    help: boolean;
  };

  export function ownerKeys(
    ownerSource: string,
    style: 'named' | 'object',
    options: { objectName: string; keySuffix: string },
  ): Set<string>;

  export function runQueryKeyCheck(options: QueryKeyCheckOptions): QueryKeyCheckResult;

  export function extractQueryKeyValue(text: string, start: number): string;
}

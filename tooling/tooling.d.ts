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

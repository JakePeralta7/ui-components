/**
 * Serves and emits only the SVGs from the shared icons submodule.
 *
 * Single implementation of the plugin hosts previously copy-pasted into
 * every vite.config.ts. Files that already exist in the host's publicDir
 * (for example a host favicon) keep their local version, and everything
 * that is not a top-level .svg file in iconsDir (the submodule's .git
 * directory, docs, nested assets) is never copied into dist.
 *
 * Host usage (from web/vite.config.ts, consuming this repo as a submodule):
 *   import { sharedIconsPlugin } from './ui-components/tooling/shared-icons.mjs';
 *
 *   const iconsDir = fileURLToPath(new URL('./icons', import.meta.url));
 *   const publicDir = fileURLToPath(new URL('./public', import.meta.url));
 *   plugins: [sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' })]
 *
 * Manifest consumption: when `icons.manifest.json` exists in iconsDir
 * (the Icons repo registry: `{ "icons": [{ "filename": "<name>.svg" }] }`),
 * the served set is the manifest intersected with the on-disk top-level
 * `.svg` files — an on-disk SVG with no manifest row is not served, and a
 * manifest row with no on-disk file is ignored here (the Icons repo CI
 * cross-validates the two). A malformed manifest fails loudly. When the
 * manifest is absent (older pins), the previous directory-scan behaviour
 * applies unchanged.
 *
 * Variants this supports:
 * - base '/ui/' with a publicDir: local public files win over icons.
 * - base '/' served from the root, with or without a publicDir.
 * - publicDir: false (or omitted): no local precedence; icons win.
 *
 * Path arguments should be absolute (as produced by fileURLToPath). A
 * relative publicDir is resolved against the current working directory,
 * matching how Vite resolves publicDir against the Vite root.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

function normalizeBase(base) {
  if (!base) return '/';
  const withLeadingSlash = base.startsWith('/') ? base : `/${base}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

/**
 * @param {{ iconsDir: string, publicDir?: string | false, base?: string }} options
 *   iconsDir: absolute path to the icons submodule root (SVGs live at its root).
 *   publicDir: absolute path of the host public dir, or false/omitted for none.
 *   base: the Vite base the icons are served under ('/ui/' or '/'). Defaults
 *     to '/'. When the plugin runs under Vite, the resolved config base
 *     (configResolved) takes precedence, so a CLI --base override works too.
 * @returns a Vite plugin serving icons in dev and emitting them on build.
 */
export function sharedIconsPlugin({ iconsDir, publicDir, base = '/' } = {}) {
  if (!iconsDir || typeof iconsDir !== 'string') {
    throw new TypeError(
      'sharedIconsPlugin: iconsDir (absolute path to the icons submodule root) is required.',
    );
  }
  let activeBase = normalizeBase(base);
  const localPublicDir = publicDir ? resolve(publicDir) : null;

  const manifestPath = join(iconsDir, 'icons.manifest.json');

  // null when no manifest is present (old-pin directory scan); otherwise the
  // set of filenames the manifest lists. Throws on a malformed manifest.
  const manifestNames = () => {
    if (!existsSync(manifestPath)) return null;
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch (error) {
      throw new Error(
        `sharedIconsPlugin: cannot parse icons manifest "${manifestPath}": ${error.message}`,
        { cause: error },
      );
    }
    const entries = Array.isArray(parsed) ? parsed : parsed?.icons;
    if (!Array.isArray(entries)) {
      throw new Error(
        `sharedIconsPlugin: icons manifest "${manifestPath}" must be an object with an "icons" list.`,
      );
    }
    const names = new Set();
    for (const entry of entries) {
      const filename = typeof entry === 'string' ? entry : entry?.filename;
      if (typeof filename !== 'string' || !filename) {
        throw new Error(
          `sharedIconsPlugin: icons manifest "${manifestPath}" entries must be filenames or objects with a string "filename".`,
        );
      }
      names.add(filename);
    }
    return names;
  };

  const svgFiles = () => {
    let entries;
    try {
      entries = readdirSync(iconsDir, { withFileTypes: true });
    } catch (error) {
      throw new Error(`sharedIconsPlugin: cannot read iconsDir "${iconsDir}": ${error.message}`, {
        cause: error,
      });
    }
    const onDisk = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.svg'))
      .map((entry) => entry.name);
    const manifest = manifestNames();
    if (!manifest) return onDisk;
    return onDisk.filter((name) => manifest.has(name));
  };
  const isLocal = (name) => localPublicDir !== null && existsSync(join(localPublicDir, name));

  return {
    name: 'shared-icons',
    configResolved(config) {
      if (config.base) activeBase = normalizeBase(config.base);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) return next();
        let pathname;
        try {
          pathname = decodeURIComponent(req.url.split('?')[0]);
        } catch {
          return next();
        }
        if (!pathname.startsWith(activeBase) || !pathname.endsWith('.svg')) return next();
        const name = pathname.slice(activeBase.length);
        if (!name || name !== basename(name) || name.includes('\\')) return next();
        if (isLocal(name)) return next();
        let manifest;
        try {
          manifest = manifestNames();
        } catch (error) {
          return next(error);
        }
        if (manifest && !manifest.has(name)) return next();
        try {
          const svg = readFileSync(join(iconsDir, name));
          res.setHeader('Content-Type', 'image/svg+xml');
          res.end(svg);
        } catch {
          next();
        }
      });
    },
    generateBundle() {
      for (const file of svgFiles()) {
        if (isLocal(file)) continue;
        this.emitFile({
          type: 'asset',
          fileName: file,
          source: readFileSync(join(iconsDir, file)),
        });
      }
    },
  };
}

export default sharedIconsPlugin;

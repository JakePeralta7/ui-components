/**
 * Canonical CSP-clean pre-paint theme bootstrap.
 *
 * Emits an external classic script whose body is the library's
 * themeInitScript({ storageKey }) output (src/theme-init.ts), serves it
 * in dev, and injects a blocking <script src> tag into index.html. The
 * tag is a classic (non-module, non-deferred) script in <head>, before
 * module scripts, so the theme is applied before first paint. Because
 * the script is an external same-origin file, no inline script is
 * needed and a strict CSP script-src 'self' stays possible.
 *
 * Host usage (from web/vite.config.ts, with @jakeperalta7/ui-components installed):
 *   import { themeInitPlugin } from '@jakeperalta7/ui-components/tooling/theme-init.mjs';
 *
 *   plugins: [themeInitPlugin({ storageKey: 'my-app:theme' })]
 *
 * This module is intentionally dependency-free plain JavaScript: it runs in
 * the host's Node process (Vite config) from inside node_modules, where Node
 * refuses to strip TypeScript types. The implementation mirrors
 * src/theme-init.ts, and tooling.test.mjs asserts byte-for-byte parity.
 *
 * Migration notes for hosts adopting this plugin:
 * - Delete any existing public/<fileName> copy (for example
 *   public/theme-init.js): the plugin emits the file now, and a public
 *   copy would collide with the emitted asset in dist.
 * - index.html needs no placeholder. If a <!-- theme-init --> comment
 *   is present it is replaced in place; if a <script src> tag for the
 *   file already exists it is left untouched; otherwise the tag is
 *   injected before </head> (or before a module script in <head>).
 * - The injected src honours the resolved Vite base (configResolved),
 *   so base '/ui/' yields /ui/theme-init.js with no extra option.
 */
const DEFAULT_THEME_STORAGE_KEY = 'ui-components:theme';

function inlineString(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

// Mirrors src/theme-init.ts (kept in parity by tooling.test.mjs).
function themeInitScript(options = {}) {
  const storageKey = inlineString(options.storageKey ?? DEFAULT_THEME_STORAGE_KEY);
  const fallback =
    options.defaultTheme === 'dark'
      ? 'dark'
      : options.defaultTheme === 'light'
        ? 'light'
        : 'system';
  return `(function(){try{var k=${storageKey};var s=localStorage.getItem(k);var m=(s==='light'||s==='dark'||s==='system')?s:'${fallback}';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){document.documentElement.classList.toggle('dark',${fallback === 'dark'})}})();`;
}

const PLACEHOLDER = '<!-- theme-init -->';

function normalizeBase(base) {
  if (!base) return '/';
  const withLeadingSlash = base.startsWith('/') ? base : `/${base}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

function escapeAttribute(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/**
 * True when a <script> tag in the html already references the emitted
 * file (for example `<script src="/theme-init.js">` or a %BASE_URL% form),
 * so adopting hosts keep their existing tag instead of gaining a second.
 */
function referencesEmittedFile(html, cleanFileName) {
  const lower = html.toLowerCase();
  const needle = cleanFileName.toLowerCase();
  let searchFrom = 0;
  for (;;) {
    const scriptIndex = lower.indexOf('<script', searchFrom);
    if (scriptIndex === -1) return false;
    const tagEndIndex = lower.indexOf('>', scriptIndex);
    if (tagEndIndex === -1) return false;
    if (lower.slice(scriptIndex, tagEndIndex).includes(needle)) return true;
    searchFrom = tagEndIndex + 1;
  }
}

/**
 * @param {{ storageKey?: string, defaultTheme?: 'light' | 'dark' | 'system',
 *   fileName?: string }} [options]
 *   storageKey: localStorage key, forwarded to themeInitScript. Defaults to
 *     the library DEFAULT_THEME_STORAGE_KEY ('ui-components:theme').
 *   defaultTheme: forwarded to themeInitScript; defaults to 'system' there.
 *   fileName: emitted/served file name (origin-relative). Defaults to
 *     'theme-init.js'.
 * @returns a Vite plugin emitting and serving the theme-init script.
 */
export function themeInitPlugin({ storageKey, defaultTheme, fileName = 'theme-init.js' } = {}) {
  if (!fileName || typeof fileName !== 'string') {
    throw new TypeError('themeInitPlugin: fileName must be a non-empty string.');
  }
  const body = themeInitScript({ storageKey, defaultTheme });
  const cleanFileName = fileName.replace(/^\/+/, '');
  let resolvedBase = '/';

  const scriptSrc = () => `${normalizeBase(resolvedBase)}${cleanFileName}`;
  const scriptTag = () => `<script src="${escapeAttribute(scriptSrc())}"></script>`;

  return {
    name: 'theme-init',
    configResolved(config) {
      resolvedBase = config.base ?? '/';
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
        const expected = `${normalizeBase(resolvedBase)}${cleanFileName}`;
        if (pathname !== expected && pathname !== `/${cleanFileName}`) return next();
        res.setHeader('Content-Type', 'application/javascript');
        res.end(body);
      });
    },
    transformIndexHtml(html) {
      if (html.includes(PLACEHOLDER)) {
        return html.replace(PLACEHOLDER, scriptTag());
      }
      if (referencesEmittedFile(html, cleanFileName)) return html;
      const tag = scriptTag();
      const moduleScript = /<script[^>]*\btype\s*=\s*["']module["']/i.exec(html);
      const headCloseIndex = html.toLowerCase().indexOf('</head>');
      let insertAt = -1;
      if (moduleScript && (headCloseIndex === -1 || moduleScript.index < headCloseIndex)) {
        insertAt = moduleScript.index;
      } else if (headCloseIndex !== -1) {
        insertAt = headCloseIndex;
      } else if (moduleScript) {
        insertAt = moduleScript.index;
      }
      if (insertAt === -1) return `${tag}${html}`;
      return `${html.slice(0, insertAt)}${tag}${html.slice(insertAt)}`;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: cleanFileName, source: body });
    },
  };
}

export default themeInitPlugin;

#!/usr/bin/env node
/**
 * Minimal dependency-free static server for the built Storybook, used by the
 * Playwright webServer config (playwright.config.ts). Serves storybook-static/
 * on 127.0.0.1:6006 (the Storybook convention port). Exits 1 with guidance
 * when the build output is missing, so `pnpm test:visual` fails fast with an
 * actionable message instead of a page-load timeout.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const staticDir = path.join(repoRoot, 'storybook-static');
const port = 6006;
const host = '127.0.0.1';

if (!existsSync(path.join(staticDir, 'iframe.html'))) {
  console.error(
    'serve-storybook: storybook-static/iframe.html not found. Run `pnpm build-storybook` first.',
  );
  process.exit(1);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405).end();
    return;
  }
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  const filePath = path.resolve(staticDir, relative);
  if (filePath !== staticDir && !filePath.startsWith(staticDir + path.sep)) {
    response.writeHead(403).end();
    return;
  }
  if (!existsSync(filePath)) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found');
    return;
  }
  const body = readFileSync(filePath);
  response.writeHead(200, {
    'content-type': MIME_TYPES[path.extname(filePath)] ?? 'application/octet-stream',
    'content-length': body.length,
    // Never cache: visual tests must always see the current build.
    'cache-control': 'no-store',
  });
  if (request.method === 'HEAD') response.end();
  else response.end(body);
});

server.listen(port, host, () => {
  console.log(`serve-storybook: serving storybook-static on http://${host}:${port}`);
});

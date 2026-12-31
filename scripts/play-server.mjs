import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

import { fileURLToPath } from 'node:url';

/**
 * Local play-origin server for development and staging checks.
 * Maps /<slug>/<engineVersion>/<buildHash>/<asset> to games/<slug>/dist/<asset>.
 * Production uses object storage plus CDN with the headers in docs/hosting/play-origin-headers.json.
 */
const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'games');
const port = Number(process.env.PLAY_PORT ?? 4173);
const portalOrigin = process.env.LUMEN_PORTAL_ORIGIN ?? 'http://localhost:3000';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://localhost:${port}`);
  const parts = url.pathname.split('/').filter(Boolean);
  // /<slug>/<engineVersion>/<buildHash>/<asset...>
  if (parts.length < 4) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found. Use /<slug>/<engineVersion>/<buildHash>/index.html');
    return;
  }
  const [slug, engineVersion, buildHash, ...assetParts] = parts;
  if (
    !/^[a-z0-9-]+$/.test(slug ?? '') ||
    !/^[0-9A-Za-z.-]+$/.test(engineVersion ?? '') ||
    !/^[a-f0-9]+$/.test(buildHash ?? '')
  ) {
    response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Bad game path.');
    return;
  }
  const base = join(root, slug, 'dist');
  const relative = normalize(assetParts.join('/')).replace(/^(\.\.[/\\])+/, '');
  const file = join(base, relative);
  if (!file.startsWith(base) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Game asset not found.');
    return;
  }
  const extension = extname(file);
  response.writeHead(200, {
    'content-type': types[extension] ?? 'application/octet-stream',
    'content-security-policy': `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; frame-ancestors ${portalOrigin}`,
    'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-content-type-options': 'nosniff',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'cache-control': extension === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  });
  createReadStream(file).pipe(response);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Local play origin listening on http://localhost:${port} (portal ${portalOrigin})`);
});

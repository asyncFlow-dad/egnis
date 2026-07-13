import { file, serve } from 'bun';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const PORT = Number(process.env.PORT || 5173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function resolvePath(pathname) {
  if (pathname === '/') return 'index.html';
  return pathname.replace(/^\//, '');
}

serve({
  port: PORT,
  async fetch(request) {
    const url = new URL(request.url);
    const relativePath = resolvePath(url.pathname);
    const absolutePath = join(ROOT, relativePath);

    const asset = file(absolutePath);
    if (!(await asset.exists())) {
      return new Response('Not Found', { status: 404 });
    }

    const ext = relativePath.slice(relativePath.lastIndexOf('.'));
    const type = MIME[ext] || 'application/octet-stream';

    return new Response(asset, {
      headers: { 'Content-Type': type },
    });
  },
});

console.log(`Preview server running at http://localhost:${PORT}`);

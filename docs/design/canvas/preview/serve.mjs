// Local preview server for the artboards. Never uploaded.
//   node preview/serve.mjs [port]      then open http://localhost:4173/
import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const port = Number(process.argv[2] || 4173);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };

const send = (res, file) => {
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'text/plain', 'cache-control': 'no-store' });
  res.end(readFileSync(file));
};

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const path = decodeURIComponent(url.pathname);
  if (path === '/') {
    const boards = JSON.parse(readFileSync(join(root, 'project/canvas.json'), 'utf8')).order;
    const html = `<!doctype html><meta charset="utf-8"><title>Mocks preview</title>
<body style="font:15px/1.6 system-ui;margin:40px;max-width:720px"><h1>Skills mocks, local preview</h1>
<p>Approximate renderer (<code>preview/support.js</code>). Tweaks via query string: <code>?state=loading&amp;theme=dark</code>.</p>
<ul>${boards.map((b) => `<li><a href="/${b}">${b}</a></li>`).join('')}</ul></body>`;
    res.writeHead(200, { 'content-type': TYPES['.html'] });
    return res.end(html);
  }
  if (path === '/support.js') return send(res, join(here, 'support.js'));
  if (path === '/tokens.css') return send(res, join(root, 'tokens/tokens.css'));
  const file = join(root, 'project', path.replace(/^\/+/, ''));
  if (file.startsWith(join(root, 'project')) && existsSync(file)) return send(res, file);
  res.writeHead(404);
  res.end('not found');
}).listen(port, () => console.log(`preview on http://localhost:${port}/`));

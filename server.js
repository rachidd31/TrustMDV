// Local development server: static files from /public, everything under /api to the same handler Vercel runs.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import api from './api/index.js';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
const root = new URL('./public/', import.meta.url).pathname, port = process.env.PORT || 3000;
createServer(async (req, res) => {
  if (req.url.startsWith('/api/')) return api(req, res);
  if (req.url === '/admin') { res.writeHead(307, { location: '/#admin' }); return res.end(); }
  const path = normalize(req.url.split('?')[0]).replace(/^(\.\.[/\\])+/, '');
  try { const f = await readFile(join(root, path === '/' ? 'index.html' : path)); res.setHeader('content-type', TYPES[extname(path) || '.html'] || 'application/octet-stream'); res.end(f); }
  catch { res.statusCode = 404; res.end('Not found'); }
}).listen(port, () => console.log(`TrustMDV on http://localhost:${port}`));

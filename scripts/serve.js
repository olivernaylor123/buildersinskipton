'use strict';
// Plain static server for docs/ with extension-less URLs. Port 4173 (env PORT overrides).
const http = require('http');
const fs = require('fs');
const path = require('path');
const DOCS = path.resolve(__dirname, '..', 'docs');
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon'
};
const isFile = f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } };
function resolve(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]); } catch (e) { return null; }
  const full = path.join(DOCS, p);
  if (!full.startsWith(DOCS)) return null;
  for (const c of [full, full + '.html', path.join(full, 'index.html')]) if (isFile(c)) return c;
  return null;
}
let BP = process.env.BASE_PATH || '';
if (BP) BP = '/' + BP.replace(/^\/+|\/+$/g, '');
if (BP === '/') BP = '';
http.createServer((req, res) => {
  let url = req.url;
  if (BP) {
    const pth = url.split('?')[0].split('#')[0];
    if (pth === '/') { res.writeHead(302, { Location: BP + '/' }); return res.end(); }
    if (pth === BP) url = '/' + url.slice(BP.length);
    else if (pth.startsWith(BP + '/')) url = url.slice(BP.length);
    else url = '/__outside_base_path__';
  }
  let file = resolve(url);
  let status = 200;
  if (!file) { file = path.join(DOCS, '404.html'); status = 404; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(status, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Serving docs/ at http://localhost:${PORT}`));

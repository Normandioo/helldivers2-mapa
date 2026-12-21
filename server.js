// Modo navegador, sem instalar nada: `node server.js` e abra http://localhost:5173
const http = require('http');
const fs = require('fs');
const path = require('path');
const { getWar } = require('./upstream');

const ROOT = path.join(__dirname, 'renderer');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const PORT = Number(process.env.PORT) || 5173;

http
  .createServer(async (req, res) => {
    let url;
    try { url = new URL(req.url, 'http://x'); } catch { return res.writeHead(400).end(); }
    if (url.pathname.startsWith('/api/')) {
      try {
        const out = await getWar(decodeURIComponent(url.pathname.slice(5)) + url.search);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, ...out }));
      } catch (e) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
      return;
    }
    const file = path.normalize(path.join(ROOT, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!file.startsWith(ROOT)) return res.writeHead(403).end();
    fs.readFile(file, (err, buf) => {
      if (err) return res.writeHead(404).end('404');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(buf);
    });
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Mapa rodando em http://localhost:${PORT}`));

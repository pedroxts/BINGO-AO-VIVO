// Servidor local do BINGO AO VIVO — sem banco de dados.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 8080;
const ROOT = __dirname;
const STATE_FILE = path.join(ROOT, 'bingo-state.json');
let state = { drawn: [], updated: Date.now() };

try {
  const saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  if (saved && Array.isArray(saved.drawn)) state = saved;
} catch (_) {}

function save() {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function send(res, status, data, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}

const server = http.createServer((req, res) => {
  if (req.url === '/api/state' && req.method === 'GET') {
    return send(res, 200, state);
  }

  if (req.url === '/api/state' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 20000) req.destroy();
    });
    req.on('end', () => {
      try {
        const incoming = JSON.parse(body);
        if (!incoming || !Array.isArray(incoming.drawn) ||
            incoming.drawn.length > 90 ||
            incoming.drawn.some(n => !Number.isInteger(n) || n < 1 || n > 90) ||
            new Set(incoming.drawn).size !== incoming.drawn.length) {
          return send(res, 400, { error: 'Estado inválido' });
        }
        state = { drawn: incoming.drawn, updated: Date.now() };
        save();
        return send(res, 200, state);
      } catch (_) {
        return send(res, 400, { error: 'JSON inválido' });
      }
    });
    return;
  }

  const pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.resolve(ROOT, requested);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) {
    return send(res, 403, { error: 'Acesso negado' });
  }
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Arquivo não encontrado', 'text/plain; charset=utf-8');
    const ext = path.extname(file).toLowerCase();
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
    send(res, 200, data, types[ext] || 'application/octet-stream');
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\nBINGO AO VIVO — servidor local iniciado\n');
  console.log('Neste computador: http://localhost:' + PORT);
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) for (const net of list || []) {
    if (net.family === 'IPv4' && !net.internal) console.log('Celular/TV na mesma rede: http://' + net.address + ':' + PORT);
  }
  console.log('\nDeixe esta janela aberta durante o bingo. Ctrl+C encerra.\n');
});

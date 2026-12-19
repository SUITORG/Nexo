'use strict';

/*
 * SuitOS - control local de servidores.
 * Corre en 127.0.0.1:8140 y solo acepta peticiones del MASTER (:8137).
 * No es un servicio de negocio: levanta/detiene los sidecars del MASTER.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile, spawn } = require('child_process');
const net = require('net');

const ROOT = __dirname;
const HOST = '127.0.0.1';
const PORT = Number(process.env.SUIT_CONTROL_PORT || 8140);
const LOG_PATH = path.join(ROOT, 'server-manager.log');
const ORIGINS = new Set([
  'http://127.0.0.1:8137',
  'http://localhost:8137'
]);

const SERVICES = [
  { id: 'master', name: 'MASTER', port: 8137, managed: false, url: 'http://127.0.0.1:8137/MASTER.html' },
  {
    id: 'market', name: 'SuitMarket', port: 3020, managed: true,
    cmd: 'python', args: [path.join(ROOT, 'SuitMarket', 'api', 'server.py')],
    cwd: ROOT, env: { PORT: '3020' }, url: 'http://127.0.0.1:3020/'
  },
  {
    id: 'compromisos', name: 'SuitCompromisos', port: 8138, managed: true,
    cmd: process.execPath, args: [path.join(ROOT, 'SuitCompromisos', 'server.js')],
    cwd: ROOT, url: 'http://127.0.0.1:8138/api/health'
  },
  {
    id: 'ideas', name: 'SuitIdeasSaaS', port: 8099, managed: true,
    cmd: process.execPath, args: [path.join(ROOT, 'SuitIdeasSaaS', 'serve-panel.js')],
    cwd: ROOT, url: 'http://127.0.0.1:8099/panel.html'
  },
  {
    id: 'gmail', name: 'SuitGmail', port: 3021, managed: true,
    cmd: process.execPath, args: [path.join(ROOT, 'SuitGmail', 'server.js')],
    cwd: ROOT, url: 'http://127.0.0.1:3021/'
  },
  {
    id: 'suitai', name: 'SuitAI', port: 3010, managed: true,
    cmd: process.execPath, args: [path.join(ROOT, 'SuitAI', 'index.js')],
    cwd: ROOT, env: { PORT: '3010' }, url: 'http://127.0.0.1:3010/api/ai/health'
  },
  {
    id: 'diccionario', name: 'Diccionario', port: 3013, managed: true,
    cmd: process.execPath, args: [path.join(ROOT, 'SuitMiDBdic', 'index.js')],
    cwd: ROOT, env: { PORT: '3013' }, url: 'http://127.0.0.1:3013/'
  }
];

function log(message) {
  const line = '[' + new Date().toISOString() + '] ' + message + '\n';
  try { fs.appendFileSync(LOG_PATH, line, 'utf8'); } catch (e) { /* best effort */ }
}

function send(res, status, data, origin) {
  const body = JSON.stringify(data);
  if (origin && ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function allowedOrigin(req) {
  const origin = req.headers.origin;
  return !origin || ORIGINS.has(origin);
}

function isPortOpen(port) {
  return new Promise(resolve => {
    const socket = net.connect({ host: HOST, port: port });
    let settled = false;
    const done = value => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(450);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

function getListeningMap() {
  return new Promise(resolve => {
    execFile('netstat', ['-ano', '-p', 'tcp'], { encoding: 'utf8', windowsHide: true }, (err, stdout) => {
      const map = {};
      if (err || !stdout) return resolve(map);
      for (const line of stdout.split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5 || parts[0] !== 'TCP' || parts[3] !== 'LISTENING') continue;
        const match = parts[1].match(/:(\d+)$/);
        if (match) map[Number(match[1])] = Number(parts[4]);
      }
      resolve(map);
    });
  });
}

function waitForPort(port, shouldBeOpen, timeoutMs) {
  const started = Date.now();
  return new Promise(resolve => {
    const check = async () => {
      const open = await isPortOpen(port);
      if (open === shouldBeOpen) return resolve(true);
      if (Date.now() - started >= timeoutMs) return resolve(false);
      setTimeout(check, 450);
    };
    check();
  });
}

function launch(svc) {
  return new Promise((resolve, reject) => {
    const env = Object.assign({}, process.env, svc.env || {});
    const fd = fs.openSync(LOG_PATH, 'a');
    let child;
    try {
      child = spawn(svc.cmd, svc.args, {
        cwd: svc.cwd || ROOT,
        env: env,
        detached: true,
        windowsHide: true,
        stdio: ['ignore', fd, fd]
      });
    } catch (e) {
      fs.closeSync(fd);
      return reject(e);
    }
    let settled = false;
    const finish = (err) => {
      if (settled) return;
      settled = true;
      try { fs.closeSync(fd); } catch (e) { /* child keeps its own handle */ }
      if (err) reject(err); else resolve(child.pid);
    };
    child.once('error', finish);
    child.once('spawn', () => {
      child.unref();
      finish();
    });
  });
}

async function status() {
  const pids = await getListeningMap();
  const services = await Promise.all(SERVICES.map(async svc => {
    const open = await isPortOpen(svc.port);
    return {
      id: svc.id,
      name: svc.name,
      port: svc.port,
      url: svc.url,
      managed: svc.managed,
      running: open,
      pid: open ? (pids[svc.port] || null) : null
    };
  }));
  return services;
}

async function startService(svc, onlyMissing) {
  if (!svc.managed) {
    return { id: svc.id, name: svc.name, action: 'protected', running: true, message: 'MASTER no se reinicia desde aquí' };
  }
  if (await isPortOpen(svc.port)) {
    return { id: svc.id, name: svc.name, action: 'skipped', running: true, message: 'Ya estaba arriba' };
  }
  if (onlyMissing === false) {
    // La UI siempre usa el modo seguro: si ya está arriba, no se toca.
  }
  try {
    log('start ' + svc.id + ' (' + svc.port + ')');
    const pid = await launch(svc);
    const up = await waitForPort(svc.port, true, 20000);
    return {
      id: svc.id, name: svc.name, action: up ? 'started' : 'error',
      running: up, pid: up ? pid : null,
      message: up ? 'Levantado' : 'Arrancó pero el puerto no respondió'
    };
  } catch (e) {
    log('error start ' + svc.id + ': ' + e.message);
    return { id: svc.id, name: svc.name, action: 'error', running: false, message: e.message };
  }
}

async function stopService(svc) {
  if (!svc.managed) {
    return { id: svc.id, name: svc.name, action: 'protected', running: true, message: 'MASTER no se detiene desde aquí' };
  }
  const pids = await getListeningMap();
  const pid = pids[svc.port];
  if (!pid) {
    return { id: svc.id, name: svc.name, action: 'skipped', running: false, message: 'Ya estaba abajo' };
  }
  if (pid === process.pid) {
    return { id: svc.id, name: svc.name, action: 'protected', running: true, message: 'No puedo detenerme a mí mismo' };
  }
  try {
    log('stop ' + svc.id + ' (' + svc.port + ', pid ' + pid + ')');
    await new Promise((resolve, reject) => {
      execFile('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }, err => {
        if (err) reject(err); else resolve();
      });
    });
    const down = await waitForPort(svc.port, false, 6000);
    return {
      id: svc.id, name: svc.name, action: down ? 'stopped' : 'error',
      running: !down, pid: down ? null : pid,
      message: down ? 'Detenido' : 'El proceso no soltó el puerto'
    };
  } catch (e) {
    log('error stop ' + svc.id + ': ' + e.message);
    return { id: svc.id, name: svc.name, action: 'error', running: true, message: e.message };
  }
}

function readBody(req) {
  return new Promise(resolve => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        req.destroy();
        return resolve({});
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}


let entertainmentBusy = false;
function refreshEntertainment() {
  return new Promise((resolve) => {
    if (entertainmentBusy) return resolve({ ok: false, busy: true, error: 'Ya hay una actualización en curso' });
    entertainmentBusy = true;
    const script = path.join(ROOT, 'SuitEntretenimiento', 'scripts', 'refresh.js');
    log('entretenimiento refresh start');
    execFile(process.execPath, [script, '--force'], {
      cwd: ROOT, timeout: 180000, maxBuffer: 4 * 1024 * 1024, windowsHide: true
    }, (err, stdout, stderr) => {
      entertainmentBusy = false;
      if (err) {
        log('entretenimiento refresh error: ' + err.message);
        return resolve({ ok: false, error: err.message, output: String(stdout || '').slice(-2000), stderr: String(stderr || '').slice(-2000) });
      }
      log('entretenimiento refresh ok');
      resolve({ ok: true, output: String(stdout || '').slice(-3000) });
    });
  });
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (!allowedOrigin(req)) return send(res, 403, { ok: false, error: 'Origen no permitido' }, origin);
  if (req.method === 'OPTIONS') {
    if (origin && ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url, 'http://' + HOST + ':' + PORT);

  if (req.method === 'GET' && (url.pathname === '/api/health' || url.pathname === '/')) {
    return send(res, 200, { ok: true, service: 'suitos-control', port: PORT }, origin);
  }

  if (req.method === 'GET' && url.pathname === '/api/servers') {
    try {
      return send(res, 200, { ok: true, control: PORT, services: await status() }, origin);
    } catch (e) {
      return send(res, 500, { ok: false, error: e.message }, origin);
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/servers/start') {
    const body = await readBody(req);
    const ids = Array.isArray(body.ids) ? body.ids : null;
    const list = SERVICES.filter(s => s.managed && (!ids || ids.includes(s.id)));
    const results = [];
    for (const svc of list) results.push(await startService(svc, body.onlyMissing !== false));
    return send(res, 200, { ok: true, results: results, services: await status() }, origin);
  }

  if (req.method === 'POST' && url.pathname === '/api/servers/stop') {
    const body = await readBody(req);
    const ids = Array.isArray(body.ids) ? body.ids : null;
    const list = SERVICES.filter(s => s.managed && (!ids || ids.includes(s.id)));
    const results = [];
    for (const svc of list) results.push(await stopService(svc));
    return send(res, 200, { ok: true, results: results, services: await status() }, origin);
  }


  if (req.method === 'POST' && url.pathname === '/api/entretenimiento/refresh') {
    await readBody(req);
    const result = await refreshEntertainment();
    return send(res, result.ok ? 200 : (result.busy ? 409 : 502), result, origin);
  }

  return send(res, 404, { ok: false, error: 'Ruta no encontrada' }, origin);
});

server.listen(PORT, HOST, () => {
  log('control listening on ' + HOST + ':' + PORT);
  console.log('SuitOS Control listening on http://' + HOST + ':' + PORT);
});

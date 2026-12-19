'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');
const http = require('http');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const DEST = process.env.DATOS_BACKUP_DEST || 'C:/Respaldos/DatosLocales';
const CHROME_PROFILE = process.env.CHROME_PROFILE_DIR || 'C:/Users/rojo-/AppData/Local/Google/Chrome/User Data/Default';
const CHROME_EXE = process.env.CHROME_EXE || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const STATUS_JSON = path.join(DEST, 'estado.json');
const STATUS_PAGE_LOCAL = path.join(DEST, 'estado.html');
const STATUS_PAGE_WEB = path.join(ROOT, 'respaldos', 'index.html');
const LOG_FILE = path.join(DEST, 'backup-datos.log');
const SNAPSHOTS_DIR = path.join(DEST, 'snapshots');
const MIRROR_DIR = 'G:/My Drive/Respaldos/DatosLocales';
const SCHEDULE = ['08:30', '14:30', '20:30'];
const SENSITIVE_KEY = /(key|token|secret|service_role|password|passwd|auth|session|cookie|credential|bearer)/i;
const CANONICAL_ORIGINS = ['http://127.0.0.1:8137', 'http://localhost:3001', 'http://127.0.0.1:3001', 'http://localhost:8137', 'file://'];
const KEY_LABELS = {
  suitmisctas_v1: 'SuitMisCtas · movimientos de cuentas',
  suitcompromisos_v1: 'SuitCompromisos · compromisos y pendientes',
  suitcompromisos_deleted_v1: 'SuitCompromisos · eliminados pendientes',
  'suitEn.s:v1': 'Entretenimiento · actividades semanales',
  suit_us_days_v1: 'Entretenimiento · días en EE.UU.',
  'suitEnglishLab.v1': 'Entretenimiento · práctica de inglés',
  'suitEnglishMemory.v1': 'Entretenimiento · memoria en inglés',
  'suitCarisma.v1': 'SuitCarisma · progreso',
  'suitNumMem.v1': 'Entretenimiento · memoria numérica',
  'suitNumPlan.basic': 'Entretenimiento · plan numérico',
  suitboard_td_key: 'SuitBoard · llave Twelve Data',
  suitboard_watchlist_v2: 'SuitBoard · watchlist',
  suitboard_names_v2: 'SuitBoard · nombres',
  suitboard_swaps_v1: 'SuitBoard · swaps',
  pv_viajes_v1: 'Próximo Viaje · viajes',
  pv_fx_usdmxn: 'Próximo Viaje · tipo de cambio',
  acp_perfil: 'Crédito/Patrocinio · perfil'
};

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function nowLocal() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function stampLocal() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function sanitizeName(s) { return String(s).replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 120) || 'key'; }
function slugOrigin(origin) {
  if (origin === 'file://') return 'file';
  try { const u = new URL(origin); return sanitizeName((u.hostname || 'local') + '_' + (u.port || '80')); }
  catch (e) { return sanitizeName(origin); }
}
function writeJson(file, obj) { ensureDir(path.dirname(file)); fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n', 'utf8'); }
function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; } }
function appendLog(line) { ensureDir(DEST); fs.appendFileSync(LOG_FILE, line + '\n', 'utf8'); }
function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function copyDir(src, dst, skip) {
  ensureDir(dst);
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip && skip(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    try {
      if (e.isDirectory()) copyDir(s, d, skip);
      else fs.copyFileSync(s, d);
    } catch (err) {
      if (err.code === 'EBUSY' || err.code === 'EPERM') {
        try { fs.copyFileSync(s, d); } catch (e2) {}
      }
    }
  }
}
function isListening(port, host) {
  return new Promise(resolve => {
    const s = net.connect({ port, host: host || '127.0.0.1' });
    let done = false;
    const fin = v => { if (done) return; done = true; try { s.destroy(); } catch (e) {} resolve(v); };
    s.on('connect', () => fin(true));
    s.on('error', () => fin(false));
    s.setTimeout(600, () => fin(false));
  });
}
function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => { const p = srv.address().port; srv.close(() => resolve(p)); });
  });
}
function startTempServer(port) {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('<!doctype html><meta charset="utf-8"><title>Datos locales</title><p>Local data snapshot probe</p>');
    });
    srv.on('error', () => resolve(null));
    srv.listen(port, '127.0.0.1', () => resolve(srv));
  });
}
function closeServer(srv) { if (!srv) return; try { srv.close(); } catch (e) {} }

function extractLocalOrigins(leveldbDir) {
  const set = new Set(CANONICAL_ORIGINS);
  const re = /(?:https?|file):\/\/[A-Za-z0-9_.\-]+(?::\d+)?/g;
  if (fs.existsSync(leveldbDir)) {
    for (const f of fs.readdirSync(leveldbDir)) {
      if (!/\.(ldb|log)$/i.test(f)) continue;
      let s = '';
      try { s = fs.readFileSync(path.join(leveldbDir, f)).toString('latin1'); } catch (e) { continue; }
      let m;
      while ((m = re.exec(s))) {
        const o = m[0];
        if (/^file:\/\//.test(o)) set.add('file://');
        else if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) set.add(o);
      }
    }
  }
  return [...set].sort((a, b) => (a === 'file://' ? 1 : b === 'file://' ? -1 : a.localeCompare(b)));
}

function loadCdp(ver) {
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  let nextId = 1000;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      if (m.error) p.reject(new Error(JSON.stringify(m.error))); else p.resolve(m.result);
    }
  };
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = e => rej(new Error('ws error')); });
  const send = (method, params, sessionId) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    const msg = { id, method, params: params || {} };
    if (sessionId) msg.sessionId = sessionId;
    ws.send(JSON.stringify(msg));
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error('timeout ' + method)); } }, 12000);
  });
  return { ws, ready, send };
}

async function readLocalStorage() {
  const srcStorage = path.join(CHROME_PROFILE, 'Local Storage');
  const tmpProfile = path.join(os.tmpdir(), 'suit-backup-datos-' + process.pid + '-' + Date.now());
  ensureDir(path.join(tmpProfile, 'Default', 'Local Storage'));
  copyDir(srcStorage, path.join(tmpProfile, 'Default', 'Local Storage'), n => n === 'LOCK' || n === 'LOG' || n === 'LOG.old');
  const leveldbDir = path.join(tmpProfile, 'Default', 'Local Storage', 'leveldb');
  const origins = extractLocalOrigins(leveldbDir);
  const debugPort = await findFreePort();
  const chrome = spawn(CHROME_EXE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-sync', '--disable-background-networking',
    `--user-data-dir=${tmpProfile}`, `--remote-debugging-port=${debugPort}`, 'about:blank'
  ], { stdio: 'ignore', windowsHide: true });
  let ver = null;
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${debugPort}/json/version`);
      if (r.ok) { ver = await r.json(); break; }
    } catch (e) {}
    await sleep(250);
  }
  if (!ver) { try { chrome.kill(); } catch (e) {} throw new Error('Chrome headless no inició'); }
  const cdp = loadCdp(ver);
  await cdp.ready;
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const result = [];
  for (const origin of origins) {
    let srv = null;
    let url;
    if (origin === 'file://') {
      url = pathToFileURL(path.join(ROOT, 'MASTER.html')).href;
    } else {
      let port = 80;
      try { port = Number(new URL(origin).port || 80); } catch (e) {}
      if (!(await isListening(port))) {
        if (port >= 1024) srv = await startTempServer(port);
      }
      url = origin + '/';
    }
    try {
      await cdp.send('Page.navigate', { url }, sessionId);
      await sleep(500);
      let value = null;
      for (let i = 0; i < 20; i++) {
        try {
          const r = await cdp.send('Runtime.evaluate', {
            expression: `(() => { const o = {}; for (const k of Object.keys(localStorage)) o[k] = localStorage.getItem(k); return { origin: location.origin, entries: o }; })()`,
            returnByValue: true
          }, sessionId);
          value = r.result && r.result.value;
          if (value && value.origin === origin) break;
        } catch (e) {}
        await sleep(250);
      }
      if (value && value.origin === origin) result.push({ origin, entries: value.entries || {}, error: null });
      else result.push({ origin, entries: {}, error: 'no se pudo leer el origen' });
    } catch (e) {
      result.push({ origin, entries: {}, error: e.message });
    } finally {
      closeServer(srv);
    }
  }
  try { await cdp.send('Target.closeTarget', { targetId }); } catch (e) {}
  try { cdp.ws.close(); } catch (e) {}
  try { chrome.kill(); } catch (e) {}
  await sleep(300);
  try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch (e) {}
  return result;
}

function readProjectBackups() {
  const f = 'C:/Respaldos/respaldo.log';
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).slice(-12).reverse().map(line => {
    const p = line.split('|').map(x => x.trim());
    return { timestamp: p[0] || '', status: p[1] || '', file: p[2] || '', detail: p[3] || '' };
  });
}

function latestFile(dir, re) {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir).filter(f => re.test(f)).map(f => ({ f, p: path.join(dir, f), t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  return files[0] || null;
}

function summarizeKey(key, raw) {
  const bytes = Buffer.byteLength(String(raw || ''), 'utf8');
  let j = null;
  try { j = JSON.parse(raw); } catch (e) {}
  if (key === 'suitmisctas_v1' && j) {
    const entries = j.entries || [];
    const dates = entries.map(e => e.date).filter(Boolean).sort();
    return { summary: `${entries.length} movimientos · ${dates[0] || '?'} a ${dates[dates.length - 1] || '?'} · saldo $${Number(j.saldo || 0).toLocaleString('es-MX')}`, bytes, records: entries.length };
  }
  if (key === 'suitEn.s:v1' && j) {
    const entries = j.entries && typeof j.entries === 'object' ? Object.keys(j.entries) : [];
    const weeks = j.weeks && typeof j.weeks === 'object' ? Object.keys(j.weeks) : [];
    const dates = entries.concat(weeks).map(x => String(x).split('|')[0]).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
    return { summary: `${entries.length} casillas · ${weeks.length} semanas · ${dates[dates.length - 1] || 'sin fecha'}`, bytes, records: entries.length };
  }
  if (key === 'suit_us_days_v1' && j) {
    const trips = Array.isArray(j.trips) ? j.trips : [];
    return { summary: `inicio ${j.startDate || 'sin definir'} · meta ${j.goalYears || '?'} años · ${trips.length} viajes`, bytes, records: trips.length };
  }
  if (key === 'suitcompromisos_v1' && j) {
    const n = Array.isArray(j) ? j.length : (j && Array.isArray(j.items) ? j.items.length : (j && typeof j === 'object' ? Object.keys(j).length : 0));
    return { summary: `${n} compromisos/entradas`, bytes, records: n };
  }
  if (key === 'suitcompromisos_deleted_v1' && j) {
    const n = Array.isArray(j) ? j.length : 0;
    return { summary: `${n} eliminados pendientes`, bytes, records: n };
  }
  if (key === 'suitEnglishLab.v1' && j) {
    return { summary: `día ${j.day || '?'} · ${j.stats ? (j.stats.ok || 0) + '/' + (j.stats.total || 0) : 'sin stats'}`, bytes, records: 1 };
  }
  if (key === 'suitCarisma.v1' && j) {
    return { summary: `${Object.keys(j.completed || {}).length} días completados · ${Object.keys(j.notes || {}).length} notas`, bytes, records: Object.keys(j.completed || {}).length };
  }
  if (j && Array.isArray(j)) return { summary: `array · ${j.length} elementos`, bytes, records: j.length };
  if (j && typeof j === 'object') return { summary: `objeto JSON · ${Object.keys(j).length} claves`, bytes, records: Object.keys(j).length };
  if (raw != null) return { summary: `texto · ${bytes} bytes`, bytes, records: 1 };
  return { summary: 'vacío', bytes, records: 0 };
}

function pruneSnapshots(dir, keepDays) {
  if (!fs.existsSync(dir)) return;
  const cutoff = Date.now() - keepDays * 24 * 3600 * 1000;
  const dirs = fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory() && /^\d{8}-\d{6}$/.test(e.name));
  const byMonth = new Map();
  for (const e of dirs) {
    const t = fs.statSync(path.join(dir, e.name)).mtimeMs;
    const month = e.name.slice(0, 6);
    if (!byMonth.has(month)) byMonth.set(month, []);
    byMonth.get(month).push({ name: e.name, t, p: path.join(dir, e.name) });
  }
  for (const list of byMonth.values()) list.sort((a, b) => b.t - a.t);
  for (const [month, list] of byMonth) {
    list.forEach((x, idx) => {
      if (x.t < cutoff && idx > 0) { try { fs.rmSync(x.p, { recursive: true, force: true }); } catch (e) {} }
    });
  }
}

function mirrorToDrive(snapshotDir, snapshotName, entriesList, status) {
  if (!fs.existsSync('G:/My Drive')) return false;
  const mirrorSnap = path.join(MIRROR_DIR, 'snapshots', snapshotName);
  ensureDir(mirrorSnap);
  writeJson(path.join(mirrorSnap, 'resumen.json'), {
    timestamp: status.timestamp,
    snapshot: snapshotName,
    origins: entriesList.map(o => ({ origin: o.origin, keys: o.keys.map(k => ({ key: k.key, label: k.label, summary: k.summary, bytes: k.bytes })) }))
  });
  for (const o of entriesList) {
    for (const k of o.keys) {
      if (SENSITIVE_KEY.test(k.key)) continue;
      const dst = path.join(mirrorSnap, 'localStorage', o.slug, sanitizeName(k.key) + '.json');
      ensureDir(path.dirname(dst));
      fs.writeFileSync(dst, k.raw == null ? '' : String(k.raw), 'utf8');
    }
  }
  for (const sub of ['suitcompromisos', 'suitmisctas']) {
    const src = path.join(snapshotDir, 'files', sub);
    if (fs.existsSync(src)) copyDir(src, path.join(mirrorSnap, 'files', sub));
  }
  ensureDir(MIRROR_DIR);
  for (const f of ['estado.html', 'estado.json', 'backup-datos.log']) {
    try { if (fs.existsSync(path.join(DEST, f))) fs.copyFileSync(path.join(DEST, f), path.join(MIRROR_DIR, f)); } catch (e) {}
  }
  pruneSnapshots(path.join(MIRROR_DIR, 'snapshots'), 30);
  return true;
}

function renderStatusHtml(state) {
  const ok = !!state.ok;
  const lastOk = state.lastOk || null;
  const statusLabel = ok ? 'OK' : 'FALLA';
  const statusColor = ok ? '#22c55e' : '#ef4444';
  const rows = [];
  for (const o of state.origins || []) {
    for (const k of o.keys || []) {
      rows.push(`<tr>
        <td>${escHtml(k.label || k.key)}</td>
        <td><code>${escHtml(k.key)}</code></td>
        <td><code>${escHtml(o.origin)}</code></td>
        <td>${escHtml(k.summary || '')}</td>
        <td class="num">${escHtml(k.bytes)} B</td>
      </tr>`);
    }
    if (o.error) rows.push(`<tr><td colspan="5" class="err">${escHtml(o.origin)}: ${escHtml(o.error)}</td></tr>`);
  }
  const history = (state.history || []).slice().reverse().slice(0, 20).map(h => `<tr>
    <td>${escHtml(h.timestamp)}</td>
    <td class="${h.ok ? 'ok' : 'bad'}">${h.ok ? 'OK' : 'FALLA'}</td>
    <td>${escHtml(h.snapshot || '')}</td>
    <td class="num">${escHtml(h.keys == null ? '' : h.keys)}</td>
    <td>${escHtml(h.message || '')}</td>
  </tr>`).join('');
  const projectRows = (state.projectBackups || []).map(h => `<tr>
    <td>${escHtml(h.timestamp)}</td>
    <td class="${/OK/i.test(h.status) ? 'ok' : 'bad'}">${escHtml(h.status)}</td>
    <td>${escHtml(h.file)}</td>
    <td class="num">${escHtml(h.detail)}</td>
  </tr>`).join('');
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Respaldos de datos locales · SuitOS</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;background:#0a0e17;color:#e2e8f0;padding:18px;max-width:1240px;margin:0 auto}
h1{font-size:1.25rem;letter-spacing:-.2px}
h2{font-size:.95rem;margin:16px 0 8px;color:#a5b4fc}
.sub{color:#94a3b8;font-size:.75rem;margin-top:4px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0}
.card{background:#111827;border:1px solid #243044;border-radius:12px;padding:12px}
.card b{display:block;font-size:1.05rem;margin-top:3px}
.card span{font-size:.62rem;color:#94a3b8;text-transform:uppercase;letter-spacing:.06em}
.status{display:flex;align-items:center;gap:10px;margin:12px 0;padding:12px 14px;border-radius:12px;border:1px solid ${statusColor};background:rgba(255,255,255,.03)}
.dot{width:12px;height:12px;border-radius:50%;background:${statusColor};box-shadow:0 0 0 4px ${statusColor}33}
.status b{font-size:1rem;color:${statusColor}}
.status small{display:block;color:#94a3b8;margin-top:2px}
.mono{font-family:ui-monospace,Consolas,monospace;font-size:.7rem;word-break:break-all}
.tblwrap{overflow-x:auto;border:1px solid #243044;border-radius:10px;background:#111827}
table{width:100%;border-collapse:collapse;font-size:.74rem}
th{text-align:left;padding:8px 10px;color:#94a3b8;font-size:.6rem;text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid #243044;background:#0f172a}
td{padding:8px 10px;border-bottom:1px solid #1e293b;vertical-align:top}
tr:last-child td{border-bottom:0}
.num{text-align:right;white-space:nowrap}
code{font-family:ui-monospace,Consolas,monospace;font-size:.68rem;color:#93c5fd}
.ok{color:#4ade80;font-weight:700}.bad{color:#fca5a5;font-weight:700}.err{color:#fca5a5}
.note{color:#94a3b8;font-size:.7rem;line-height:1.45;margin-top:8px}
@media(max-width:800px){.grid{grid-template-columns:1fr 1fr}}
</style>
</head>
<body>
<h1>Respaldos de datos locales</h1>
<div class="sub">SuitOS · snapshot automático de datos capturados en localStorage + respaldos de SuitCompromisos · ${escHtml(state.timestamp || '')}</div>
<div class="status"><span class="dot"></span><div><b>${statusLabel}</b><small>${ok ? 'Último respaldo completado correctamente' : 'El último respaldo falló'}${state.durationMs != null ? ' · ' + state.durationMs + ' ms' : ''}${lastOk ? ' · último OK: ' + escHtml(lastOk) : ''}</small></div></div>
<div class="grid">
  <div class="card"><span>Próximo respaldo</span><b id="nextRun">—</b></div>
  <div class="card"><span>Orígenes revisados</span><b>${(state.origins || []).length}</b></div>
  <div class="card"><span>Llaves respaldadas</span><b>${(state.origins || []).reduce((a, o) => a + (o.keys || []).length, 0)}</b></div>
  <div class="card"><span>Carpeta del snapshot</span><b class="mono">${escHtml(state.snapshot || '—')}</b></div>
</div>
<h2>Datos respaldados</h2>
<div class="tblwrap"><table><thead><tr><th>Aplicación</th><th>Llave</th><th>Origen</th><th>Contenido</th><th class="num">Peso</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="5">Sin llaves</td></tr>'}</tbody></table></div>
<h2>Historial de corridas · datos locales</h2>
<div class="tblwrap"><table><thead><tr><th>Fecha</th><th>Resultado</th><th>Snapshot</th><th class="num">Llaves</th><th>Detalle</th></tr></thead><tbody>${history || '<tr><td colspan="5">Sin historial</td></tr>'}</tbody></table></div>
<h2>Respaldos del proyecto (ZIP en C:\\Respaldos)</h2>
<div class="tblwrap"><table><thead><tr><th>Fecha</th><th>Resultado</th><th>Archivo</th><th>Detalle</th></tr></thead><tbody>${projectRows || '<tr><td colspan="4">Sin historial de respaldo.bat</td></tr>'}</tbody></table></div>
<p class="note">Programado: ${escHtml(SCHEDULE.join(' · '))} (hora local). Los respaldos de archivos del proyecto siguen en <span class="mono">C:\\Respaldos\\SuitOrg_*.zip</span>; esta página cubre datos capturados en el navegador. Copia espejo: <span class="mono">G:\\My Drive\\Respaldos\\DatosLocales</span> (sin llaves sensibles).</p>
<script>
function nextRun(){
  const times=${JSON.stringify(SCHEDULE)};
  const now=new Date();
  let best=null;
  for(const t of times){
    const [h,m]=t.split(':').map(Number);
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),h,m,0);
    if(d<=now) d.setDate(d.getDate()+1);
    if(!best||d<best) best=d;
  }
  const el=document.getElementById('nextRun');
  if(el&&best) el.textContent=best.toLocaleString('es-MX',{weekday:'short',hour:'2-digit',minute:'2-digit'});
}
nextRun();
</script>
</body>
</html>`;
  ensureDir(path.dirname(STATUS_PAGE_WEB));
  ensureDir(path.dirname(STATUS_PAGE_LOCAL));
  fs.writeFileSync(STATUS_PAGE_WEB, html, 'utf8');
  fs.writeFileSync(STATUS_PAGE_LOCAL, html, 'utf8');
}

async function main() {
  const started = Date.now();
  const stamp = stampLocal();
  ensureDir(DEST);
  ensureDir(SNAPSHOTS_DIR);
  const snapName = stamp;
  const snapDir = path.join(SNAPSHOTS_DIR, snapName);
  let state = readJson(STATUS_JSON, { history: [] });
  if (!Array.isArray(state.history)) state.history = [];
  let ok = false;
  let message = '';
  let originsOut = [];
  let keyCount = 0;
  try {
    const rawOrigins = (await readLocalStorage()).filter(o => Object.keys(o.entries || {}).length > 0 || CANONICAL_ORIGINS.includes(o.origin));
    for (const o of rawOrigins) {
      const slug = slugOrigin(o.origin);
      const keys = [];
      for (const [key, raw] of Object.entries(o.entries || {})) {
        const meta = summarizeKey(key, raw);
        const file = path.join(snapDir, 'localStorage', slug, sanitizeName(key) + '.json');
        ensureDir(path.dirname(file));
        fs.writeFileSync(file, raw == null ? '' : String(raw), 'utf8');
        keys.push({ key, label: KEY_LABELS[key] || 'Otro dato capturado', raw, summary: meta.summary, bytes: meta.bytes, records: meta.records, file: path.relative(snapDir, file).replace(/\\/g, '/') });
        keyCount++;
      }
      keys.sort((a, b) => (KEY_LABELS[a.key] ? 0 : 1) - (KEY_LABELS[b.key] ? 0 : 1) || a.key.localeCompare(b.key));
      originsOut.push({ origin: o.origin, slug, error: o.error, keys });
    }
    const compDir = path.join(ROOT, 'SuitCompromisos', 'backups');
    const latestComp = latestFile(compDir, /^backup-.*\.json$/);
    if (latestComp) {
      const destFile = path.join(snapDir, 'files', 'suitcompromisos', latestComp.f);
      ensureDir(path.dirname(destFile));
      fs.copyFileSync(latestComp.p, destFile);
    }
    const misctasDir = path.join(ROOT, 'SuitMisCtas', 'respaldos');
    const latestMis = latestFile(misctasDir, /^suitmisctas-.*\.json$/);
    if (latestMis) {
      const destFile = path.join(snapDir, 'files', 'suitmisctas', latestMis.f);
      ensureDir(path.dirname(destFile));
      fs.copyFileSync(latestMis.p, destFile);
    }
    const baseSrc = 'C:/Users/rojo-/Downloads/suitmisctas-recuperado-2026-12-17.json';
    if (fs.existsSync(baseSrc)) {
      const destFile = path.join(DEST, 'linea-base', 'suitmisctas-recuperado-2026-12-17.json');
      ensureDir(path.dirname(destFile));
      if (!fs.existsSync(destFile)) fs.copyFileSync(baseSrc, destFile);
    }
    writeJson(path.join(snapDir, 'resumen.json'), {
      timestamp: nowLocal(), snapshot: snapName, origins: originsOut.map(o => ({ origin: o.origin, error: o.error, keys: o.keys.map(k => ({ key: k.key, label: k.label, summary: k.summary, bytes: k.bytes, records: k.records, file: k.file })) }))
    });
    ok = true;
  } catch (e) {
    message = e.message || String(e);
    originsOut = state.origins || [];
  }
  const statusOrigins = originsOut.map(o => ({
    origin: o.origin,
    slug: o.slug,
    error: o.error,
    keys: (o.keys || []).map(k => ({ key: k.key, label: k.label, summary: k.summary, bytes: k.bytes, records: k.records, file: k.file }))
  }));
  const status = {
    ok,
    timestamp: nowLocal(),
    lastOk: ok ? nowLocal() : (state.lastOk || null),
    durationMs: Date.now() - started,
    snapshot: ok ? snapDir : (state.snapshot || null),
    schedule: SCHEDULE,
    origins: statusOrigins,
    projectBackups: readProjectBackups(),
    history: state.history.concat([{ timestamp: nowLocal(), ok, snapshot: ok ? snapName : '', keys: keyCount, message: ok ? 'respaldo completo' : message }]).slice(-30)
  };
  writeJson(STATUS_JSON, status);
  renderStatusHtml(status);
  appendLog(`${status.timestamp} | ${ok ? 'OK' : 'FAIL'} | ${ok ? snapName : '-'} | keys=${keyCount} | ${ok ? 'ok' : message}`);
  pruneSnapshots(SNAPSHOTS_DIR, 30);
  if (ok) mirrorToDrive(snapDir, snapName, originsOut, status);
  if (!ok) { console.error('ERROR:', message); process.exit(1); }
  console.log(`OK ${snapName} keys=${keyCount}`);
}
main().catch(e => {
  try { appendLog(`${nowLocal()} | FAIL | - | ${e.message || e}`); } catch (err) {}
  console.error(e);
  process.exit(1);
});

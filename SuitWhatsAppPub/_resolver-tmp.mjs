// _resolver-tmp.mjs — Resuelve un enlace de invitación de WhatsApp a su JID (ID de grupo).
// Uso:  node _resolver-tmp.mjs <carpeta-auth> "<enlace-o-codigo>" [--unir]
// Nota: se copia temporalmente dentro de la carpeta de la app para usar sus dependencias.
// Seguridad: UN solo socket por sesión — usar SOLO con la app correspondiente detenida.
import fs from 'node:fs';
import path from 'node:path';
import makeWASocket, { useMultiFileAuthState, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import pino from 'pino';

const authDir = process.argv[2];
const entrada = (process.argv[3] || '').trim();
const unir = process.argv.includes('--unir');
const m = entrada.match(/chat\.whatsapp\.com\/([A-Za-z0-9_-]+)/);
const codigo = m ? m[1] : entrada;

if (!authDir || !codigo) {
  console.error('Uso: node _resolver-tmp.mjs <carpeta-auth> <enlace-o-codigo> [--unir]');
  process.exit(1);
}
const authResuelta = path.resolve(authDir);
if (!fs.existsSync(authResuelta)) {
  console.error('La carpeta auth no existe: ' + authResuelta);
  process.exit(1);
}
if (!fs.existsSync(path.join(authResuelta, 'creds.json'))) {
  console.error('No encuentro creds.json dentro de: ' + authResuelta + ' (¿es la carpeta auth correcta?)');
  process.exit(1);
}

const { state, saveCreds } = await useMultiFileAuthState(authResuelta);
let version;
try { ({ version } = await fetchLatestBaileysVersion()); } catch {}

const sock = makeWASocket({
  auth: state,
  logger: pino({ level: 'silent' }),
  markOnlineOnConnect: false,
  syncFullHistory: false,
  ...(version ? { version } : {})
});
sock.ev.on('creds.update', saveCreds);

async function salir(codigoSalida) {
  try { sock.end?.(undefined); } catch { /* nada */ }
  try { sock.ws?.close?.(); } catch { /* nada */ }
  await new Promise((r) => setTimeout(r, 800));
  process.exit(codigoSalida);
}

const conectado = new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('Tiempo de espera agotado conectando (60s)')), 60000);
  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') { clearTimeout(t); resolve(); return; }
    if (u.qr) { clearTimeout(t); reject(new Error('SESION_INVALIDA: se pidió QR (la sesión necesita re-vincularse)')); return; }
    if (u.connection === 'close') {
      const code = u.lastDisconnect?.error?.output?.statusCode;
      clearTimeout(t);
      reject(new Error('Conexión cerrada antes de abrir (code=' + code + ')'));
    }
  });
});

try {
  await conectado;
  console.log('CONECTADO');
  const info = await sock.groupGetInviteInfo(codigo);
  if (!info?.id) throw new Error('No pude leer el ID del grupo desde el enlace.');
  let soyMiembro = false;
  try { await sock.groupMetadata(info.id); soyMiembro = true; } catch { soyMiembro = false; }
  console.log('RESULTADO ' + JSON.stringify({ id: info.id, nombre: info.subject, participantes: info.size, soyMiembro }));

  if (unir) {
    try {
      const jid = await sock.groupAcceptInvite(codigo);
      if (!jid) throw new Error('La respuesta del servidor fue vacía (quizá expiró; reintenta).');
      let verificado = false;
      for (let i = 0; i < 3 && !verificado; i++) {
        try { await sock.groupMetadata(jid); verificado = true; } catch { await new Promise((r) => setTimeout(r, 1500)); }
      }
      if (!verificado) throw new Error('Se aceptó la invitación pero no pude verificar la membresía; reintenta.');
      console.log('UNIDO_OK ' + jid);
    } catch (e) {
      console.log('UNIR_ERROR ' + (e?.message || e));
    }
  }
  await salir(0);
} catch (e) {
  console.log('ERROR ' + (e?.message || e));
  await salir(1);
}

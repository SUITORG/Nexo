// conexion.js — Conexión con WhatsApp (Baileys) usando tu WhatsApp PERSONAL:
// QR para vincular, sesión guardada, reconexión automática y errores siempre visibles.
import fs from 'node:fs';
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcodeTerminal from 'qrcode-terminal';
import QRCode from 'qrcode';
import { DIR_AUTH } from './config.js';
import { info, aviso, error, exito } from './logs.js';
import { estado, bus, agregarEvento } from './estado.js';

let sockActual = null;
let creando = false;
let reintentos = 0;
let timerReconexion = null;
let puertoPanel = null;

export function obtenerSocket() {
  return sockActual;
}

export function fijarPuertoPanel(p) {
  puertoPanel = p;
}

function programarReconexion(ms) {
  if (timerReconexion) clearTimeout(timerReconexion);
  timerReconexion = setTimeout(() => {
    timerReconexion = null;
    iniciar();
  }, ms);
}

async function crearSocket() {
  const { state, saveCreds } = await useMultiFileAuthState(DIR_AUTH);

  let version;
  try {
    const v = await fetchLatestBaileysVersion();
    version = v.version;
  } catch {
    aviso('No se pudo consultar la última versión de WhatsApp Web; se usará la incluida en la librería.');
  }

  const opciones = {
    auth: state,
    logger: pino({ level: 'silent' }),
    markOnlineOnConnect: false
  };
  if (version) opciones.version = version;

  const sock = makeWASocket(opciones);

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (u) => {
    const { connection, lastDisconnect, qr } = u;

    if (qr) {
      estado.qrDataUrl = await QRCode.toDataURL(qr).catch(() => null);
      console.log('\n──────────────────────────────────────────────');
      qrcodeTerminal.generate(qr, { small: true });
      console.log('📱 Escanea este QR con tu WhatsApp PERSONAL:');
      console.log('   Ajustes → Dispositivos vinculados → Vincular un dispositivo');
      if (puertoPanel) console.log(`   (También puedes verlo en el panel: http://localhost:${puertoPanel})`);
      console.log('──────────────────────────────────────────────\n');
      agregarEvento('Se generó un código QR: escanéalo para conectar tu WhatsApp.', 'aviso');
      bus.emit('qr');
    }

    if (connection === 'open') {
      reintentos = 0;
      estado.conectado = true;
      estado.qrDataUrl = null;
      estado.usuario = sock.user?.id || null;
      estado.ultimoErrorConexion = null;
      exito(`Conectado a WhatsApp: ${estado.usuario || '(usuario)'}`);
      agregarEvento('WhatsApp conectado correctamente.', 'ok');
      bus.emit('abierto');
    }

    if (connection === 'close') {
      estado.conectado = false;
      const codigo = lastDisconnect?.error?.output?.statusCode;
      const motivo = lastDisconnect?.error?.message || `código ${codigo}`;
      bus.emit('cerrado');

      if (codigo === DisconnectReason.loggedOut) {
        estado.ultimoErrorConexion = 'La sesión se cerró (logout). Es necesario escanear el QR de nuevo.';
        error('Tu sesión de WhatsApp se cerró (logout desde el teléfono o desde WhatsApp Web). Se pedirá un QR nuevo.');
        agregarEvento('Sesión cerrada: se pedirá escanear el QR de nuevo.', 'error');
        try { fs.rmSync(DIR_AUTH, { recursive: true, force: true }); } catch { /* sin permisos para borrar */ }
        programarReconexion(2000);
      } else {
        reintentos++;
        const espera = Math.min(5000 * reintentos, 30000);
        estado.ultimoErrorConexion = `Conexión perdida (${motivo}). Reintentando en ${Math.round(espera / 1000)} s.`;
        aviso(`Conexión con WhatsApp perdida: ${motivo}`);
        aviso(`Reintentando en ${Math.round(espera / 1000)} s (intento ${reintentos})...`);
        agregarEvento(`Conexión perdida. Reintentando en ${Math.round(espera / 1000)} s.`, 'aviso');
        programarReconexion(espera);
      }
    }
  });

  return sock;
}

export async function iniciar() {
  if (creando) return sockActual;
  creando = true;
  try {
    sockActual = await crearSocket();
    return sockActual;
  } catch (e) {
    error('No se pudo iniciar la conexión con WhatsApp.', e);
    estado.ultimoErrorConexion = `No se pudo iniciar la conexión: ${e.message}`;
    reintentos++;
    const espera = Math.min(5000 * reintentos, 30000);
    aviso(`Reintentando en ${Math.round(espera / 1000)} s...`);
    programarReconexion(espera);
  } finally {
    creando = false;
  }
}

export function esperarConexion(ms = 10 * 60 * 1000) {
  if (estado.conectado) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const alAbrir = () => {
      clearTimeout(temporizador);
      resolve();
    };
    const temporizador = setTimeout(() => {
      bus.removeListener('abierto', alAbrir);
      reject(new Error('Tiempo de espera agotado esperando la conexión con WhatsApp. Escanea el QR (revisa la terminal o el panel) y vuelve a intentar.'));
    }, ms);
    bus.once('abierto', alAbrir);
  });
}

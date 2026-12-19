// contactos.js — Contactos de WhatsApp (nombre ↔ número) para manejar la lista de difusión por nombres.
// Los contactos llegan a dispositivos vinculados vía app-state (colección critical_unblock_low) + eventos.
import fs from 'node:fs';
import path from 'node:path';
import { DIR_DATA, RAIZ } from './config.js';
import { info, aviso } from './logs.js';
import { estado, bus } from './estado.js';

const RUTA = process.env.SUIT_CONTACTOS || path.join(DIR_DATA, 'contactos.json');
const DIR_PUB_AUTH = process.env.SUIT_PUB_AUTH || path.resolve(RAIZ, '..', 'SuitWhatsAppPub', 'auth');

function numeroDeLid(lid) {
  const num = String(lid).split('@')[0];
  if (!/^\d+$/.test(num)) return null;
  try {
    const ruta = path.join(DIR_PUB_AUTH, `lid-mapping-${num}_reverse.json`);
    if (!fs.existsSync(ruta)) return null;
    const valor = JSON.parse(fs.readFileSync(ruta, 'utf8'));
    const digitos = String(valor).replace(/\D/g, '');
    return digitos || null;
  } catch {
    return null;
  }
}

export function enriquecerPendientes() {
  cargarMapa();
  let llenados = 0;
  for (const [clave, c] of Object.entries(mapa.porId)) {
    if (c && !c.numero && String(clave).endsWith('@lid')) {
      const numero = numeroDeLid(clave);
      if (numero) {
        c.numero = numero;
        llenados++;
      }
    }
  }
  if (llenados) programarGuardado();
  return llenados;
}

let mapa = { actualizado: null, porId: {} };
let cargado = false;
let ultimoSock = null;
let sucio = false;
let temporizadorGuardado = null;

export function normalizarNombre(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

function cargarMapa() {
  if (cargado) return;
  cargado = true;
  try {
    if (fs.existsSync(RUTA)) {
      const datos = JSON.parse(fs.readFileSync(RUTA, 'utf8'));
      if (datos && typeof datos === 'object' && datos.porId) mapa = datos;
    }
  } catch (e) {
    aviso('No pude leer data/contactos.json (' + e.message + '); empiezo de cero.');
    mapa = { actualizado: null, porId: {} };
  }
}

function programarGuardado() {
  sucio = true;
  if (temporizadorGuardado) return;
  temporizadorGuardado = setTimeout(() => {
    temporizadorGuardado = null;
    if (!sucio) return;
    sucio = false;
    try {
      mapa.actualizado = new Date().toISOString();
      fs.mkdirSync(DIR_DATA, { recursive: true });
      fs.writeFileSync(RUTA, JSON.stringify(mapa), 'utf8');
    } catch (e) {
      aviso('No pude guardar los contactos: ' + e.message);
    }
  }, 4000);
}

function numeroDeId(id) {
  const s = String(id || '');
  if (s.endsWith('@s.whatsapp.net')) return s.split('@')[0].split(':')[0];
  return null;
}

function fusionar(item) {
  if (!item || !item.id) return;
  const clave = String(item.id);
  const previo = mapa.porId[clave] || {};
  const numero = numeroDeId(item.jid || clave) || previo.numero || (String(clave).endsWith('@lid') ? numeroDeLid(clave) : null) || null;
  const nombre = (item.name && String(item.name).trim()) || previo.nombre || null;
  const notify = (item.notify && String(item.notify).trim()) || previo.notify || null;
  mapa.porId[clave] = { nombre, notify, numero };
  programarGuardado();
}

function enganchar(sock) {
  try {
    sock.ev.on('contacts.upsert', (lista) => { for (const c of (lista || [])) fusionar(c); });
    sock.ev.on('contacts.update', (lista) => { for (const c of (lista || [])) fusionar({ id: c.id, notify: c.notify, name: c.name }); });
    sock.ev.on('messaging-history.set', (datos) => { for (const c of (datos && datos.contacts) || []) fusionar(c); });
  } catch (e) {
    aviso('No pude conectar los eventos de contactos: ' + e.message);
  }
}

export function contar() {
  cargarMapa();
  return Object.values(mapa.porId).filter((c) => c.numero).length;
}

export function resumen() {
  cargarMapa();
  return { total: contar(), actualizado: mapa.actualizado };
}

export function listarContactos() {
  cargarMapa();
  const lista = Object.values(mapa.porId)
    .map((c) => ({ nombre: c.nombre || c.notify || null, numero: c.numero || null }))
    .filter((c) => c.nombre || c.numero);
  lista.sort((a, b) => (a.nombre || 'zzz').localeCompare(b.nombre || 'zzz', 'es', { sensitivity: 'base', numeric: true }));
  return lista;
}

export async function sincronizarContactos(sock) {
  info('Sincronizando tus contactos de WhatsApp...');
  await sock.resyncAppState(['critical_unblock_low'], true);
  enriquecerPendientes();
  const total = contar();
  info(`Contactos recibidos: ${total} (pueden seguir llegando poco a poco).`);
  return { total, actualizado: mapa.actualizado };
}

async function sembrarSiHaceFalta(sock) {
  const total = contar();
  const edadDias = mapa.actualizado ? (Date.now() - new Date(mapa.actualizado).getTime()) / 86400000 : 999;
  if (total >= 5 && edadDias < 5) return;
  try {
    await sincronizarContactos(sock);
  } catch (e) {
    aviso('No se pudo pedir la lista de contactos: ' + e.message);
  }
}

// Inicia listeners + primera sincronización (lazy). Llamar una vez al arrancar la app.
export function iniciarContactos({ obtenerSocket }) {
  cargarMapa();
  const revisar = async () => {
    const sock = obtenerSocket();
    if (!sock || sock === ultimoSock) return;
    ultimoSock = sock;
    enganchar(sock);
    enriquecerPendientes();
    await sembrarSiHaceFalta(sock);
  };
  bus.on('abierto', revisar);
  if (estado.conectado) revisar();
}

// Resuelve una entrada de la lista: número, "Nombre: número" o solo "Nombre" (busca en contactos).
export function resolverEntrada(entrada) {
  cargarMapa();
  const s = String(entrada || '').trim();
  if (!s) return { ok: false, motivo: 'Entrada vacía.' };

  const conNumero = s.match(/^(.+?)\s*[:;,]\s*(\+?[\d][\d\s\-().]{6,})$/);
  if (conNumero) return { ok: true, nombre: conNumero[1].trim(), numero: conNumero[2].replace(/\D/g, '') };

  const soloNum = s.replace(/[\s\-()+.]/g, '');
  if (/^\d{8,}$/.test(soloNum)) return { ok: true, nombre: null, numero: soloNum };

  const clave = normalizarNombre(s);
  const todos = Object.values(mapa.porId).filter((c) => c.nombre || c.notify);
  let candidatos = todos.filter((c) => normalizarNombre(c.nombre) === clave || (!c.nombre && normalizarNombre(c.notify) === clave));
  if (!candidatos.length) {
    candidatos = todos.filter((c) => {
      const n = normalizarNombre(c.nombre);
      return n && (n.includes(clave) || clave.includes(n));
    });
  }
  if (!candidatos.length) {
    return { ok: false, motivo: `No encontré a "${s}" entre tus contactos de WhatsApp. Si no lo tienes guardado en el celular, escribe "${s}: número".` };
  }
  if (candidatos.length > 1) {
    const lista = candidatos.slice(0, 6).map((c) => `${c.nombre || c.notify}${c.numero ? ' (' + c.numero + ')' : ' (sin número)'}`).join(' · ');
    return { ok: false, motivo: `Hay ${candidatos.length} contactos que coinciden con "${s}": ${lista}. Escribe "${s}: número" para elegir cuál.` };
  }
  const c = candidatos[0];
  if (!c.numero) {
    return { ok: false, motivo: `Encontré a "${c.nombre || c.notify}" pero no tengo su número sincronizado. Escribe "${c.nombre || s}: número".` };
  }
  return { ok: true, nombre: c.nombre || c.notify, numero: c.numero };
}

// logs.js — Mensajes visibles en consola + logs en archivo (nada de errores en silencio)
import fs from 'node:fs';
import path from 'node:path';
import { DIR_LOGS, DIR_DATA } from './config.js';

const RUTA_APP = path.join(DIR_LOGS, 'app.log');
const RUTA_ERRORES = path.join(DIR_LOGS, 'errors.log');
const RUTA_HISTORIAL = path.join(DIR_DATA, 'historial.json');

function sello() {
  return new Date().toISOString();
}

function escribir(ruta, linea) {
  try {
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
    fs.appendFileSync(ruta, linea + '\n', 'utf8');
  } catch (e) {
    console.error('No se pudo escribir el archivo de log:', e.message);
  }
}

export function info(msg) {
  console.log(`ℹ️  ${msg}`);
  escribir(RUTA_APP, `[${sello()}] INFO  ${msg}`);
}

export function exito(msg) {
  console.log(`✅ ${msg}`);
  escribir(RUTA_APP, `[${sello()}] OK    ${msg}`);
}

export function aviso(msg) {
  console.warn(`⚠️  ${msg}`);
  escribir(RUTA_APP, `[${sello()}] WARN  ${msg}`);
}

export function error(msg, err) {
  console.error(`❌ ${msg}`);
  if (err?.stack) console.error(err.stack);
  const detalle = err ? ` :: ${err.stack || err.message || String(err)}` : '';
  escribir(RUTA_APP, `[${sello()}] ERROR ${msg}${detalle}`);
  escribir(RUTA_ERRORES, `[${sello()}] ${msg}${detalle}`);
}

// Igual que error(), pero sin stack en pantalla: para errores "esperados"
// (validaciones, archivo faltante, grupo no encontrado...). El detalle completo
// queda en logs/errors.log y logs/app.log.
export function errorSuave(msg, err) {
  console.error(`❌ ${msg}`);
  const detalle = err ? ` :: ${err.stack || err.message || String(err)}` : '';
  escribir(RUTA_APP, `[${sello()}] ERROR ${msg}${detalle}`);
  escribir(RUTA_ERRORES, `[${sello()}] ${msg}${detalle}`);
}

export function banner(msg) {
  console.log(msg);
  escribir(RUTA_APP, `[${sello()}] ${msg}`);
}

export function registrarHistorial(entrada) {
  let lista = [];
  try {
    if (fs.existsSync(RUTA_HISTORIAL)) lista = JSON.parse(fs.readFileSync(RUTA_HISTORIAL, 'utf8'));
    if (!Array.isArray(lista)) lista = [];
  } catch { lista = []; }
  lista.unshift({ fecha: new Date().toISOString(), ...entrada });
  if (lista.length > 300) lista = lista.slice(0, 300);
  try {
    fs.mkdirSync(path.dirname(RUTA_HISTORIAL), { recursive: true });
    fs.writeFileSync(RUTA_HISTORIAL, JSON.stringify(lista, null, 2), 'utf8');
  } catch (e) {
    console.error('No se pudo guardar el historial:', e.message);
  }
}

export function leerHistorial() {
  try {
    const lista = JSON.parse(fs.readFileSync(RUTA_HISTORIAL, 'utf8'));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

// config.js — Rutas del proyecto y manejo de config.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RUTA_CONFIG = path.join(RAIZ, 'config.json');
export const DIR_AUTH = path.join(RAIZ, 'auth');
export const DIR_LOGS = path.join(RAIZ, 'logs');
export const DIR_DATA = path.join(RAIZ, 'data');
export const DIR_MEDIA = path.join(RAIZ, 'media');
export const DIR_ENVIADOS = path.join(DIR_MEDIA, 'enviados');

export const CONFIG_DEFECTO = {
  grupo: '',
  grupoId: '',
  carpetaMedia: './media',
  caption: '',
  destinatarios: [],
  destino: 'grupo',
  publicarEstado: true,
  contactosEstado: [],
  maxTamanoMB: 16,
  pausaMinSeg: 60,
  pausaMaxSeg: 120,
  descansoCada: 10,
  descansoMinSeg: 360,
  descansoMaxSeg: 600,
  modoAuto: false,
  panelPuerto: 3000,
  calendario: {
    zonaHoraria: '',
    entradas: []
  }
};

export function asegurarCarpetas() {
  for (const dir of [DIR_AUTH, DIR_LOGS, DIR_DATA, DIR_MEDIA, DIR_ENVIADOS]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function normalizarConfig(cfg = {}) {
  const out = { ...structuredClone(CONFIG_DEFECTO), ...cfg };
  out.calendario = { ...structuredClone(CONFIG_DEFECTO.calendario), ...(cfg.calendario || {}) };
  if (!Array.isArray(out.calendario.entradas)) out.calendario.entradas = [];
  if (!Array.isArray(out.contactosEstado)) out.contactosEstado = [];
  if (!Array.isArray(out.destinatarios)) out.destinatarios = [];
  if (out.destino !== 'difusion') out.destino = 'grupo';
  if (!out.carpetaMedia) out.carpetaMedia = './media';
  return out;
}

export function cargarConfig() {
  if (!fs.existsSync(RUTA_CONFIG)) {
    const cfg = structuredClone(CONFIG_DEFECTO);
    fs.writeFileSync(RUTA_CONFIG, JSON.stringify(cfg, null, 2), 'utf8');
    return cfg;
  }
  try {
    return normalizarConfig(JSON.parse(fs.readFileSync(RUTA_CONFIG, 'utf8')));
  } catch (e) {
    const roto = `${RUTA_CONFIG}.roto-${Date.now()}`;
    try { fs.copyFileSync(RUTA_CONFIG, roto); } catch { /* sin copia de respaldo */ }
    const cfg = structuredClone(CONFIG_DEFECTO);
    fs.writeFileSync(RUTA_CONFIG, JSON.stringify(cfg, null, 2), 'utf8');
    const linea = `[${new Date().toISOString()}] ERROR config.json dañado (${e.message}). Se guardó copia en "${path.basename(roto)}" y se restauró la configuración por defecto.\n`;
    try { fs.appendFileSync(path.join(DIR_LOGS, 'errors.log'), linea); } catch { /* sin log */ }
    console.error('❌ ' + linea.trim());
    return cfg;
  }
}

export function guardarConfig(cfg) {
  fs.writeFileSync(RUTA_CONFIG, JSON.stringify(cfg, null, 2), 'utf8');
}

const CAMPOS_PERMITIDOS = [
  'grupo', 'grupoId', 'carpetaMedia', 'caption', 'publicarEstado',
  'contactosEstado', 'maxTamanoMB', 'modoAuto', 'panelPuerto', 'calendario',
  'destinatarios', 'destino', 'pausaMinSeg', 'pausaMaxSeg', 'descansoCada', 'descansoMinSeg', 'descansoMaxSeg'
];

// Aplica cambios validados sobre la configuración (para el panel web)
export function aplicarCambiosConfig(cfg, cambios = {}) {
  const out = normalizarConfig(cfg);
  for (const campo of CAMPOS_PERMITIDOS) {
    if (!(campo in cambios)) continue;
    const valor = cambios[campo];
    switch (campo) {
      case 'grupo':
      case 'grupoId':
      case 'carpetaMedia':
      case 'caption': {
        if (typeof valor !== 'string') throw new Error(`El campo "${campo}" debe ser texto.`);
        out[campo] = valor.trim();
        break;
      }
      case 'publicarEstado':
      case 'modoAuto': {
        if (typeof valor !== 'boolean') throw new Error(`El campo "${campo}" debe ser verdadero o falso.`);
        out[campo] = valor;
        break;
      }
      case 'maxTamanoMB': {
        const n = Number(valor);
        if (!Number.isFinite(n) || n <= 0 || n > 500) throw new Error('El campo "maxTamanoMB" debe ser un número entre 1 y 500.');
        out[campo] = n;
        break;
      }
      case 'panelPuerto': {
        const n = Number(valor);
        if (!Number.isInteger(n) || n < 1024 || n > 65535) throw new Error('El campo "panelPuerto" debe ser un puerto entre 1024 y 65535.');
        out[campo] = n;
        break;
      }
      case 'contactosEstado': {
        if (!Array.isArray(valor)) throw new Error('El campo "contactosEstado" debe ser una lista de números de teléfono.');
        out[campo] = valor.map(v => String(v).trim()).filter(Boolean).slice(0, 2000);
        break;
      }
      case 'destinatarios': {
        if (!Array.isArray(valor)) throw new Error('El campo "destinatarios" debe ser una lista de números.');
        out[campo] = valor.map(v => String(v).trim()).filter(Boolean).slice(0, 500);
        break;
      }
      case 'destino': {
        if (valor !== 'grupo' && valor !== 'difusion') throw new Error('El campo "destino" debe ser "grupo" o "difusion".');
        out[campo] = valor;
        break;
      }
      case 'pausaMinSeg':
      case 'pausaMaxSeg':
      case 'descansoMinSeg':
      case 'descansoMaxSeg': {
        const n = Number(valor);
        if (!Number.isFinite(n) || n < 1 || n > 3600) throw new Error(`El campo "${campo}" debe ser un número de segundos entre 1 y 3600.`);
        out[campo] = n;
        break;
      }
      case 'descansoCada': {
        const n = Number(valor);
        if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error('El campo "descansoCada" debe ser un entero entre 1 y 100.');
        out[campo] = n;
        break;
      }
      case 'calendario': {
        if (typeof valor !== 'object' || valor === null) throw new Error('El campo "calendario" debe ser un objeto.');
        const entradas = [];
        for (const e of (valor.entradas || [])) {
          if (typeof e !== 'object' || e === null) continue;
          const entrada = {};
          if (Array.isArray(e.dias)) entrada.dias = e.dias.map(d => String(d).toLowerCase().trim()).filter(Boolean);
          if (Array.isArray(e.fechas)) entrada.fechas = e.fechas.map(f => String(f).trim()).filter(Boolean);
          const horas = [];
          if (typeof e.hora === 'string') horas.push(e.hora.trim());
          if (Array.isArray(e.horas)) for (const h of e.horas) horas.push(String(h).trim());
          entrada.horas = horas
            .filter(h => /^\d{1,2}:\d{2}$/.test(h))
            .map(h => {
              const [hh, mm] = h.split(':');
              return `${hh.padStart(2, '0')}:${mm}`;
            });
          // Recurrencia por intervalo: "cada X minutos" empezando a cierta hora
          if (e.intervaloMinutos != null) {
            const n = Number(e.intervaloMinutos);
            if (Number.isFinite(n) && n >= 1 && n <= 1440) {
              entrada.intervaloMinutos = Math.round(n);
              if (typeof e.inicio === 'string' && /^\d{1,2}:\d{2}$/.test(e.inicio.trim())) {
                const [hh, mm] = e.inicio.trim().split(':');
                entrada.inicio = `${hh.padStart(2, '0')}:${mm}`;
              }
            }
          }
          const tieneHoras = entrada.horas.length > 0;
          const tieneIntervalo = entrada.intervaloMinutos != null;
          if (!tieneHoras && !tieneIntervalo) continue;
          const tieneDias = Array.isArray(entrada.dias) && entrada.dias.length > 0;
          const tieneFechas = Array.isArray(entrada.fechas) && entrada.fechas.length > 0;
          if (!tieneDias && !tieneFechas && !tieneIntervalo) continue;
          entradas.push(entrada);
        }
        if (entradas.length > 60) throw new Error('El calendario no puede tener más de 60 entradas.');
        out.calendario = {
          zonaHoraria: typeof valor.zonaHoraria === 'string' && valor.zonaHoraria ? valor.zonaHoraria : out.calendario.zonaHoraria,
          entradas
        };
        break;
      }
    }
  }
  return out;
}

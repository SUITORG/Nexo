// calendario.js — Calendario de días específicos (días de la semana y/o fechas exactas)
// y el programador que revisa cada 30 segundos si toca publicar.

import { info, aviso, error } from './logs.js';
import { agregarEvento } from './estado.js';

export function normalizarTexto(s) {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

// Zona horaria del PC (las horas del calendario se interpretan como las ve el usuario)
export function zonaDelSistema() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Monterrey';
  } catch {
    return 'America/Monterrey';
  }
}

function partesEnZona(tz, fecha) {
  const fmt = new Intl.DateTimeFormat('es-MX', {
    timeZone: tz,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  const p = Object.fromEntries(fmt.formatToParts(fecha).map((x) => [x.type, x.value]));
  let hora = p.hour;
  if (hora === '24') hora = '00';
  return { dia: normalizarTexto(p.weekday), fecha: `${p.year}-${p.month}-${p.day}`, hora: `${hora}:${p.minute}` };
}

function offsetMinutos(tz, fecha) {
  const p = partesEnZona(tz, fecha);
  const [Y, M, D] = p.fecha.split('-').map(Number);
  const [h, m] = p.hora.split(':').map(Number);
  const comoUTC = Date.UTC(Y, M - 1, D, h, m);
  return Math.round((comoUTC - fecha.getTime()) / 60000);
}

export function entradasDe(calendario) {
  return Array.isArray(calendario?.entradas) ? calendario.entradas : [];
}

export function horasDe(entrada) {
  const horas = [];
  if (Array.isArray(entrada?.horas)) horas.push(...entrada.horas.map(String));
  if (entrada?.hora) horas.push(String(entrada.hora));
  return [...new Set(horas.map((h) => h.trim()).filter(Boolean))];
}

export function horasDeIntervalo(entrada) {
  const n = Math.round(Number(entrada?.intervaloMinutos));
  if (!Number.isFinite(n) || n < 1) return [];
  const [h0, m0] = (entrada.inicio || '00:00').split(':').map(Number);
  const inicioMin = (h0 * 60) + m0;
  const out = [];
  for (let t = inicioMin; t < 1440 && out.length < 1441; t += n) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  }
  return out;
}

// Todos los horarios "del reloj" de una entrada (fijos + intervalo)
export function horariosDe(entrada) {
  const set = new Set(horasDe(entrada));
  if (entrada?.intervaloMinutos != null) {
    for (const h of horasDeIntervalo(entrada)) set.add(h);
  }
  return [...set];
}

export function descripcionEntrada(e) {
  if (e?.intervaloMinutos != null) {
    const n = e.intervaloMinutos;
    const freq = n % 60 === 0 ? `Cada ${n / 60} ${n / 60 === 1 ? 'hora' : 'horas'}` : `Cada ${n} minutos`;
    const ini = e.inicio ? ` desde las ${e.inicio}` : '';
    const dias = (Array.isArray(e.dias) && e.dias.length) ? ` · solo ${e.dias.join(', ')}` : '';
    return `${freq}${ini}${dias}`;
  }
  const horas = horasDe(e).join(', ') || '(sin hora)';
  if (Array.isArray(e.fechas) && e.fechas.length) return `${e.fechas.join(', ')} — ${horas} (una vez)`;
  if (Array.isArray(e.dias) && e.dias.length) return `${e.dias.join(', ')} — ${horas} (cada semana)`;
  return `(entrada incompleta) — ${horas}`;
}

function coincideEnFecha(entrada, p) {
  const tieneFechas = Array.isArray(entrada.fechas) && entrada.fechas.length > 0;
  const tieneDias = Array.isArray(entrada.dias) && entrada.dias.length > 0;
  if (tieneFechas) return entrada.fechas.includes(p.fecha);
  if (tieneDias) return entrada.dias.map(normalizarTexto).includes(p.dia);
  return entrada?.intervaloMinutos != null; // intervalo sin días → todos los días
}

export function tocaAhora(calendario, ahora = new Date()) {
  const tz = calendario?.zonaHoraria || zonaDelSistema();
  const p = partesEnZona(tz, ahora);
  const entradas = entradasDe(calendario);
  for (let i = 0; i < entradas.length; i++) {
    const e = entradas[i];
    if (!coincideEnFecha(e, p)) continue;
    if (horariosDe(e).includes(p.hora)) return { indice: i, clave: `${i}|${p.fecha}|${p.hora}` };
  }
  return null;
}

export function proximaPublicacion(calendario, desde = new Date()) {
  const tz = calendario?.zonaHoraria || zonaDelSistema();
  const entradas = entradasDe(calendario);
  if (!entradas.length) return null;
  const off = offsetMinutos(tz, desde);

  for (let d = 0; d < 366; d++) {
    const diaRef = new Date(desde.getTime() + d * 86400000);
    const p = partesEnZona(tz, diaRef);
    const candidatos = [];
    for (const e of entradas) {
      if (!coincideEnFecha(e, p)) continue;
      for (const h of horariosDe(e)) {
        const [hh, mm] = h.split(':').map(Number);
        if (Number.isNaN(hh) || Number.isNaN(mm)) continue;
        const [Y, M, D] = p.fecha.split('-').map(Number);
        let t = new Date(Date.UTC(Y, M - 1, D, hh, mm) - off * 60000);
        const off2 = offsetMinutos(tz, t);
        if (off2 !== off) t = new Date(Date.UTC(Y, M - 1, D, hh, mm) - off2 * 60000);
        if (t.getTime() > desde.getTime()) candidatos.push({ fecha: t, descripcion: descripcionEntrada(e) });
      }
    }
    if (candidatos.length) {
      candidatos.sort((a, b) => a.fecha - b.fecha);
      return candidatos[0];
    }
  }
  return null;
}

export function detalleProxima(calendario, desde = new Date()) {
  const prox = proximaPublicacion(calendario, desde);
  if (!prox) return null;
  const tz = calendario?.zonaHoraria || zonaDelSistema();
  let texto;
  try {
    texto = new Intl.DateTimeFormat('es-MX', { timeZone: tz, dateStyle: 'full', timeStyle: 'short' }).format(prox.fecha);
  } catch {
    texto = prox.fecha.toISOString();
  }
  return { iso: prox.fecha.toISOString(), texto: `${texto} (${prox.descripcion})` };
}

export function iniciarProgramador({ obtenerConfig, ejecutar, intervaloMs = 30000 }) {
  const disparadas = new Set();
  let corriendo = false;

  async function tick() {
    if (corriendo) return;
    corriendo = true;
    try {
      const config = obtenerConfig();
      if (!config.modoAuto) return;
      const encontrado = tocaAhora(config.calendario, new Date());
      if (!encontrado) return;
      if (disparadas.has(encontrado.clave)) return;
      disparadas.add(encontrado.clave);
      if (disparadas.size > 800) {
        for (const k of [...disparadas].slice(0, 400)) disparadas.delete(k);
      }
      info('📅 El calendario indica publicar ahora.');
      agregarEvento('📅 Publicación automática del calendario iniciada.', 'info');
      const resultado = await ejecutar();
      if (resultado && !resultado.ok) {
        aviso('La publicación automática no se completó: ' + resultado.mensaje);
      }
    } catch (e) {
      error('Error en el programador del calendario.', e);
    } finally {
      corriendo = false;
    }
  }

  const intervalo = setInterval(tick, intervaloMs);
  const primerChequeo = setTimeout(tick, 5000);
  return () => {
    clearInterval(intervalo);
    clearTimeout(primerChequeo);
  };
}

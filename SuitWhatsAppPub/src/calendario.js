const { log } = require('./logger');

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

function normalizar(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

// Zona horaria del PC: las horas del calendario se interpretan como las ve el usuario
function zonaLocal() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Monterrey';
  } catch (_) {
    return 'America/Monterrey';
  }
}

function datosAhora() {
  const ahora = new Date();
  const tz = zonaLocal();
  const horaLocal = ahora.toLocaleTimeString('es-MX', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false });
  const diaActual = normalizar(ahora.toLocaleDateString('es-MX', { timeZone: tz, weekday: 'long' }));
  const fechaActual = ahora.toLocaleDateString('sv-SE', { timeZone: tz });
  return { horaCorta: horaLocal.slice(0, 5), diaActual, fechaActual };
}

// "cada 4h desde 08:00" / "cada 30m" / { cadaMinutos: 240, inicio: '08:00' } → ['08:00','12:00',...]
function horasDeIntervalo(intervalo) {
  let cadaMinutos = null;
  let inicio = '00:00';
  if (intervalo && typeof intervalo === 'object') {
    cadaMinutos = Number(intervalo.cadaMinutos);
    if (typeof intervalo.inicio === 'string' && /^\d{1,2}:\d{2}$/.test(intervalo.inicio.trim())) {
      inicio = intervalo.inicio.trim();
    }
  } else if (typeof intervalo === 'string') {
    const m = intervalo.toLowerCase().match(/cada\s+(\d+)\s*(horas?|hrs?|hs?|minutos?|min|m)(?:\s+desde\s+(\d{1,2}:\d{2}))?/i);
    if (m) {
      const n = Number(m[1]);
      const unidad = m[2].toLowerCase();
      cadaMinutos = unidad.startsWith('h') ? n * 60 : n;
      if (m[3]) inicio = m[3];
    }
  }
  if (!Number.isFinite(cadaMinutos) || cadaMinutos < 1 || cadaMinutos > 1440) return [];
  const [h0, m0] = inicio.split(':').map(Number);
  const out = [];
  for (let t = (h0 * 60) + m0; t < 1440 && out.length < 1441; t += cadaMinutos) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  }
  return out;
}

function debePublicar(calendario) {
  if (!calendario) return { publica: false, motivo: 'Sin calendario configurado' };
  const { horaCorta, diaActual, fechaActual } = datosAhora();

  const dias = calendario.dias || [];
  const fechas = calendario.fechas || [];
  const intervalos = calendario.intervalos || [];

  for (const dia of dias) {
    const partes = String(dia).toLowerCase().trim().split(/\s+/);
    const diaSemana = normalizar(partes[0]);
    const hora = (partes[1] || '00:00').slice(0, 5);
    if (diaSemana === diaActual && hora === horaCorta) {
      return { publica: true, clave: `dia|${fechaActual}|${horaCorta}|${diaSemana}`, motivo: `Calendario semanal: ${diaActual} a las ${horaCorta}` };
    }
  }

  for (const fecha of fechas) {
    const partes = String(fecha).trim().split(/\s+/);
    const f = partes[0];
    const hora = (partes[1] || '00:00').slice(0, 5);
    if (f === fechaActual && hora === horaCorta) {
      return { publica: true, clave: `fecha|${fechaActual}|${horaCorta}`, motivo: `Fecha exacta: ${fechaActual} a las ${horaCorta}` };
    }
  }

  for (const intervalo of intervalos) {
    if (horasDeIntervalo(intervalo).includes(horaCorta)) {
      const etiqueta = typeof intervalo === 'string'
        ? intervalo
        : `cada ${intervalo.cadaMinutos} min desde ${intervalo.inicio || '00:00'}`;
      return { publica: true, clave: `intervalo|${fechaActual}|${horaCorta}|${etiqueta}`, motivo: `Recurrente (${etiqueta})` };
    }
  }

  if (!dias.length && !fechas.length && !intervalos.length) {
    return { publica: false, motivo: 'Calendario vacío: agrega días, un intervalo o una fecha' };
  }
  return { publica: false, motivo: `Hoy (${diaActual} ${horaCorta}) no toca publicar según el calendario` };
}

function proximaPublicacion(calendario) {
  if (!calendario) return null;
  const { horaCorta, diaActual } = datosAhora();
  const ahora = new Date();

  let mejor = null;
  for (const dia of (calendario.dias || [])) {
    const partes = String(dia).toLowerCase().trim().split(/\s+/);
    const diaSemana = normalizar(partes[0]);
    const hora = (partes[1] || '00:00').slice(0, 5);
    const [h, m] = hora.split(':').map(Number);

    const idxDia = DIAS.indexOf(diaSemana);
    if (idxDia < 0) continue;

    const hoyDiaIdx = DIAS.indexOf(diaActual);
    const [ah, am] = horaCorta.split(':').map(Number);

    let diasHasta = (idxDia - hoyDiaIdx + 7) % 7;
    if (diasHasta === 0 && (ah > h || (ah === h && am >= m))) diasHasta = 7;

    const prox = new Date(ahora);
    prox.setDate(prox.getDate() + diasHasta);
    prox.setHours(h, m, 0, 0);

    if (!mejor || prox < mejor) mejor = prox;
  }

  return mejor;
}

module.exports = { debePublicar, proximaPublicacion, horasDeIntervalo, zonaLocal, DIAS };

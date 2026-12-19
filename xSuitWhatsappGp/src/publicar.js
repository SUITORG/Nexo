// publicar.js — Flujo completo de publicación:
// 1) elige el archivo, 2) espera conexión, 3) publica en el grupo, 4) publica en Historias,
// 5) mueve el archivo a "enviados" SOLO si todo salió bien. Nunca falla en silencio.
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './config.js';
import { estado, agregarEvento } from './estado.js';
import { obtenerSocket, esperarConexion } from './conexion.js';
import { buscarGrupo } from './grupos.js';
import { elegirArchivo, resolverCarpeta } from './media.js';
import { moverAEnviados } from './enviados.js';
import { info, exito, aviso, errorSuave, registrarHistorial } from './logs.js';
import { conTiempoLimite } from './util.js';
import { enviarADestinatarios } from './difusion.js';
import { reducirImagen } from './imagenes.js';
import { resolverEntrada } from './contactos.js';

let enProceso = false;

export function hayPublicacionEnProceso() {
  return enProceso;
}

function numeroSeguro(v, def) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : def;
}

async function construirListaEstado(sock, config) {
  const set = new Set();
  try {
    if (sock.user?.id) set.add(sock.user.id);
  } catch { /* sin usuario aún */ }

  try {
    const grupos = await sock.groupFetchAllParticipating();
    for (const g of Object.values(grupos)) {
      for (const p of (g.participants || [])) {
        if (p.id) set.add(p.id);
      }
    }
  } catch (e) {
    aviso('No se pudo armar la lista completa de destinatarios para Historias: ' + e.message);
  }

  for (const c of (config.contactosEstado || [])) {
    const s = String(c).trim();
    if (!s) continue;
    if (s.includes('@')) set.add(s);
    else set.add(s.replace(/\D/g, '') + '@s.whatsapp.net');
  }

  return [...set].filter((j) => typeof j === 'string' && j.endsWith('@s.whatsapp.net'));
}

export async function publicarFlujo({
  config,
  opciones = {},
  origen = 'manual',
  esperarConexionSiHaceFalta = true,
  esperaMaxMs = 10 * 60 * 1000
}) {
  if (enProceso) {
    return { ok: false, mensaje: '⚠️ Ya hay una publicación en proceso; espera a que termine.' };
  }
  enProceso = true;

  const resumen = { ok: false, mensaje: '', archivo: null, grupo: null, grupoOk: false, estadoOk: false, difusionTotal: 0, difusionOk: 0, difusionFallidos: [], origen };

  try {
    // 1) Elegir y validar el archivo (falla rápido, sin esperar conexión)
    const carpeta = resolverCarpeta(opciones.carpeta || config.carpetaMedia, RAIZ);
    const archivo = elegirArchivo({
      carpeta,
      archivo: opciones.archivo,
      reciente: opciones.reciente,
      aleatorio: opciones.aleatorio,
      maxMB: config.maxTamanoMB
    });
    resumen.archivo = archivo.nombre;
    info(`Archivo elegido: ${archivo.nombre} (${archivo.tipo}, ${archivo.tamanoMB} MB).`);

    // 2) Comprobar / esperar la conexión
    const sock = obtenerSocket();
    if (!sock) throw new Error('La conexión de WhatsApp no se ha iniciado. Reinicia el programa (npm start).');
    if (!estado.conectado) {
      if (!esperarConexionSiHaceFalta) {
        throw new Error('No estás conectado a WhatsApp. Escanea el QR y espera a que el panel diga "Conectado".');
      }
      info('Esperando la conexión con WhatsApp (si aparece un QR, escanéalo con tu teléfono)...');
      await esperarConexion(esperaMaxMs);
    }

    // 3) Preparar contenido y decidir destino (grupo o modo difusión)
    const modoDifusion = opciones.difusion === true
      ? true
      : (opciones.difusion === false ? false : String(config.destino || 'grupo') === 'difusion');
    const publicarGrupo = !opciones.soloEstado && !modoDifusion;
    const publicarDifusion = modoDifusion && !opciones.soloEstado;
    const publicarEstado = opciones.soloEstado ? true : (Boolean(config.publicarEstado) && !opciones.sinEstado);
    if (!publicarGrupo && !publicarDifusion && !publicarEstado) {
      throw new Error('No hay nada que publicar: revisa el destino y las Historias.');
    }
    const caption = String(opciones.caption ?? config.caption ?? '').trim();

    let buffer = fs.readFileSync(archivo.ruta);
    if (archivo.tipo === 'imagen' && archivo.requiereReduccion) {
      const limiteBytes = (Number(config.maxTamanoMB) > 0 ? Number(config.maxTamanoMB) : 16) * 1024 * 1024;
      info(`La foto pesa ${archivo.tamanoMB} MB; reduciéndola automáticamente para poder enviarla...`);
      const resultado = await reducirImagen(buffer, limiteBytes);
      buffer = resultado.buffer;
      if (buffer.length > limiteBytes) {
        throw new Error(`Aun reducida, la foto pesa ${(buffer.length / 1048576).toFixed(1)} MB y el límite es ${config.maxTamanoMB || 16} MB.`);
      }
      exito(`Foto reducida a ${(buffer.length / 1048576).toFixed(1)} MB para poder enviarla.`);
      agregarEvento(`🖼️ Foto reducida automáticamente (${archivo.tamanoMB} MB → ${(buffer.length / 1048576).toFixed(1)} MB).`, 'info');
    }
    const contenido = {};
    if (archivo.tipo === 'imagen') contenido.image = buffer;
    else contenido.video = buffer;
    contenido.mimetype = (archivo.tipo === 'imagen' && archivo.requiereReduccion) ? 'image/jpeg' : archivo.mime;
    if (caption) contenido.caption = caption;

    // 4) Publicar en el grupo
    if (publicarGrupo) {
      const g = await buscarGrupo(sock, opciones.grupo || config.grupo, opciones.grupoId || config.grupoId);
      resumen.grupo = g.nombre;
      await conTiempoLimite(
        sock.sendMessage(g.id, contenido),
        90000,
        'Se agotó el tiempo al enviar al grupo. Revisa tu conexión e intenta de nuevo.'
      );
      resumen.grupoOk = true;
      exito(`Publicado en el grupo: ${g.nombre}`);
      agregarEvento(`✅ Enviado al grupo "${g.nombre}": ${archivo.nombre}`, 'ok');
    }

    // 4b) Modo difusión: enviar a cada destinatario (con pausas)
    if (publicarDifusion) {
      const lista = (Array.isArray(opciones.destinatarios) && opciones.destinatarios.length)
        ? opciones.destinatarios
        : (config.destinatarios || []);
      if (!lista.length) {
        throw new Error('El modo difusión está activado pero no hay destinatarios. Agrégalos en el panel (sección "Modo difusión").');
      }
      info(`Modo difusión: enviando a ${lista.length} destinatarios con pausas (esto puede tardar; se hace solo)...`);
      agregarEvento(`📤 Modo difusión: enviando a ${lista.length} destinatarios…`, 'info');
      const captions = caption ? caption.split('||').map((s) => s.trim()).filter(Boolean) : null;
      const res = await enviarADestinatarios(sock, lista, contenido, {
        pausaMinSeg: numeroSeguro(config.pausaMinSeg, 60),
        pausaMaxSeg: numeroSeguro(config.pausaMaxSeg, 120),
        descansoCada: numeroSeguro(config.descansoCada, 10),
        descansoMinSeg: numeroSeguro(config.descansoMinSeg, 360),
        descansoMaxSeg: numeroSeguro(config.descansoMaxSeg, 600),
        dryRun: Boolean(opciones.dryRun),
        captions,
        resolver: (e) => resolverEntrada(e),
        registrar: (t) => { info(t); agregarEvento(t, 'info'); }
      });
      resumen.difusionTotal = res.total;
      resumen.difusionOk = res.ok;
      resumen.difusionFallidos = res.fallidos;
      if (!res.ok) {
        const ejemplo = res.fallidos[0] ? ` (ej.: ${res.fallidos[0].numero}: ${res.fallidos[0].motivo})` : '';
        throw new Error(`No se pudo enviar a ningún destinatario${ejemplo}.`);
      }
      exito(`Modo difusión: enviado a ${res.ok}/${res.total} destinatarios.`);
      agregarEvento(`✅ Modo difusión: ${res.ok}/${res.total} enviados`, 'ok');
      if (res.fallidos.length) {
        const nums = res.fallidos.slice(0, 8).map((f) => f.numero).join(', ');
        aviso(`No se pudo enviar a ${res.fallidos.length} destinatario(s): ${nums}${res.fallidos.length > 8 ? ' …' : ''}`);
      }
    }

    // 5) Publicar en Historias (Estados)
    if (publicarEstado) {
      try { await sock.sendPresenceUpdate('available'); } catch { /* opcional */ }
      const lista = await construirListaEstado(sock, config);
      if (!lista.length) {
        aviso('La lista de destinatarios de Historias quedó vacía; es posible que tus contactos no la vean. Puedes agregar números en config.json → contactosEstado.');
      }
      await conTiempoLimite(
        sock.sendMessage('status@broadcast', contenido, { statusJidList: lista }),
        90000,
        'Se agotó el tiempo al publicar en Historias. Revisa tu conexión e intenta de nuevo.'
      );
      resumen.estadoOk = true;
      exito(`Publicado en Historias (${lista.length} destinatarios).`);
      agregarEvento(`✅ Publicado en Historias: ${archivo.nombre}`, 'ok');
    }

    // 6) Mover a "enviados" solo si todo salió bien
    const todoOk = (!publicarGrupo || resumen.grupoOk) && (!publicarDifusion || resumen.difusionOk > 0) && (!publicarEstado || resumen.estadoOk);
    if (!todoOk) {
      resumen.mensaje = '⚠️ Publicación incompleta: revisa los mensajes anteriores. El archivo NO se movió a "enviados".';
      aviso(resumen.mensaje);
      return resumen;
    }

    const destino = moverAEnviados(archivo.ruta, carpeta);
    info(`Archivo movido a enviados: ${path.relative(RAIZ, destino)}`);
    resumen.ok = true;
    const partes = [];
    if (publicarGrupo) partes.push(`al grupo "${resumen.grupo}"`);
    if (publicarDifusion) partes.push(`a ${resumen.difusionOk} de ${resumen.difusionTotal} destinatarios (modo difusión)`);
    if (publicarEstado) partes.push('a Historias');
    resumen.mensaje = `✅ Listo: "${archivo.nombre}" publicado ${partes.join(' y ')}. Se movió a "enviados".`;
    return resumen;
  } catch (e) {
    errorSuave('Error durante la publicación: ' + e.message, e);
    agregarEvento('❌ ' + e.message, 'error');
    resumen.mensaje = `❌ ${e.message}`;
    return resumen;
  } finally {
    enProceso = false;
    registrarHistorial({
      archivo: resumen.archivo,
      grupo: resumen.grupo,
      grupoOk: resumen.grupoOk,
      estadoOk: resumen.estadoOk,
      difusionTotal: resumen.difusionTotal || null,
      difusionOk: resumen.difusionOk || null,
      difusionFallidos: (resumen.difusionFallidos || []).length || null,
      resultado: resumen.ok ? 'ok' : ((resumen.grupoOk || resumen.estadoOk || resumen.difusionOk) ? 'parcial' : 'error'),
      origen,
      mensaje: resumen.mensaje
    });
  }
}

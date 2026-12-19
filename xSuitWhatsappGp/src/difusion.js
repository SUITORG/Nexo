// difusion.js — Modo difusión: envía el contenido a cada destinatario como mensaje individual,
// con pausas aleatorias y descansos para cuidar la cuenta (anti-ban).
// Acepta entradas como número, "Nombre: número" o solo NOMBRE (se resuelve con los contactos).
import { conTiempoLimite } from './util.js';

function aleatorioEntre(a, b) {
  const min = Math.min(a, b);
  const max = Math.max(a, b);
  return min + Math.random() * (max - min);
}

// Genera candidatos de JID a partir de un número escrito de cualquier forma.
export function candidatos(numero) {
  const digitos = String(numero).replace(/\D/g, '');
  if (!digitos) return [];
  const set = new Set();
  set.add(digitos);
  if (digitos.length === 10) {
    set.add('52' + digitos);
    set.add('521' + digitos);
  } else if (digitos.length === 12 && digitos.startsWith('52')) {
    set.add('521' + digitos.slice(2));
  } else if (digitos.length === 13 && digitos.startsWith('521')) {
    set.add('52' + digitos.slice(3));
  } else if (digitos.length === 11 && digitos.startsWith('1')) {
    set.add('52' + digitos);
  }
  return [...set].map((d) => `${d}@s.whatsapp.net`);
}

// Resuelve el JID real de un número usando onWhatsApp (probando variantes MX).
export async function resolverJid(sock, numero) {
  for (const jid of candidatos(numero)) {
    try {
      const res = await sock.onWhatsApp(jid.replace('@s.whatsapp.net', ''));
      const hit = Array.isArray(res) ? res.find((r) => r && r.exists) : null;
      if (hit) return hit.jid || jid;
    } catch {
      // probar el siguiente candidato
    }
  }
  return null;
}

// Envía `contenido` a cada destinatario con pausas. Devuelve { total, ok, fallidos: [{numero, motivo}] }.
export async function enviarADestinatarios(sock, destinatarios, contenido, opciones = {}) {
  const {
    pausaMinSeg = 60,
    pausaMaxSeg = 120,
    descansoCada = 10,
    descansoMinSeg = 360,
    descansoMaxSeg = 600,
    dryRun = false,
    registrar = () => {},
    captions = null,
    resolver = null
  } = opciones;

  const resultados = { total: destinatarios.length, ok: 0, fallidos: [] };

  const pausar = async (i) => {
    if (i >= destinatarios.length - 1) return;
    if (descansoCada > 0 && (i + 1) % descansoCada === 0) {
      const descanso = dryRun ? 50 : aleatorioEntre(descansoMinSeg, descansoMaxSeg) * 1000;
      registrar(`⏸️ Descanso tras ${i + 1} envíos…`);
      await new Promise((r) => setTimeout(r, descanso));
    } else {
      const pausa = dryRun ? 30 : aleatorioEntre(pausaMinSeg, pausaMaxSeg) * 1000;
      await new Promise((r) => setTimeout(r, pausa));
    }
  };

  for (let i = 0; i < destinatarios.length; i++) {
    const entrada = String(destinatarios[i]);
    let numero = entrada;
    let etiqueta = entrada;
    let falloResolucion = null;

    if (resolver) {
      const r = resolver(entrada);
      if (!r.ok) falloResolucion = r.motivo;
      else {
        numero = r.numero;
        etiqueta = r.nombre ? `${r.nombre} (${r.numero})` : r.numero;
      }
    }

    if (falloResolucion) {
      resultados.fallidos.push({ numero: entrada, motivo: falloResolucion });
      registrar(`❌ ${i + 1}/${destinatarios.length} — ${entrada}: ${falloResolucion}`);
    } else {
      try {
        const jid = dryRun ? candidatos(numero)[0] : await resolverJid(sock, numero);
        if (!jid) {
          resultados.fallidos.push({ numero, motivo: 'No está en WhatsApp' });
          registrar(`⚠️ ${i + 1}/${destinatarios.length}: ${etiqueta} no está en WhatsApp`);
        } else {
          const contenidoEnvio = { ...contenido };
          if (captions && captions.length) contenidoEnvio.caption = captions[i % captions.length];
          if (!dryRun) {
            try { await sock.sendPresenceUpdate('composing', jid); } catch { /* opcional */ }
            await conTiempoLimite(sock.sendMessage(jid, contenidoEnvio), 120000, `Se agotó el tiempo al enviar a ${etiqueta}.`);
          }
          resultados.ok++;
          registrar(`✅ ${i + 1}/${destinatarios.length} enviado (${etiqueta})`);
        }
      } catch (e) {
        resultados.fallidos.push({ numero, motivo: e?.message || String(e) });
        registrar(`❌ ${i + 1}/${destinatarios.length} falló (${etiqueta}): ${e?.message || e}`);
      }
    }

    await pausar(i);
  }

  return resultados;
}

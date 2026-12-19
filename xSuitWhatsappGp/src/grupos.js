// grupos.js — Buscar un grupo por nombre (o por ID) entre los grupos donde participas
import { aviso } from './logs.js';

export function normalizarTexto(s) {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

function similitud(a, b) {
  const na = normalizarTexto(a);
  const nb = normalizarTexto(b);
  if (!na || !nb) return 0;
  return 1 - levenshtein(na, nb) / Math.max(na.length, nb.length);
}

export async function listarGrupos(sock) {
  const grupos = await sock.groupFetchAllParticipating();
  const lista = Object.values(grupos).map((g) => ({
    id: g.id,
    nombre: g.subject || '(sin nombre)',
    participantes: Array.isArray(g.participants) ? g.participants.length : 0
  }));
  // Orden alfabético para el panel (y donde se use esta lista)
  lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base', numeric: true }));
  return lista;
}

export async function buscarGrupo(sock, nombre, grupoId) {
  const grupos = await listarGrupos(sock);

  if (grupoId) {
    const buscado = String(grupoId).trim();
    const exacto = grupos.find((x) => x.id === buscado);
    if (exacto) return exacto;
    const coincidencias = grupos.filter((x) => x.id.startsWith(buscado));
    if (coincidencias.length === 1) return coincidencias[0];
    if (coincidencias.length > 1) {
      throw new Error(`El ID "${buscado}" coincide con varios grupos. Usa el ID completo:\n` + coincidencias.slice(0, 10).map((g) => `   • ${g.nombre} → ${g.id}`).join('\n'));
    }
    // A veces WhatsApp no devuelve todos los grupos en la lista; si tenemos el ID exacto, lo usamos igual.
    if (/^\d[\d-]{10,}@g\.us$/.test(buscado)) {
      aviso(`El grupo con ID ${buscado} no aparece en la lista de WhatsApp; se usará el ID directamente.`);
      return { id: buscado, nombre: '(grupo por ID)', participantes: null };
    }
    throw new Error(`No encontré ningún grupo con el ID "${buscado}". Revisa el ID (termina en @g.us) o vuelve a cargar la lista de grupos en el panel.`);
  }

  const buscado = normalizarTexto(nombre);
  if (!buscado) {
    throw new Error('No hay ningún grupo configurado. Elige uno en el panel o usa --grupo "Nombre del grupo".');
  }

  const exactos = grupos.filter((g) => normalizarTexto(g.nombre) === buscado);
  if (exactos.length === 1) return exactos[0];
  if (exactos.length > 1) {
    throw new Error(
      `Hay ${exactos.length} grupos con el nombre exacto "${nombre}". Usa el ID de uno de estos (en el panel o con --grupo-id):\n` +
      exactos.map((g) => `   • ${g.nombre} → ${g.id}`).join('\n')
    );
  }

  const parciales = grupos.filter((g) => normalizarTexto(g.nombre).includes(buscado));
  if (parciales.length === 1) return parciales[0];
  if (parciales.length > 1) {
    throw new Error(
      `Varios grupos coinciden con "${nombre}". Sé más específico o usa --grupo-id:\n` +
      parciales.slice(0, 10).map((g) => `   • ${g.nombre} → ${g.id}`).join('\n')
    );
  }

  const parecidos = grupos
    .map((g) => ({ ...g, score: similitud(buscado, g.nombre) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const sugerencias = parecidos.length
    ? '\nLos nombres más parecidos que encontré:\n' + parecidos.map((g) => `   • ${g.nombre} (ID: ${g.id})`).join('\n')
    : '\n(No encontré ningún grupo parecido; revisa que el número esté en ese grupo.)';

  throw new Error(`No encontré ningún grupo llamado "${nombre}".${sugerencias}`);
}

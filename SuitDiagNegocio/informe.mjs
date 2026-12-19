export const ESTILOS = `
.informe{--tinta:#1b1b1f;--suave:#5b5b66;--linea:#e3e3ea;--ok:#128a4a;--warn:#a86a00;--malo:#b3261e;color:var(--tinta);font:15px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.informe h1{font-size:1.6rem;margin:0 0 .25rem}
.informe h2{font-size:1.15rem;margin:2rem 0 .75rem;padding-bottom:.35rem;border-bottom:2px solid var(--linea)}
.informe h3{font-size:1rem;margin:.9rem 0 .35rem}
.informe p{margin:.35rem 0}
.informe .muted{color:var(--suave);font-size:.9rem}
.informe .bloque{border:1px solid var(--linea);border-radius:10px;padding:.9rem 1rem;margin:.75rem 0}
.informe .fila{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.informe .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin:.75rem 0}
.informe .cifra{border:1px solid var(--linea);border-radius:10px;padding:.6rem .8rem}
.informe .cifra b{display:block;font-size:1.35rem}
.informe .badge{display:inline-block;padding:.12rem .5rem;border-radius:999px;font-size:.78rem;font-weight:600;border:1px solid transparent}
.informe .badge.green{background:#e6f5ec;color:var(--ok);border-color:#b8e0c8}
.informe .badge.amber{background:#fdf1dc;color:var(--warn);border-color:#f0d9ac}
.informe .badge.red{background:#fbe6e4;color:var(--malo);border-color:#f0c2bd}
.informe .tbd{background:#fff6d6;border-bottom:1px dashed #cfae3b;padding:0 .15rem;border-radius:3px}
.informe ul{margin:.35rem 0 .35rem 1.1rem;padding:0}
.informe li{margin:.2rem 0}
.informe table{width:100%;border-collapse:collapse;font-size:.92rem;margin:.5rem 0}
.informe th,.informe td{text-align:left;padding:.4rem .5rem;border-bottom:1px solid var(--linea);vertical-align:top}
.informe .pie{margin-top:2rem;padding-top:.75rem;border-top:1px solid var(--linea);color:var(--suave);font-size:.82rem}
`;

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function dato(campo) {
  if (!campo) return '<span class="tbd">Por confirmar</span>';
  const valor = campo.valor ?? 'Por confirmar';
  if (campo.estado === 'confirmado') return esc(valor);
  const detalle = (campo.detalles || [])
    .map((d) => `${d.rol}: ${d.val}`)
    .join(' · ');
  return `<span class="tbd">${esc(valor)}</span>${detalle ? ` <span class="muted">(${esc(detalle)})</span>` : ''}`;
}

const fecha = (iso) =>
  new Date(iso).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });

export function renderInforme(payload, { empresa, generadoEn } = {}) {
  const nombre = empresa || payload.empresa || 'Empresa';
  const r = payload.resumen;
  const f1 = payload.fase1;
  const f2 = payload.fase2;
  const f3 = payload.fase3;
  const f4 = payload.fase4;

  const procesos = (f1?.procesos || [])
    .map(
      (p) => `
      <div class="bloque">
        <h3>${esc(p.area)}</h3>
        <p class="muted">Participan: ${esc((p.roles_participantes || []).join(', ') || 'sin respuesta')}</p>
        <p><strong>Flujo actual:</strong> ${(p.flujos_declarados || [])
          .map((f) => `${esc(f.rol)}: ${esc(f.texto)}`)
          .join(' · ')}</p>
        <p><strong>Herramientas:</strong> ${dato(p.herramientas)}</p>
        <p><strong>Volumen:</strong> ${dato(p.frecuencia_mes)} · <strong>Tiempo por unidad:</strong> ${dato(p.tiempo_min)}</p>
        <p><strong>Cuellos de botella:</strong> ${
          (p.puntos_dolor || []).length ? esc(p.puntos_dolor.join(' · ')) : '<span class="tbd">Por confirmar</span>'
        }</p>
      </div>`
    )
    .join('');

  const oportunidades = (f2?.oportunidades || [])
    .map(
      (o) => `
      <div class="bloque">
        <div class="fila">
          <h3>${esc(o.id)} · ${esc(o.titulo)}</h3>
          <span class="badge ${o.estado_dato === 'confirmado' ? 'green' : 'amber'}">${
            o.estado_dato === 'confirmado' ? 'Datos confirmados' : 'Por confirmar'
          }</span>
        </div>
        <p class="muted">${esc(o.area)} · ${esc(o.tipo)} · impacto ${esc(o.impacto)} · dificultad ${esc(o.dificultad)}</p>
        <p>${esc(o.descripcion)}</p>
        <p><strong>Proceso:</strong> ${esc(o.proceso_afectado)}</p>
        <p><strong>Ahorro estimado:</strong> ${
          o.estado_dato === 'confirmado' ? esc(o.ahorro_calculado) : `<span class="tbd">${esc(o.ahorro_calculado)}</span>`
        }</p>
      </div>`
    )
    .join('');

  const seguridad = Object.values(f3?.estado_seguridad || {})
    .map(
      (s) => `
      <tr>
        <td>${esc(s.label)}</td>
        <td>${dato(s)}</td>
        <td>${
          s.nivel === 'ok'
            ? '<span class="badge green">Cubierto</span>'
            : s.nivel === 'riesgo'
              ? '<span class="badge amber">Riesgo</span>'
              : s.nivel === 'critico'
                ? '<span class="badge red">Crítico</span>'
                : '<span class="badge amber">Por confirmar</span>'
        }</td>
      </tr>`
    )
    .join('');

  const veredictos = (f3?.evaluacion_oportunidades || [])
    .map(
      (v) => `
      <div class="bloque">
        <div class="fila">
          <h3>${esc(v.opp_id)} · ${esc(v.titulo)}</h3>
          <span class="badge ${esc(v.color)}">${esc(v.veredicto)}</span>
        </div>
        <p>${esc(v.motivo)}</p>
      </div>`
    )
    .join('');

  const meses = (f4?.meses || [])
    .map(
      (m) => `
      <div class="bloque">
        <h3>${esc(m.mes)} — ${esc(m.titulo)}</h3>
        <p class="muted">${esc(m.porque_orden)}</p>
        <p><strong>Qué se hace</strong></p>
        <ul>${(m.implementacion || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
        <p><strong>Resultado:</strong> ${esc(m.resultado)}</p>
        <p><strong>Necesitamos de ti</strong></p>
        <ul>${(m.requerimientos_cliente || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>`
    )
    .join('');

  return `
  <article class="informe">
    <h1>Diagnóstico Operativo y Plan de Acción</h1>
    <p class="muted">${esc(nombre)}${payload.sector ? ` · ${esc(payload.sector)}` : ''}${
      payload.empleados ? ` · ${esc(payload.empleados)} empleados` : ''
    }${generadoEn ? ` · generado el ${esc(fecha(generadoEn))}` : ''}</p>

    <div class="grid">
      <div class="cifra"><b>${r?.oportunidades_total ?? 0}</b>oportunidades</div>
      <div class="cifra"><b>${r?.aptas ?? 0}</b>aptas</div>
      <div class="cifra"><b>${r?.condicionadas ?? 0}</b>con condiciones</div>
      <div class="cifra"><b>${r?.no_propuestas ?? 0}</b>no propuestas</div>
      <div class="cifra"><b>${r?.horas_mes_confirmadas ?? 0} h</b>al mes confirmadas</div>
      <div class="cifra"><b>${r?.datos_por_confirmar ?? 0}</b>datos por confirmar</div>
    </div>
    ${
      r?.brechas_seguridad?.length
        ? `<p><strong>Brechas de seguridad abiertas:</strong> ${esc(r.brechas_seguridad.join(' · '))}</p>`
        : '<p><strong>Seguridad:</strong> sin brechas declaradas.</p>'
    }

    <h2>Fase 1 — Mapa de procesos actuales</h2>
    <p class="muted">Lo que se declaró en el cuestionario, área por área. Si dos roles no coinciden, el dato queda marcado para confirmar.</p>
    ${procesos}

    <h2>Fase 2 — Mejoras y oportunidades</h2>
    <p class="muted">Una oportunidad por área. Las horas salen de tu propio volumen y tiempo declarados; no se inventan cifras.</p>
    ${oportunidades}

    <h2>Fase 3 — Seguridad y viabilidad</h2>
    <table>
      <thead><tr><th>Control</th><th>Estado declarado</th><th>Semáforo</th></tr></thead>
      <tbody>${seguridad}</tbody>
    </table>
    <h3>Veredicto por oportunidad</h3>
    ${veredictos}

    <h2>Fase 4 — Roadmap de implementación</h2>
    ${meses}

    <p class="pie">Este diagnóstico se basa sólo en lo declarado en el cuestionario. Lo que aparece marcado como
    «por confirmar» no se asumió: se validará contigo antes de implementar. No incluye cotización ni ejecución.</p>
  </article>`;
}

export function correoInforme(payload, { empresa, generadoEn } = {}) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Diagnóstico — ${esc(empresa || payload.empresa)}</title><style>${ESTILOS}body{margin:0;padding:24px;background:#f6f6f8}.informe{max-width:760px;margin:0 auto;background:#fff;border:1px solid #e3e3ea;border-radius:12px;padding:24px}</style></head><body>${renderInforme(
    payload,
    { empresa, generadoEn }
  )}</body></html>`;
}

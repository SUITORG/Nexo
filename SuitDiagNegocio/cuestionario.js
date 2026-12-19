export const AREAS = [
  {
    key: 'marketing',
    label: 'Marketing y captación',
    intro: 'Desde que entre un contacto hasta que pasa a ventas.',
    fields: [
      { key: 'flujo', type: 'textarea', label: 'Flujo actual de captación', hint: 'Paso a paso y roles involucrados' },
      { key: 'herramientas', type: 'text', label: 'Herramientas utilizadas', placeholder: 'Web, WhatsApp Business, Excel' },
      { key: 'frecuencia_mes', type: 'number', label: 'Leads recibidos al mes' },
      { key: 'tiempo_min', type: 'number', label: 'Minutos por lead en clasificación' },
      { key: 'dolor', type: 'text', label: 'Principal cuello de botella' },
    ],
  },
  {
    key: 'ventas',
    label: 'Ventas y presupuestos',
    intro: 'Desde la visita o solicitud hasta el presupuesto enviado.',
    fields: [
      { key: 'flujo', type: 'textarea', label: 'Flujo actual de venta y cotización', hint: 'Paso a paso y roles involucrados' },
      { key: 'herramientas', type: 'text', label: 'Herramientas utilizadas', placeholder: 'Excel, Word, Correo' },
      { key: 'frecuencia_mes', type: 'number', label: 'Presupuestos elaborados al mes' },
      { key: 'tiempo_min', type: 'number', label: 'Minutos por presupuesto' },
      { key: 'dolor', type: 'text', label: 'Principal cuello de botella' },
    ],
  },
  {
    key: 'delivery',
    label: 'Delivery / ejecución',
    intro: 'Cómo se entrega el servicio o se ejecuta la obra.',
    fields: [
      { key: 'flujo', type: 'textarea', label: 'Flujo actual de entrega y ejecución', hint: 'Paso a paso y roles involucrados' },
      { key: 'herramientas', type: 'text', label: 'Herramientas utilizadas', placeholder: 'WhatsApp, Drive, partes en papel' },
      { key: 'frecuencia_mes', type: 'number', label: 'Proyectos o servicios activos al mes' },
      { key: 'tiempo_min', type: 'number', label: 'Minutos por semana en coordinación y reportes' },
      { key: 'dolor', type: 'text', label: 'Principal cuello de botella' },
    ],
  },
  {
    key: 'administracion',
    label: 'Administración y facturación',
    intro: 'Documentos, cobros y conciliación.',
    fields: [
      { key: 'flujo', type: 'textarea', label: 'Flujo administrativo y de cobros', hint: 'Paso a paso y roles involucrados' },
      { key: 'herramientas', type: 'text', label: 'Herramientas utilizadas', placeholder: 'Programa contable, Excel, archivo físico' },
      { key: 'frecuencia_mes', type: 'number', label: 'Facturas o albaranes procesados al mes' },
      { key: 'tiempo_min', type: 'number', label: 'Minutos por documento o conciliación' },
      { key: 'dolor', type: 'text', label: 'Principal cuello de botella' },
    ],
  },
];

export const AREA_POR_ROL = {
  marketing: ['marketing'],
  ventas: ['ventas'],
  operaciones: ['delivery'],
  administracion: ['administracion'],
  direccion: ['marketing', 'ventas', 'delivery', 'administracion'],
  admin: ['marketing', 'ventas', 'delivery', 'administracion'],
};

export const SEGURIDAD = [
  {
    key: 'passwords',
    label: '¿Cómo se gestionan las contraseñas?',
    opciones: [
      ['gestor_corporativo', 'Gestor de contraseñas corporativo'],
      ['navegador_o_excel', 'Guardadas en navegador o archivo'],
      ['compartidas_sin_control', 'Compartidas entre varios empleados'],
    ],
  },
  {
    key: 'mfa_2fa',
    label: '¿Hay doble factor (2FA) activo?',
    opciones: [
      ['si_todos', 'Sí, en todas las cuentas críticas'],
      ['parcial', 'Solo en bancos o algunas cuentas'],
      ['no', 'No se utiliza'],
    ],
  },
  {
    key: 'backups',
    label: 'Copias de seguridad',
    opciones: [
      ['automaticas_nube', 'Automáticas en la nube con historial'],
      ['manual_disco', 'Manuales en disco externo'],
      ['no_hay', 'No se realizan o se desconoce'],
    ],
  },
  {
    key: 'protocolo_bajas',
    label: 'Control de accesos al salir un empleado',
    opciones: [
      ['protocolo_inmediato', 'Protocolo inmediato de revocación'],
      ['informal', 'Se cambian claves cuando alguien se acuerda'],
      ['no_existe', 'No existe protocolo'],
    ],
  },
];

const TOTAL_CAMPOS = AREAS.length * 5 + SEGURIDAD.length;

function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function campo(areaKey, f, valor) {
  const nombre = `${areaKey}.${f.key}`;
  const v = valor === null || valor === undefined ? '' : valor;
  if (f.type === 'textarea') {
    return `<label>${esc(f.label)}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}
      <textarea name="${nombre}" rows="4">${esc(v)}</textarea></label>`;
  }
  return `<label>${esc(f.label)}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}
    <input type="${f.type}" name="${nombre}" value="${esc(v)}" placeholder="${esc(f.placeholder || '')}"${
      f.type === 'number' ? ' min="0" step="1"' : ''
    }></label>`;
}

export function areasVisibles(rol) {
  return AREA_POR_ROL[rol] || ['marketing', 'ventas', 'delivery', 'administracion'];
}

export function contarContestadas(respuestas) {
  const areas = respuestas?.areas || {};
  let n = 0;
  for (const area of AREAS) {
    const valores = areas[area.key] || {};
    n += area.fields.filter((f) => valores[f.key] !== null && valores[f.key] !== undefined && valores[f.key] !== '').length;
  }
  const seg = respuestas?.ciberseguridad || {};
  n += SEGURIDAD.filter((s) => seg[s.key]).length;
  return n;
}

export { TOTAL_CAMPOS };

function leer(form, areas, conSeguridad) {
  const respuestas = { areas: {}, ciberseguridad: {} };
  for (const area of areas) {
    const valores = {};
    for (const f of area.fields) {
      const raw = form.elements.namedItem(`${area.key}.${f.key}`)?.value ?? '';
      const limpio = String(raw).trim();
      if (f.type === 'number') {
        valores[f.key] = limpio === '' ? null : Number(limpio);
      } else {
        valores[f.key] = limpio || null;
      }
    }
    respuestas.areas[area.key] = valores;
  }
  if (conSeguridad) {
    for (const s of SEGURIDAD) {
      respuestas.ciberseguridad[s.key] = form.elements.namedItem(`seg.${s.key}`)?.value || null;
    }
  }
  return respuestas;
}

export function renderCuestionario(root, { member, company, respuestas, guardar, onDone }) {
  const areas = AREAS.filter((a) => areasVisibles(member.rol).includes(a.key));
  const conSeguridad = member.rol === 'admin' || member.rol === 'direccion';
  const previas = respuestas || { areas: {}, ciberseguridad: {} };

  root.innerHTML = `
    <section>
      <h1>Cuestionario</h1>
      <p class="lead">
        ${esc(company?.nombre || 'Tu empresa')} — respondes como
        <strong>${esc(member.rol)}</strong>. Se guarda solo; puedes cerrar y volver después.
      </p>
      <div class="notice">
        Nombra a las personas por su <strong>puesto</strong>, no por nombre. No incluyas clientes,
        teléfonos ni contraseñas.
      </div>
      <form data-form="cuestionario" novalidate>
        ${areas
          .map(
            (area) => `
          <div class="card">
            <h2>${esc(area.label)}</h2>
            <p class="muted" style="margin-top:0">${esc(area.intro)}</p>
            ${area.fields.map((f) => campo(area.key, f, (previas.areas?.[area.key] || {})[f.key])).join('')}
          </div>`
          )
          .join('')}
        ${
          conSeguridad
            ? `<div class="card">
                <h2>Ciberseguridad y accesos</h2>
                ${SEGURIDAD.map(
                  (s) => `<label>${esc(s.label)}
                    <select name="seg.${s.key}">
                      <option value="">-- Seleccionar --</option>
                      ${s.opciones
                        .map(
                          ([valor, texto]) =>
                            `<option value="${valor}"${
                              (previas.ciberseguridad?.[s.key] || '') === valor ? ' selected' : ''
                            }>${esc(texto)}</option>`
                        )
                        .join('')}
                    </select></label>`
                ).join('')}
              </div>`
            : ''
        }
        <div class="cta-row">
          <button type="submit" class="btn-primary">Guardar y marcar como completo</button>
          <span class="muted" data-estado style="align-self:center"></span>
        </div>
      </form>
    </section>`;

  const form = root.querySelector('[data-form="cuestionario"]');
  const estado = root.querySelector('[data-estado]');
  let timer = null;
  let ultimo = '';

  function snapshot() {
    return JSON.stringify(leer(form, areas, conSeguridad));
  }

  async function persistir(completo, silencioso = true) {
    const datos = leer(form, areas, conSeguridad);
    const firma = JSON.stringify(datos);
    if (firma === ultimo && !completo) return;
    ultimo = firma;
    if (!silencioso) estado.textContent = 'Guardando...';
    try {
      await guardar(datos, completo);
      estado.textContent = completo ? 'Respuestas completas' : 'Guardado';
    } catch (err) {
      estado.textContent = `No se pudo guardar: ${err.message}`;
    }
  }

  form.addEventListener('input', () => {
    estado.textContent = 'Guardando...';
    clearTimeout(timer);
    timer = setTimeout(() => persistir(false), 800);
  });

  form.addEventListener('change', () => {
    clearTimeout(timer);
    timer = setTimeout(() => persistir(false), 200);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const faltan = areas.filter((a) => {
      const f = leer(form, [a], false).areas[a.key];
      return !f.flujo || !f.dolor;
    });
    if (faltan.length) {
      estado.textContent = `Falta el flujo o el cuello de botella en: ${faltan.map((a) => a.label).join(', ')}`;
      return;
    }
    await persistir(true, false);
    clearTimeout(timer);
    onDone?.();
  });

  return { persistir };
}

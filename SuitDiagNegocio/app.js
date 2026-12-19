import { getSupabase } from '/SuitAcceso/supabase.js';
import { signOut, onAuthChange, getSession } from '/SuitAcceso/authService.js';
import { currentUser } from '/SuitAcceso/guards.js';
import { renderLogin } from '/SuitAcceso/loginView.js';
import { renderCuestionario, contarContestadas, TOTAL_CAMPOS, AREAS, areasVisibles } from './cuestionario.js';
import { renderInforme, ESTILOS } from './informe.mjs';

const app = document.getElementById('app');
const navEntrar = document.querySelector('[data-nav="entrar"]');
const navPanel = document.querySelector('[data-nav="panel"]');
const navLeads = document.querySelector('[data-nav="leads"]');
const btnLogout = document.querySelector('[data-logout]');

let user = null;

function syncChrome() {
  const logged = Boolean(user);
  if (navEntrar) navEntrar.hidden = logged;
  if (navPanel) navPanel.hidden = !logged;
  if (navLeads) navLeads.hidden = !logged;
  if (btnLogout) btnLogout.hidden = !logged;
}

function go(hash) {
  if (window.location.hash === hash) {
    router();
    return;
  }
  window.location.hash = hash;
}

function hello(u) {
  return u?.user_metadata?.nombre || (u?.email ? u.email.split('@')[0] : '') || 'tu cuenta';
}

async function api(path, body, method) {
  const session = await getSession();
  const res = await fetch(path, {
    method: method || (body === undefined ? 'GET' : 'POST'),
    headers: {
      'Content-Type': 'application/json',
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'No se pudo completar la operación');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function viewLanding() {
  app.innerHTML = `
    <section>
      <h1>Ordena tu operación antes de automatizarla</h1>
      <p class="lead">
        Un diagnóstico estructurado de tus cuatro áreas críticas —marketing, ventas,
        entrega y administración— con mapa de procesos, oportunidades priorizadas,
        revisión de seguridad y un plan a tres meses.
      </p>
      <div class="grid-2">
        <div class="card">
          <h2>Qué recibes</h2>
          <p class="muted" style="margin:0">
            Mapa de procesos por rol, oportunidades con ahorro estimado,
            estado de ciberseguridad y roadmap por impacto y riesgo.
          </p>
        </div>
        <div class="card">
          <h2>Cómo funciona</h2>
          <p class="muted" style="margin:0">
            Cada rol de tu empresa responde su parte. El sistema contrasta
            respuestas y marca como <em>por confirmar</em> lo que no coincide.
          </p>
        </div>
      </div>
      <div class="cta-row">
        <button type="button" class="btn-primary" data-cta>${user ? 'Ir a mi empresa' : 'Empezar diagnóstico'}</button>
      </div>
      <div class="card" style="margin-top:1.5rem">
        <h2>¿Prefieres que te contactemos?</h2>
        <p class="muted" style="margin-top:0">Déjanos tus datos y te escribimos para agendar el diagnóstico. No compartimos tu información.</p>
        <form data-lead style="display:grid;gap:.7rem;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
          <label><span>Tu nombre</span><input name="nombre" required></label>
          <label><span>Empresa</span><input name="empresa" required></label>
          <label><span>Correo</span><input name="email" type="email" required></label>
          <label><span>Teléfono (opcional)</span><input name="telefono"></label>
          <label><span>Sector / giro</span><input name="sector"></label>
          <label><span>Empleados</span>
            <select name="empleados">
              <option value="">—</option>
              <option value="1-5">1 a 5</option>
              <option value="6-15">6 a 15</option>
              <option value="16-50">16 a 50</option>
              <option value="51+">51 o más</option>
            </select>
          </label>
          <label style="grid-column:1/-1"><span>¿Qué te gustaría ordenar? (opcional)</span><textarea name="mensaje" rows="3"></textarea></label>
          <div style="grid-column:1/-1;display:flex;gap:.75rem;align-items:center;flex-wrap:wrap">
            <button type="submit" class="btn-primary">Solicitar diagnóstico</button>
            <span class="muted" data-lead-estado></span>
          </div>
        </form>
      </div>
    </section>`;
  app.querySelector('[data-cta]').addEventListener('click', () => go(user ? '#/panel' : '#/entrar'));

  const formLead = app.querySelector('[data-lead]');
  formLead?.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const estado = formLead.querySelector('[data-lead-estado]');
    const boton = formLead.querySelector('button[type="submit"]');
    const datos = Object.fromEntries(new FormData(formLead).entries());
    boton.disabled = true;
    boton.textContent = 'Enviando...';
    try {
      await api('/api/leads', datos);
      formLead.innerHTML = '<p style="grid-column:1/-1"><strong>Listo.</strong> Recibimos tu solicitud y te escribimos al correo que dejaste.</p>';
    } catch (err) {
      estado.textContent = err.message;
      boton.disabled = false;
      boton.textContent = 'Solicitar diagnóstico';
    }
  });
}

function viewEntrar() {
  app.innerHTML = '';
  const holder = document.createElement('div');
  app.appendChild(holder);
  const pie = document.createElement('p');
  pie.className = 'muted';
  pie.style.textAlign = 'center';
  pie.style.marginTop = '1rem';
  pie.innerHTML = '¿Te invitaron a una empresa? <a href="#/unirse">Tengo un código</a>';
  app.appendChild(pie);

  renderLogin(holder, {
    onSuccess: async () => {
      user = await currentUser();
      syncChrome();
      const pendiente = sessionStorage.getItem('dn_pending');
      sessionStorage.removeItem('dn_pending');
      go(pendiente || '#/panel');
    },
  });
}

function viewReset() {
  app.innerHTML = '';
  const holder = document.createElement('div');
  app.appendChild(holder);
  renderLogin(holder, { modo: 'reset-password' });
}

async function cargarEmpresa() {
  const sb = getSupabase();
  const { data, error } = await sb
    .from('dn_members')
    .select('id, rol, company_id, dn_companies ( id, nombre, sector, empleados, codigo_invitacion )')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

function selectorEmpresa() {
  app.innerHTML = `
    <section>
      <h1>Tu empresa</h1>
      <p class="lead">Aún no hay una empresa asociada a <strong>${hello(user)}</strong>.</p>
      <div class="card">
        <h2>Crear una empresa</h2>
        <form data-form="empresa">
          <label>Nombre de la empresa<input type="text" name="nombre" required></label>
          <label>Sector / giro<input type="text" name="sector" placeholder="Reformas, restaurantes, servicios..."></label>
          <label>Empleados
            <select name="empleados">
              <option value="1-5">1 a 5</option>
              <option value="6-15">6 a 15</option>
              <option value="16-50">16 a 50</option>
              <option value="51+">51 o más</option>
            </select>
          </label>
          <button type="submit" class="btn-primary">Crear empresa</button>
          <p class="acceso-msg" data-msg></p>
        </form>
      </div>
      <div class="card">
        <h2>Unirme con un código</h2>
        <p class="muted" style="margin-top:0">Si alguien de tu empresa ya creó el espacio, usa su código de 6 caracteres.</p>
        <button type="button" class="btn-google" data-ir-unirse>Ir a unirme</button>
      </div>
    </section>`;

  const form = app.querySelector('[data-form="empresa"]');
  const msg = app.querySelector('[data-msg]');
  app.querySelector('[data-ir-unirse]').addEventListener('click', () => go('#/unirse'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    msg.textContent = 'Creando...';
    msg.dataset.tipo = 'ok';
    try {
      await api('/api/company', {
        nombre: String(fd.get('nombre') || '').trim(),
        sector: String(fd.get('sector') || '').trim(),
        empleados: String(fd.get('empleados') || ''),
      });
      go('#/panel');
    } catch (err) {
      msg.textContent = err.message;
      msg.dataset.tipo = 'error';
    }
  });
}

function viewUnirse() {
  app.innerHTML = `
    <section>
      <h1>Unirme a una empresa</h1>
      <p class="lead">Pide el código de 6 caracteres a quien creó el espacio.</p>
      <form class="card" data-form="unirse">
        <label>Código de invitación<input type="text" name="codigo" maxlength="6" autocomplete="off" required
          style="text-transform:uppercase;letter-spacing:.25em;font-family:ui-monospace,monospace;font-size:1.25rem"></label>
        <label>Tu rol en la empresa
          <select name="rol" required>
            <option value="">-- Seleccionar --</option>
            <option value="direccion">Dirección</option>
            <option value="operaciones">Operaciones / ejecución</option>
            <option value="marketing">Marketing</option>
            <option value="ventas">Ventas</option>
            <option value="administracion">Administración</option>
          </select>
        </label>
        <button type="submit" class="btn-primary">Unirme</button>
        <p class="acceso-msg" data-msg></p>
      </form>
    </section>`;

  const form = app.querySelector('[data-form="unirse"]');
  const msg = app.querySelector('[data-msg]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    msg.textContent = 'Buscando empresa...';
    msg.dataset.tipo = 'ok';
    try {
      await api('/api/join', {
        codigo: String(fd.get('codigo') || '').trim(),
        rol: String(fd.get('rol') || ''),
      });
      go('#/panel');
    } catch (err) {
      if (err.status === 409) {
        go('#/panel');
        return;
      }
      msg.textContent = err.message;
      msg.dataset.tipo = 'error';
    }
  });
}

function filaMiembro(m) {
  const pct = Math.round((m.contestadas / TOTAL_CAMPOS) * 100);
  const estado = m.completo ? '<span style="color:var(--ok);font-weight:600">Completo</span>' : `${pct}%`;
  return `<tr>
    <td>${m.nombre || '—'}</td>
    <td>${m.rol}</td>
    <td>${m.contestadas}/${TOTAL_CAMPOS}</td>
    <td>${estado}</td>
  </tr>`;
}

async function viewPanel() {
  app.innerHTML = '<p class="muted">Cargando tu empresa...</p>';
  let member = null;
  try {
    member = await cargarEmpresa();
  } catch (err) {
    app.innerHTML = `<div class="notice">No se pudo leer tu empresa: ${err.message}</div>`;
    return;
  }

  if (!member) {
    selectorEmpresa();
    return;
  }

  const co = member.dn_companies || {};

  let equipo = null;
  if (member.rol === 'admin' || member.rol === 'direccion') {
    try {
      equipo = await api('/api/company/members');
    } catch {
      equipo = null;
    }
  }

  const sb = getSupabase();
  const { data: respuestas } = await sb
    .from('dn_answers')
    .select('respuestas, completo')
    .eq('member_id', member.id)
    .maybeSingle();

  const mias = respuestas?.respuestas || null;
  const contestadas = mias ? contarContestadas(mias) : 0;
  const pct = Math.round((contestadas / TOTAL_CAMPOS) * 100);
  const areasDeRol = areasVisibles(member.rol)
    .map((k) => AREAS.find((a) => a.key === k)?.label)
    .filter(Boolean);

  let tieneInforme = false;
  if (member.rol === 'admin' || member.rol === 'direccion') {
    const { count } = await getSupabase()
      .from('dn_reports')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', member.company_id);
    tieneInforme = Boolean(count);
  }

  app.innerHTML = `
    <section>
      <h1>${co.nombre || 'Mi empresa'}</h1>
      <p class="lead">${hello(user)} · ${member.rol}</p>
      <div class="card">
        <dl class="kv">
          <dt>Empresa</dt><dd>${co.id || '—'}</dd>
          <dt>Sector</dt><dd>${co.sector || 'Sin definir'}</dd>
          <dt>Empleados</dt><dd>${co.empleados || 'Sin definir'}</dd>
        </dl>
      </div>
      <div class="card">
        <h2>Tu cuestionario</h2>
        <p class="muted" style="margin-top:0">${areasDeRol.join(' · ')}</p>
        <p style="margin:0 0 1rem">${contestadas} de ${TOTAL_CAMPOS} respuestas · ${pct}%</p>
        <button type="button" class="btn-primary" data-cuestionario>${
          respuestas ? 'Continuar cuestionario' : 'Responder cuestionario'
        }</button>
      </div>
      <div class="card">
        <h2>Código de invitación</h2>
        <p class="muted" style="margin-top:0">Compártelo con las personas que responderán el cuestionario de su área.</p>
        <div style="display:flex;align-items:center;gap:.75rem;flex-wrap:wrap">
          <span class="code" data-codigo>${co.codigo_invitacion || '—'}</span>
          <button type="button" class="btn-link" data-copiar>Copiar</button>
        </div>
      </div>
      ${
        equipo
          ? `<div class="card">
              <h2>Informe</h2>
              <p class="muted" style="margin-top:0">Genera el diagnóstico a partir de las respuestas del equipo.</p>
              <button type="button" class="btn-primary" data-informe>${
                tieneInforme ? 'Regenerar informe' : 'Generar informe'
              }</button>
              <a class="btn-link" data-ver-informe href="#/informe" ${tieneInforme ? '' : 'hidden'} style="margin-left:.75rem">Ver informe</a>
              <p class="muted" data-informe-estado hidden></p>
            </div>
            <div class="card">
              <h2>Equipo</h2>
              <table class="tabla">
                <thead><tr><th>Quién</th><th>Rol</th><th>Respuestas</th><th>Estado</th></tr></thead>
                <tbody>${equipo.members.map(filaMiembro).join('')}</tbody>
              </table>
            </div>`
          : ''
      }
    </section>`;

  app.querySelector('[data-cuestionario]').addEventListener('click', () => go('#/cuestionario'));
  app.querySelector('[data-informe]')?.addEventListener('click', async (evento) => {
    const boton = evento.currentTarget;
    const estado = app.querySelector('[data-informe-estado]');
    boton.disabled = true;
    boton.textContent = 'Generando...';
    try {
      const { report, resumen } = await api('/api/company/report', {});
      estado.hidden = false;
      estado.textContent = `Informe ${report.id} v${report.version}: ${resumen.oportunidades_total} oportunidades · ${resumen.horas_mes_confirmadas} h/mes confirmadas · ${resumen.datos_por_confirmar} por confirmar.`;
      boton.textContent = 'Regenerar informe';
      const enlace = app.querySelector('[data-ver-informe]');
      if (enlace) enlace.hidden = false;
    } catch (err) {
      estado.hidden = false;
      estado.textContent = err.message;
      boton.textContent = 'Generar informe';
    } finally {
      boton.disabled = false;
    }
  });
  app.querySelector('[data-copiar]')?.addEventListener('click', async () => {
    const codigo = co.codigo_invitacion || '';
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(codigo);
      app.querySelector('[data-copiar]').textContent = 'Copiado';
    } catch {
      window.prompt('Copia el código:', codigo);
    }
  });
}

async function viewCuestionario() {
  app.innerHTML = '<p class="muted">Cargando...</p>';
  let member = null;
  try {
    member = await cargarEmpresa();
  } catch (err) {
    app.innerHTML = `<div class="notice">No se pudo cargar: ${err.message}</div>`;
    return;
  }
  if (!member) {
    go('#/panel');
    return;
  }

  const sb = getSupabase();
  const { data: previas } = await sb
    .from('dn_answers')
    .select('respuestas')
    .eq('member_id', member.id)
    .maybeSingle();

  renderCuestionario(app, {
    member,
    company: member.dn_companies || {},
    respuestas: previas?.respuestas || null,
    guardar: async (respuestas, completo) => {
      const { error } = await sb.from('dn_answers').upsert(
        {
          company_id: member.company_id,
          member_id: member.id,
          respuestas,
          completo,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'member_id' }
      );
      if (error) throw error;
    },
    onDone: () => go('#/panel'),
  });
}

async function viewInforme() {
  app.innerHTML = '<p class="muted">Cargando informe...</p>';
  let member = null;
  try {
    member = await cargarEmpresa();
  } catch (err) {
    app.innerHTML = `<div class="notice">No se pudo cargar: ${err.message}</div>`;
    return;
  }
  if (!member) {
    go('#/panel');
    return;
  }

  const sb = getSupabase();
  const { data: report, error } = await sb
    .from('dn_reports')
    .select('id, version, payload, estado, created_at')
    .eq('company_id', member.company_id)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    app.innerHTML = `<div class="notice">No se pudo leer el informe: ${error.message}</div>`;
    return;
  }
  if (!report) {
    app.innerHTML = `
      <section>
        <h1>Informe</h1>
        <div class="notice">Todavía no se ha generado el informe. Ve al panel y elige «Generar informe».</div>
        <p><a class="btn-link" href="#/panel">Volver al panel</a></p>
      </section>`;
    return;
  }

  const co = member.dn_companies || {};
  const puedeEnviar = member.rol === 'admin' || member.rol === 'direccion';

  app.innerHTML = `
    <style>${ESTILOS}</style>
    <section>
      <p class="muted" style="margin:0 0 .5rem">${report.id} · versión ${report.version} · estado ${report.estado}</p>
      ${renderInforme(report.payload, { empresa: co.nombre, generadoEn: report.created_at })}
      ${
        puedeEnviar
          ? `<div class="card" style="margin-top:1.5rem">
              <h2>Enviar por correo</h2>
              <p class="muted" style="margin-top:0">Se envía tal como lo ves arriba.</p>
              <div style="display:flex;gap:.6rem;flex-wrap:wrap;align-items:flex-end">
                <label style="flex:1 1 240px">
                  <span>Destino</span>
                  <input type="email" data-destino value="${user?.email || ''}" />
                </label>
                <button type="button" class="btn-primary" data-enviar>Enviar</button>
                <button type="button" class="btn-link" data-imprimir>Imprimir / PDF</button>
              </div>
              <p class="muted" data-envio-estado hidden></p>
            </div>`
          : ''
      }
      <p style="margin-top:1.5rem"><a class="btn-link" href="#/panel">Volver al panel</a></p>
    </section>`;

  app.querySelector('[data-imprimir]')?.addEventListener('click', () => window.print());
  app.querySelector('[data-enviar]')?.addEventListener('click', async (evento) => {
    const boton = evento.currentTarget;
    const estado = app.querySelector('[data-envio-estado]');
    const destino = app.querySelector('[data-destino]').value.trim();
    boton.disabled = true;
    boton.textContent = 'Enviando...';
    try {
      const { delivery } = await api(`/api/company/report/${report.id}/send`, { email: destino });
      estado.hidden = false;
      estado.textContent = `Enviado a ${delivery.to_email}`;
      boton.textContent = 'Enviar de nuevo';
    } catch (err) {
      estado.hidden = false;
      estado.textContent = err.message;
      boton.textContent = 'Enviar';
    } finally {
      boton.disabled = false;
    }
  });
}

const ETIQUETAS_LEAD = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  en_proceso: 'En proceso',
  informe_enviado: 'Informe enviado',
  cerrado: 'Cerrado',
  descartado: 'Descartado',
};

function filaLead(lead) {
  const fecha = new Date(lead.created_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
  const opciones = Object.entries(ETIQUETAS_LEAD)
    .map(([clave, etiqueta]) => `<option value="${clave}" ${lead.estado === clave ? 'selected' : ''}>${etiqueta}</option>`)
    .join('');
  return `
    <tr data-lead="${lead.id}">
      <td>${fecha}</td>
      <td>
        <strong>${lead.empresa}</strong><br>
        <span class="muted">${lead.nombre} · ${lead.email}${lead.telefono ? ` · ${lead.telefono}` : ''}</span>
      </td>
      <td>${lead.sector || '—'}<br><span class="muted">${lead.empleados || 'sin dato'} empleados</span></td>
      <td><select data-estado>${opciones}</select></td>
      <td>${
        lead.company_id
          ? `<span class="code">${lead.company_id}</span>`
          : '<button type="button" class="btn-link" data-convertir>Convertir</button>'
      }</td>
    </tr>`;
}

async function viewLeads() {
  app.innerHTML = '<p class="muted">Cargando solicitudes...</p>';
  let lista = null;
  try {
    lista = await api('/api/leads');
  } catch (err) {
    app.innerHTML = `
      <section>
        <h1>Solicitudes</h1>
        <div class="notice">${err.message}</div>
        <p><a class="btn-link" href="#/panel">Volver al panel</a></p>
      </section>`;
    return;
  }

  const leads = lista.leads || [];
  app.innerHTML = `
    <section>
      <h1>Solicitudes de diagnóstico</h1>
      <p class="lead">${leads.length} ${leads.length === 1 ? 'solicitud' : 'solicitudes'} · cambia el estado o conviértela en empresa para enviar el código de acceso.</p>
      ${
        leads.length
          ? `<table class="tabla">
              <thead><tr><th>Fecha</th><th>Empresa y contacto</th><th>Sector</th><th>Estado</th><th>Acción</th></tr></thead>
              <tbody>${leads.map(filaLead).join('')}</tbody>
            </table>`
          : '<div class="notice">Todavía no hay solicitudes.</div>'
      }
      <p style="margin-top:1.5rem"><a class="btn-link" href="#/panel">Volver al panel</a></p>
      <p class="muted" data-lead-msg hidden></p>
    </section>`;

  const msg = app.querySelector('[data-lead-msg]');

  app.querySelectorAll('[data-estado]').forEach((select) => {
    select.addEventListener('change', async () => {
      const fila = select.closest('[data-lead]');
      try {
        await api(`/api/leads/${fila.dataset.lead}`, { estado: select.value }, 'PATCH');
        msg.hidden = true;
      } catch (err) {
        msg.hidden = false;
        msg.textContent = err.message;
      }
    });
  });

  app.querySelectorAll('[data-convertir]').forEach((boton) => {
    boton.addEventListener('click', async () => {
      const fila = boton.closest('[data-lead]');
      boton.disabled = true;
      boton.textContent = 'Convirtiendo...';
      try {
        const { company } = await api(`/api/leads/${fila.dataset.lead}/convert`, {});
        fila.querySelector('td:last-child').innerHTML = `<span class="code">${company.id}</span>`;
        const estado = fila.querySelector('[data-estado]');
        estado.value = 'en_proceso';
        msg.hidden = false;
        msg.textContent = `Empresa ${company.id} creada. Código de invitación: ${company.codigo_invitacion}`;
      } catch (err) {
        msg.hidden = false;
        msg.textContent = err.message;
        boton.disabled = false;
        boton.textContent = 'Convertir';
      }
    });
  });
}

const routes = {
  '': viewLanding,
  '#/': viewLanding,
  '#/entrar': viewEntrar,
  '#/reset': viewReset,
  '#/panel': viewPanel,
  '#/unirse': viewUnirse,
  '#/cuestionario': viewCuestionario,
  '#/informe': viewInforme,
  '#/leads': viewLeads,
};

async function router() {
  if (!user && ['#/panel', '#/cuestionario', '#/unirse', '#/informe', '#/leads'].includes(window.location.hash)) {
    sessionStorage.setItem('dn_pending', window.location.hash);
    go('#/entrar');
    return;
  }
  const view = routes[window.location.hash] || viewLanding;
  view();
}

async function boot() {
  try {
    user = await currentUser();
  } catch {
    user = null;
  }
  syncChrome();

  const hash = window.location.hash;
  if (hash.includes('type=recovery') || hash.includes('access_token')) {
    go('#/reset');
  } else if (!hash) {
    go('#/');
  } else {
    await router();
  }

  onAuthChange(async (_event, session) => {
    user = session?.user || null;
    syncChrome();
    await router();
  });

  window.addEventListener('hashchange', router);

  btnLogout?.addEventListener('click', async () => {
    await signOut();
    user = null;
    syncChrome();
    go('#/');
  });
}

boot();

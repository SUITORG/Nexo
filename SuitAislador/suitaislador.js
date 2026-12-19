'use strict';

const STORAGE_KEY = 'suitaislador.v1';
const MAX_STEPS = 14;

const STEP_DEFS = [
  { n: 1, title: 'Inventariar tablas, Auth, Storage, Realtime, funciones y webhooks' },
  { n: 2, title: 'Identificar secretos por nombre y dependencias externas' },
  { n: 3, title: 'Declarar el Supabase actual como TEST/SANDBOX' },
  { n: 4, title: 'Crear un respaldo verificable antes de copiar datos' },
  { n: 5, title: 'Crear el proyecto Supabase de PRODUCCIÓN' },
  { n: 6, title: 'Migrar solo el esquema y los datos del proyecto' },
  { n: 7, title: 'Separar Auth, Storage, Realtime y RLS de PROD' },
  { n: 8, title: 'Crear perfiles de entorno TEST y PROD' },
  { n: 9, title: 'Rotar claves y actualizar solo el entorno PROD' },
  { n: 10, title: 'Reconfigurar Stripe, webhooks y redirects de PROD' },
  { n: 11, title: 'Verificar que TEST siga funcionando con su base actual' },
  { n: 12, title: 'Probar aislamiento, login, lectura/escritura y rollback de PROD' },
  { n: 13, title: 'Cambiar solo la configuración de PROD; no la de TEST', cutoverTitle: 'Hacer el corte de tráfico a PROD' },
  { n: 14, title: 'Documentar la matriz de entornos y conservar el sandbox', cutoverTitle: 'Archivar la base anterior y actualizar el registro' }
];

const STATUS_LABEL = {
  pendiente: 'Pendiente',
  'en-curso': 'En curso',
  hecho: 'Hecho',
  bloqueado: 'Bloqueado'
};

const MODE_LABEL = {
  parallel: 'Entornos paralelos',
  cutover: 'Corte explícito'
};

const seedProject = {
  id: 'suit-servihogar',
  name: 'SuitServiHogar',
  mode: 'parallel',
  status: 'planeado',
  source: 'Supabase compartido actual',
  target: 'Nuevo Supabase dedicado (por definir)',
  owner: 'Joel',
  notes: 'Mantener el proyecto actual como TEST/SANDBOX. PROD tendrá su propio Supabase, Auth, Storage y secretos.',
  createdAt: '2026-11-24T17:00:00.000Z',
  steps: {}
};

let state = loadState();
let selectedId = state.projects[0] ? state.projects[0].id : null;
let saveTimer = null;
let hintTimer = null;

const $ = (id) => document.getElementById(id);
const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function uid(name) {
  return String(name || 'sistema').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + Date.now().toString(36);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.projects)) return { version: 1, projects: parsed.projects.map(normalizeProject) };
    }
  } catch (e) {}
  return { version: 1, projects: [normalizeProject(seedProject)] };
}

function normalizeProject(project) {
  const p = Object.assign({}, project);
  p.id = p.id || uid(p.name);
  p.name = p.name || 'Sistema sin nombre';
  p.mode = p.mode === 'cutover' ? 'cutover' : 'parallel';
  p.status = ['planeado', 'en-curso', 'validado', 'bloqueado'].includes(p.status) ? p.status : 'planeado';
  p.source = p.source || '';
  p.target = p.target || '';
  p.owner = p.owner || '';
  p.notes = p.notes || '';
  p.createdAt = p.createdAt || new Date().toISOString();
  p.steps = p.steps && typeof p.steps === 'object' ? p.steps : {};
  return p;
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  showSaveHint('Guardado');
}

function showSaveHint(text) {
  const el = $('saveHint');
  if (!el) return;
  el.textContent = text;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { el.textContent = 'Se guarda en este navegador.'; }, 1800);
}

function selectedProject() {
  return state.projects.find((p) => p.id === selectedId) || null;
}

function stepStatus(project, n) {
  const value = project.steps[String(n)];
  return value && STATUS_LABEL[value.status] ? value.status : 'pendiente';
}

function setStepStatus(project, n, status) {
  project.steps[String(n)] = { status: status };
  project.updatedAt = new Date().toISOString();
}

function stepsFor(project) {
  return STEP_DEFS.map((step) => ({
    n: step.n,
    title: project.mode === 'cutover' && step.cutoverTitle ? step.cutoverTitle : step.title
  }));
}

function completion(project) {
  return stepsFor(project).filter((step) => stepStatus(project, step.n) === 'hecho').length;
}

function blockedCount(project) {
  return stepsFor(project).filter((step) => stepStatus(project, step.n) === 'bloqueado').length;
}

function nextStep(project) {
  const steps = stepsFor(project);
  const blocked = steps.find((step) => stepStatus(project, step.n) === 'bloqueado');
  if (blocked) return { step: blocked, blocked: true };
  const pending = steps.find((step) => stepStatus(project, step.n) !== 'hecho');
  return pending ? { step: pending, blocked: false } : null;
}

function formatDate(iso) {
  if (!iso) return 'Sin fecha';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'Sin fecha';
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

function statusLabel(status) {
  return { planeado: 'Planeado', 'en-curso': 'En curso', validado: 'Validado', bloqueado: 'Bloqueado' }[status] || status;
}

function renderList() {
  const query = ($('searchInput').value || '').trim().toLowerCase();
  const projects = state.projects.filter((p) => !query || p.name.toLowerCase().includes(query));
  $('projectCount').textContent = String(state.projects.length);
  $('projectList').innerHTML = projects.length ? projects.map((p) => {
    const done = completion(p);
    const pct = Math.round((done / MAX_STEPS) * 100);
    return `<button class="project-item ${p.id === selectedId ? 'active' : ''}" type="button" data-id="${esc(p.id)}">
      <span class="pi-name">${esc(p.name)}</span>
      <span class="pi-meta"><span>${MODE_LABEL[p.mode]}</span><span>${done}/${MAX_STEPS}</span></span>
      <span class="pi-bar"><i style="width:${pct}%"></i></span>
    </button>`;
  }).join('') : '<div class="side-foot"><span>No hay coincidencias.</span></div>';
  Array.from(document.querySelectorAll('[data-id]')).forEach((button) => {
    button.addEventListener('click', () => {
      selectedId = button.getAttribute('data-id');
      renderAll();
    });
  });
}

function renderProject() {
  const p = selectedProject();
  const view = $('projectView');
  const empty = $('emptyState');
  if (!p) {
    view.hidden = true;
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  view.hidden = false;
  $('projectTitle').textContent = p.name;
  $('projectSub').textContent = p.owner ? `Responsable: ${p.owner}` : 'Sin responsable asignado';
  $('projectMode').textContent = MODE_LABEL[p.mode];
  $('projectStatus').textContent = statusLabel(p.status);
  $('projectStatus').className = 'pill status ' + p.status;

  const done = completion(p);
  const pct = Math.round((done / MAX_STEPS) * 100);
  $('kpiProgress').textContent = pct + '%';
  $('kpiSteps').textContent = `${done} / ${MAX_STEPS} pasos`;
  $('kpiMode').textContent = p.mode === 'parallel' ? 'Paralelo' : 'Corte';
  $('kpiBlockers').textContent = String(blockedCount(p));
  $('kpiOwner').textContent = p.owner || '—';
  $('roadmapProgress').textContent = `${done} / ${MAX_STEPS}`;
  $('progressBar').style.width = pct + '%';
  $('sourceValue').textContent = p.source || 'Por definir';
  $('targetValue').textContent = p.target || 'Por definir';
  $('createdValue').textContent = formatDate(p.createdAt);

  const next = nextStep(p);
  if (!next) {
    $('nextTitle').textContent = 'Roadmap completo';
    $('nextDesc').textContent = 'PROD está validado. Mantén el sandbox y registra la matriz de entornos.';
  } else if (next.blocked) {
    $('nextTitle').textContent = 'Revisar bloqueo';
    $('nextDesc').textContent = next.step.title;
  } else {
    $('nextTitle').textContent = 'Paso ' + next.step.n;
    $('nextDesc').textContent = next.step.title;
  }

  $('roadmapList').innerHTML = stepsFor(p).map((step) => {
    const status = stepStatus(p, step.n);
    const isDone = status === 'hecho';
    return `<div class="step-row ${isDone ? 'done' : ''}">
      <input type="checkbox" data-step-check="${step.n}" ${isDone ? 'checked' : ''} aria-label="Marcar paso ${step.n} como hecho">
      <span class="step-n">${String(step.n).padStart(2, '0')}</span>
      <span class="step-title">${esc(step.title)}</span>
      <select class="step-state st-${status}" data-step-status="${step.n}" aria-label="Estado del paso ${step.n}">
        ${Object.keys(STATUS_LABEL).map((key) => `<option value="${key}" ${key === status ? 'selected' : ''}>${STATUS_LABEL[key]}</option>`).join('')}
      </select>
    </div>`;
  }).join('');

  $('notesInput').value = p.notes || '';

  $('roadmapList').querySelectorAll('[data-step-check]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const n = checkbox.getAttribute('data-step-check');
      setStepStatus(p, n, checkbox.checked ? 'hecho' : 'pendiente');
      saveState();
      renderAll();
    });
  });
  $('roadmapList').querySelectorAll('[data-step-status]').forEach((select) => {
    select.addEventListener('change', () => {
      const n = select.getAttribute('data-step-status');
      setStepStatus(p, n, select.value);
      saveState();
      renderAll();
    });
  });
}

function renderAll() {
  renderList();
  renderProject();
}

function openDialog(project) {
  const p = project || {
    id: '', name: '', mode: 'parallel', status: 'planeado', source: '', target: '', owner: '', notes: ''
  };
  $('dialogTitle').textContent = project ? 'Editar sistema' : 'Nuevo sistema';
  $('fieldId').value = p.id || '';
  $('fieldName').value = p.name || '';
  $('fieldMode').value = p.mode || 'parallel';
  $('fieldStatus').value = p.status || 'planeado';
  $('fieldSource').value = p.source || '';
  $('fieldTarget').value = p.target || '';
  $('fieldOwner').value = p.owner || '';
  $('fieldNotes').value = p.notes || '';
  $('projectDialog').showModal();
}

function closeDialog() {
  $('projectDialog').close();
}

function submitProject(event) {
  event.preventDefault();
  const id = $('fieldId').value;
  const name = $('fieldName').value.trim();
  if (!name) {
    $('fieldName').focus();
    return;
  }
  if (id) {
    const p = state.projects.find((item) => item.id === id);
    if (!p) return;
    p.name = name;
    p.mode = $('fieldMode').value;
    p.status = $('fieldStatus').value;
    p.source = $('fieldSource').value.trim();
    p.target = $('fieldTarget').value.trim();
    p.owner = $('fieldOwner').value.trim();
    p.notes = $('fieldNotes').value.trim();
    p.updatedAt = new Date().toISOString();
    selectedId = p.id;
  } else {
    const p = normalizeProject({
      id: uid(name),
      name,
      mode: $('fieldMode').value,
      status: $('fieldStatus').value,
      source: $('fieldSource').value.trim(),
      target: $('fieldTarget').value.trim(),
      owner: $('fieldOwner').value.trim(),
      notes: $('fieldNotes').value.trim(),
      createdAt: new Date().toISOString(),
      steps: {}
    });
    state.projects.unshift(p);
    selectedId = p.id;
  }
  saveState();
  closeDialog();
  renderAll();
}

function deleteProject() {
  const p = selectedProject();
  if (!p) return;
  if (!confirm(`¿Eliminar "${p.name}" del tablero? Esta acción borra solo el roadmap local, no la base de datos.`)) return;
  state.projects = state.projects.filter((item) => item.id !== p.id);
  selectedId = state.projects[0] ? state.projects[0].id : null;
  saveState();
  renderAll();
}

function exportState() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'suitaislador-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importState(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.projects)) throw new Error('Formato inválido');
      if (!confirm('Importar reemplazará el tablero actual. ¿Continuar?')) return;
      state = { version: 1, projects: data.projects.map(normalizeProject) };
      selectedId = state.projects[0] ? state.projects[0].id : null;
      saveState();
      renderAll();
    } catch (e) {
      alert('No pude importar el archivo: ' + e.message);
    }
  };
  reader.readAsText(file);
}

function bind() {
  $('newBtn').addEventListener('click', () => openDialog());
  $('emptyNewBtn').addEventListener('click', () => openDialog());
  $('editBtn').addEventListener('click', () => openDialog(selectedProject()));
  $('deleteBtn').addEventListener('click', deleteProject);
  $('exportBtn').addEventListener('click', exportState);
  $('importInput').addEventListener('change', (event) => { importState(event.target.files[0]); event.target.value = ''; });
  $('searchInput').addEventListener('input', renderList);
  $('closeDialog').addEventListener('click', closeDialog);
  $('cancelDialog').addEventListener('click', closeDialog);
  $('projectForm').addEventListener('submit', submitProject);
  $('notesInput').addEventListener('input', () => {
    const p = selectedProject();
    if (!p) return;
    p.notes = $('notesInput').value;
    p.updatedAt = new Date().toISOString();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 250);
  });
  $('projectDialog').addEventListener('click', (event) => {
    if (event.target === $('projectDialog')) closeDialog();
  });
}

function init() {
  bind();
  if (!state.projects.length) selectedId = null;
  renderAll();
}

init();

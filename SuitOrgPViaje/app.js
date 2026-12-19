const AEROS = {
  cancun: { n: 'Cancún', lat: 21.04, lon: -86.87 },
  'ciudad de mexico': { n: 'Ciudad de México', lat: 19.44, lon: -99.07 },
  guadalajara: { n: 'Guadalajara', lat: 20.52, lon: -103.31 },
  monterrey: { n: 'Monterrey', lat: 25.69, lon: -100.11 },
  'puerto vallarta': { n: 'Puerto Vallarta', lat: 20.68, lon: -105.25 },
  'los cabos': { n: 'Los Cabos', lat: 22.95, lon: -109.92 },
  merida: { n: 'Mérida', lat: 20.94, lon: -89.66 },
  oaxaca: { n: 'Oaxaca', lat: 17.0, lon: -96.73 },
  tijuana: { n: 'Tijuana', lat: 32.54, lon: -116.97 },
  madrid: { n: 'Madrid', lat: 40.47, lon: -3.56 },
  barcelona: { n: 'Barcelona', lat: 41.3, lon: 2.08 },
  roma: { n: 'Roma', lat: 41.8, lon: 12.25 },
  paris: { n: 'París', lat: 49.01, lon: 2.55 },
  londres: { n: 'Londres', lat: 51.47, lon: -0.45 },
  'nueva york': { n: 'Nueva York', lat: 40.64, lon: -73.78 },
  tokio: { n: 'Tokio', lat: 35.55, lon: 139.78 },
  'buenos aires': { n: 'Buenos Aires', lat: -34.82, lon: -58.54 },
  bogota: { n: 'Bogotá', lat: 4.7, lon: -74.15 },
  lima: { n: 'Lima', lat: -12.02, lon: -77.11 },
  miami: { n: 'Miami', lat: 25.79, lon: -80.29 },
  'los angeles': { n: 'Los Ángeles', lat: 33.94, lon: -118.41 },
  chicago: { n: 'Chicago', lat: 41.97, lon: -87.9 }
};

const DEST = {
  cancun: {
    tours: [['Isla Mujeres en ferry + tour', 25, 55], ['Xcaret / Xel-Há todo incluido', 100, 180], ['Chichén Itzá + Valladolid', 45, 90]],
    libre: [['Playa Delfines y Zona Hotelera', 0, 5], ['Mercado 28 y centro', 5, 15]],
    comida: [['Mercados y taquerías', 8, 18], ['Restaurantes zona hotelera', 20, 45]],
    hospedaje: [['Hostal', 15, 30], ['Hotel 3★', 45, 90], ['Resort todo incluido', 150, 350]],
    transporte: [['ADO / bus urbano', 3, 10], ['Taxi / Uber', 8, 25]]
  },
  'ciudad de mexico': {
    tours: [['Teotihuacán', 35, 70], ['Museos + Turibus', 20, 45], ['Xochimilco + Coyoacán', 25, 50]],
    libre: [['Centro Histórico / Chapultepec', 0, 10], ['Roma-Condesa / Coyoacán', 5, 15]],
    comida: [['Taquerías y mercados', 8, 20], ['Restaurantes', 20, 50]],
    hospedaje: [['Hostal', 12, 25], ['Hotel 3★', 40, 80], ['Hotel boutique', 90, 180]],
    transporte: [['Metro / Metrobús', 1, 5], ['Uber / taxi', 5, 20]]
  },
  oaxaca: {
    tours: [['Monte Albán + Mitla', 30, 60], ['Hierve el Agua + Teotitlán', 35, 70], ['Ruta mezcalera', 25, 55]],
    libre: [['Centro histórico / Zócalo', 0, 10], ['Mercado Benito Juárez', 5, 15]],
    comida: [['Tlayudas y mercados', 6, 15], ['Restaurantes', 15, 35]],
    hospedaje: [['Hostal', 10, 20], ['Hotel 3★', 35, 70], ['Hotel boutique', 80, 150]],
    transporte: [['Colectivos', 3, 8], ['Taxi / Uber', 5, 15]]
  },
  'puerto vallarta': {
    tours: [['Catamarán Bahía de Banderas', 50, 100], ['Islas Marietas / Sayulita', 45, 90], ['Canopy en la sierra', 40, 80]],
    libre: [['Malecón y Zona Romántica', 0, 10], ['Playas', 5, 15]],
    comida: [['Mariscos y taquerías', 10, 25], ['Restaurantes', 25, 60]],
    hospedaje: [['Hostal', 15, 30], ['Hotel 3★', 50, 100], ['Resort', 150, 300]],
    transporte: [['Bus urbano', 1, 4], ['Taxi / Uber', 8, 20]]
  },
  'los cabos': {
    tours: [['El Arco en lancha', 35, 70], ['Snorkel Cabo Pulmo', 80, 140], ['Tour desértico / cuatrimotos', 60, 120]],
    libre: [['Playa El Médano', 0, 10], ['San José del Cabo centro', 5, 15]],
    comida: [['Mariscos', 20, 45], ['Restaurantes', 40, 90]],
    hospedaje: [['Posada / económica', 25, 50], ['Hotel 3★', 80, 160], ['Resort', 250, 500]],
    transporte: [['Shuttle / taxi', 15, 35], ['Renta de auto por día', 35, 70]]
  },
  merida: {
    tours: [['Uxmal + Ruta Puuc', 40, 80], ['Cenotes de Cuzamá', 25, 50], ['Izamal + Paseo Montejo', 30, 60]],
    libre: [['Centro histórico', 0, 8], ['Mercado Lucas de Gálvez', 5, 12]],
    comida: [['Cochinita, panuchos y mercados', 6, 15], ['Restaurantes', 15, 35]],
    hospedaje: [['Hostal', 10, 20], ['Hotel 3★', 35, 65], ['Hotel boutique', 80, 150]],
    transporte: [['Colectivos', 2, 6], ['Uber / taxi', 4, 12]]
  },
  guadalajara: {
    tours: [['Tequila + destilería', 45, 90], ['Tlaquepaque + Tonalá', 25, 50], ['Chapala / Ajijic', 30, 60]],
    libre: [['Centro / Hospicio Cabañas', 5, 15], ['Mercado San Juan de Dios', 5, 12]],
    comida: [['Birria y tortas ahogadas', 6, 15], ['Restaurantes', 15, 40]],
    hospedaje: [['Hostal', 10, 20], ['Hotel 3★', 35, 70], ['Hotel boutique', 80, 150]],
    transporte: [['Metro / tren ligero', 1, 4], ['Uber / taxi', 5, 18]]
  },
  madrid: {
    tours: [['Prado + Reina Sofía', 30, 60], ['Toledo / Segovia', 60, 120], ['Bus turístico', 25, 45]],
    libre: [['Retiro / Gran Vía / Palacio Real', 10, 25], ['La Latina / Malasaña', 5, 15]],
    comida: [['Menú del día y tapas', 15, 30], ['Restaurantes', 35, 70]],
    hospedaje: [['Hostal', 25, 45], ['Hotel 3★', 70, 130], ['Hotel 4★', 150, 280]],
    transporte: [['Metro / abono turístico', 8, 20], ['Taxi / Uber', 10, 25]]
  },
  barcelona: {
    tours: [['Sagrada Familia + Park Güell', 35, 70], ['Montserrat', 60, 110], ['Bus turístico + Gótico', 25, 45]],
    libre: [['La Rambla / Barceloneta / Gótico', 10, 20], ['Bunkers del Carmel', 0, 8]],
    comida: [['Tapas y menú', 15, 30], ['Restaurantes', 35, 70]],
    hospedaje: [['Hostal', 25, 45], ['Hotel 3★', 75, 140], ['Hotel 4★', 160, 300]],
    transporte: [['Metro / T-mobilitat', 10, 22], ['Taxi / Uber', 12, 30]]
  },
  roma: {
    tours: [['Vaticano + Capilla Sixtina', 40, 80], ['Coliseo + Foro', 35, 70], ['Tívoli / Ostia', 50, 100]],
    libre: [['Trevi / Trastevere / Panteón', 10, 25], ['Villa Borghese', 5, 15]],
    comida: [['Trattorias y pizza al taglio', 12, 28], ['Restaurantes', 35, 70]],
    hospedaje: [['Hostal', 25, 45], ['Hotel 3★', 70, 130], ['Hotel 4★', 150, 300]],
    transporte: [['Metro / bus', 8, 18], ['Taxi', 12, 30]]
  },
  paris: {
    tours: [['Louvre + Orsay', 35, 75], ['Torre Eiffel + crucero Sena', 40, 85], ['Versalles', 55, 110]],
    libre: [['Montmartre / Champs-Élysées', 10, 25], ['Sainte-Chapelle / barrios', 10, 20]],
    comida: [['Bistrós y panaderías', 15, 30], ['Restaurantes', 40, 80]],
    hospedaje: [['Hostal', 30, 55], ['Hotel 3★', 90, 160], ['Hotel 4★', 180, 350]],
    transporte: [['Metro / Navigo', 10, 22], ['Taxi / Uber', 15, 35]]
  },
  'nueva york': {
    tours: [['Estatua de la Libertad + Ellis', 40, 80], ['Empire / Top of the Rock', 45, 90], ['Bus turístico + museos', 35, 75]],
    libre: [['Central Park / Times Square / Brooklyn', 0, 15], ['High Line / barrios', 5, 15]],
    comida: [['Delis, pizza y food carts', 15, 35], ['Restaurantes', 45, 90]],
    hospedaje: [['Hostal', 45, 80], ['Hotel 3★', 150, 280], ['Hotel 4★', 300, 550]],
    transporte: [['Metro OMNY', 10, 22], ['Taxi / Uber', 15, 40]]
  },
  tokio: {
    tours: [['Asakusa + Skytree', 30, 60], ['Nikko / Kamakura', 60, 120], ['TeamLab + Odaiba', 35, 70]],
    libre: [['Shibuya / Shinjuku / Akihabara', 5, 15], ['Meiji / parques', 0, 10]],
    comida: [['Ramen y combini', 8, 18], ['Izakaya', 25, 55]],
    hospedaje: [['Hostal / cápsula', 25, 45], ['Hotel 3★', 80, 150], ['Hotel 4★', 180, 350]],
    transporte: [['Metro / Suica', 10, 25], ['Shinkansen (excursión)', 80, 150]]
  }
};

const GENERICO = {
  tours: [['Tour local típico', 30, 70], ['Excursión de día completo', 50, 110]],
  libre: [['Centro histórico y parques', 0, 15]],
  comida: [['Comida local / mercados', 10, 25], ['Restaurantes', 25, 60]],
  hospedaje: [['Económica / hostal', 15, 35], ['Hotel 3★', 45, 100], ['Hotel 4★+', 110, 250]],
  transporte: [['Transporte público', 3, 12], ['Taxi / Uber', 10, 30]]
};

const CATS = [['tours', 'Tours'], ['libre', 'Por mi cuenta'], ['comida', 'Alimentos'], ['hospedaje', 'Hospedaje'], ['transporte', 'Transporte']];
const FX_URL = 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=MXN';
let tipoCambio = parseFloat(localStorage.getItem('pv_fx_usdmxn')) || 18.5;
let fuenteFX = localStorage.getItem('pv_fx_usdmxn') ? 'último valor guardado' : 'referencia 18.5';

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}
function usd(v) { return 'US$' + Math.round(v).toLocaleString('en-US'); }
function usdMxn(v) { return usd(v) + ' (≈ $' + Math.round(v * tipoCambio).toLocaleString('es-MX') + ' MXN)'; }
function rng(a, b) { return usd(a) + '–' + usd(b); }

function haversine(a, b) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
}
function estVuelo(km) {
  if (!km) return [250, 700];
  return [Math.max(60, Math.round((45 + km * 0.07) / 10) * 10), Math.max(120, Math.round((95 + km * 0.115) / 10) * 10)];
}

const state = { nombre: '', origen: 'Guadalajara', destinos: ['Cancún'], regresar: false, dias: {} };
let viajes = [];
try { viajes = JSON.parse(localStorage.getItem('pv_viajes_v1') || '[]'); } catch (e) { viajes = []; }

function saveViajes() {
  try { localStorage.setItem('pv_viajes_v1', JSON.stringify(viajes)); } catch (e) {}
}

function ruta() {
  const parts = [state.origen].concat(state.destinos);
  if (state.regresar && state.destinos.length) parts.push(state.origen);
  return parts;
}

function segmentos() {
  const r = ruta();
  const segs = [];
  for (let i = 0; i < r.length - 1; i++) {
    const a = AEROS[norm(r[i])], b = AEROS[norm(r[i + 1])];
    const km = a && b ? haversine(a, b) : null;
    const [lo, hi] = estVuelo(km);
    segs.push({ desde: r[i], hasta: r[i + 1], km, lo, hi });
  }
  return segs;
}

function destData(name) {
  return DEST[norm(name)] || GENERICO;
}

function diasDe(name) {
  return Math.max(1, Math.min(60, parseInt(state.dias[norm(name)], 10) || 3));
}

function totales() {
  const segs = segmentos();
  const vLo = segs.reduce((s, x) => s + x.lo, 0), vHi = segs.reduce((s, x) => s + x.hi, 0);
  let eLo = 0, eHi = 0;
  state.destinos.forEach(d => {
    const dd = destData(d), dias = diasDe(d);
    const cat = k => dd[k].reduce((s, x) => s + x[1], 0);
    const catHi = k => dd[k].reduce((s, x) => s + x[2], 0);
    eLo += (cat('comida') + cat('hospedaje') + cat('transporte')) * dias + cat('tours');
    eHi += (catHi('comida') + catHi('hospedaje') + catHi('transporte')) * dias + catHi('tours');
  });
  return { vLo, vHi, eLo, eHi, tLo: vLo + eLo, tHi: vHi + eHi };
}

function el(id) { return document.getElementById(id); }

function renderChips() {
  const box = el('chips');
  box.innerHTML = state.destinos.map((d, i) =>
    `<span class="chip">${escapeHtml(d)}<button data-i="${i}" title="Quitar">✕</button></span>`
  ).join('');
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    state.destinos.splice(+b.dataset.i, 1);
    render();
  }));
}

function renderVuelos() {
  const segs = segmentos();
  const t = totales();
  el('vuelos').innerHTML = `<h2>Vuelos estimados</h2>` + (segs.length ? `
    <table class="tbl">
      <tr><th>Tramo</th><th>Distancia</th><th>Estimado aprox.</th></tr>
      ${segs.map(s => `<tr><td>${escapeHtml(s.desde)} → ${escapeHtml(s.hasta)}</td>
        <td>${s.km ? s.km.toLocaleString('es-MX') + ' km' : '—'}</td>
        <td>${rng(s.lo, s.hi)}${s.km ? '' : ' <small>(genérico)</small>'}</td></tr>`).join('')}
      <tr class="tot"><td>Total vuelos</td><td></td><td>${usdMxn(t.vLo)} – ${usdMxn(t.vHi)}</td></tr>
    </table>` : `<p class="muted">Agrega al menos un destino.</p>`);
}

function renderDestinos() {
  el('destinos').innerHTML = state.destinos.map((d, idx) => {
    const dd = destData(d), dias = diasDe(d);
    return `<div class="card">
      <div class="card-h">
        <h3>${escapeHtml(d)}</h3>
        <label>días <input type="number" min="1" max="60" value="${dias}" data-dest="${escapeHtml(norm(d))}" class="dias"></label>
      </div>
      ${CATS.map(([k, label]) => `
        <div class="cat"><div class="cat-l">${label}</div>
        <ul>${dd[k].map(o => `<li><span>${escapeHtml(o[0])}</span><b>${k === 'hospedaje' ? rng(o[1], o[2]) + ' / noche' : rng(o[1], o[2])}</b></li>`).join('')}</ul></div>`).join('')}
    </div>`;
  }).join('') || '<p class="muted">Sin destinos.</p>';
  el('destinos').querySelectorAll('.dias').forEach(inp => inp.addEventListener('change', () => {
    state.dias[inp.dataset.dest] = inp.value;
    render();
  }));
}

function renderResumen() {
  const t = totales();
  el('resumen').innerHTML = `<h2>Resumen estimado</h2>
    <table class="tbl">
      <tr><td>Vuelos</td><td>${usdMxn(t.vLo)} – ${usdMxn(t.vHi)}</td></tr>
      <tr><td>Estancia (tours + días)</td><td>${usdMxn(t.eLo)} – ${usdMxn(t.eHi)}</td></tr>
      <tr class="tot"><td>Total aproximado</td><td>${usdMxn(t.tLo)} – ${usdMxn(t.tHi)}</td></tr>
    </table>
    <p class="muted">Precios de referencia aproximados (USD, tipo de cambio ${tipoCambio} MXN/USD · fuente: ${fuenteFX}). Informativo, no incluye reservas ni disponibilidad real.</p>`;
}

function renderComparar() {
  el('comparar').innerHTML = `<h2>Comparar viajes <span class="muted">(${viajes.length} guardado${viajes.length === 1 ? '' : 's'})</span>${viajes.length ? ' <button class="mini ghost" id="btn-copiar">Copiar comparación</button>' : ''}</h2>` +
    (viajes.length ? `<table class="tbl">
      <tr><th>Nombre</th><th>Ruta</th><th>Vuelos</th><th>Estancia</th><th>Total</th><th></th></tr>
      ${viajes.map((v, i) => {
        const t = totalesDe(v);
        return `<tr>
          <td>${escapeHtml(v.nombre)}</td>
          <td class="ruta">${escapeHtml(v.origen)} → ${v.destinos.map(escapeHtml).join(' → ')}${v.regresar ? ' → ' + escapeHtml(v.origen) : ''}</td>
          <td>${rng(t.vLo, t.vHi)}</td>
          <td>${rng(t.eLo, t.eHi)}</td>
          <td><b>${rng(t.tLo, t.tHi)}</b></td>
          <td><button class="mini" data-cargar="${i}">Cargar</button> <button class="mini del" data-del="${i}">✕</button></td>
        </tr>`;
      }).join('')}
    </table>` : '<p class="muted">Guarda viajes para compararlos aquí.</p>');
  el('comparar').querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    viajes.splice(+b.dataset.del, 1); saveViajes(); render();
  }));
  el('comparar').querySelectorAll('[data-cargar]').forEach(b => b.addEventListener('click', () => {
    const v = viajes[+b.dataset.cargar];
    state.nombre = v.nombre; state.origen = v.origen;
    state.destinos = v.destinos.slice(); state.regresar = !!v.regresar;
    state.dias = Object.assign({}, v.dias);
    el('nombre').value = v.nombre; el('origen').value = v.origen;
    el('regresar').checked = !!v.regresar;
    render();
  }));
  const bc = el('btn-copiar');
  if (bc) bc.addEventListener('click', () => copiar(textoComparar(), bc));
}

function textoComparar() {
  const L = ['Comparación de viajes — precios aproximados USD'];
  viajes.forEach((v, i) => {
    const t = totalesDe(v);
    L.push('', (i + 1) + '. ' + v.nombre + ' — ' + v.origen + ' → ' + v.destinos.join(' → ') + (v.regresar ? ' → ' + v.origen : ''));
    L.push('   Vuelos: ' + rng(t.vLo, t.vHi) + ' | Estancia: ' + rng(t.eLo, t.eHi) + ' | Total: ' + rng(t.tLo, t.tHi));
  });
  L.push('', 'Tipo de cambio: 1 USD = ' + tipoCambio + ' MXN (' + fuenteFX + ')');
  return L.join('\n');
}

function copiar(txt, btn) {
  const ok = () => { if (btn) { const t = btn.textContent; btn.textContent = 'Copiado ✓'; setTimeout(() => { btn.textContent = t; }, 1500); } };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(ok).catch(() => fallbackCopy(txt, ok));
  } else fallbackCopy(txt, ok);
}

function fallbackCopy(txt, ok) {
  const t = document.createElement('textarea');
  t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.appendChild(t); t.select();
  try { document.execCommand('copy'); ok(); } catch (e) {}
  t.remove();
}

function cargarFX() {
  fetch(FX_URL).then(r => r.json()).then(j => {
    const t = j && j.rates && j.rates.MXN;
    if (t > 0) {
      tipoCambio = t;
      fuenteFX = 'Frankfurter (BCE) ' + (j.date || '');
      try { localStorage.setItem('pv_fx_usdmxn', String(t)); } catch (e) {}
      const fx = el('fx');
      if (fx && document.activeElement !== fx) fx.value = t.toFixed(2);
      const s = el('fx-src');
      if (s) s.textContent = fuenteFX;
      render();
    }
  }).catch(() => {
    const s = el('fx-src');
    if (s) s.textContent = 'sin conexión — usando ' + tipoCambio;
  });
}

function totalesDe(v) {
  const saved = state;
  const tmp = { nombre: v.nombre, origen: v.origen, destinos: v.destinos, regresar: v.regresar, dias: v.dias || {} };
  const r = [tmp.origen].concat(tmp.destinos);
  if (tmp.regresar && tmp.destinos.length) r.push(tmp.origen);
  let vLo = 0, vHi = 0;
  for (let i = 0; i < r.length - 1; i++) {
    const a = AEROS[norm(r[i])], b = AEROS[norm(r[i + 1])];
    const km = a && b ? haversine(a, b) : null;
    const [lo, hi] = estVuelo(km);
    vLo += lo; vHi += hi;
  }
  let eLo = 0, eHi = 0;
  tmp.destinos.forEach(d => {
    const dd = DEST[norm(d)] || GENERICO;
    const dias = Math.max(1, Math.min(60, parseInt(tmp.dias[norm(d)], 10) || 3));
    eLo += (dd.comida.reduce((s, x) => s + x[1], 0) + dd.hospedaje.reduce((s, x) => s + x[1], 0) + dd.transporte.reduce((s, x) => s + x[1], 0)) * dias + dd.tours.reduce((s, x) => s + x[1], 0);
    eHi += (dd.comida.reduce((s, x) => s + x[2], 0) + dd.hospedaje.reduce((s, x) => s + x[2], 0) + dd.transporte.reduce((s, x) => s + x[2], 0)) * dias + dd.tours.reduce((s, x) => s + x[2], 0);
  });
  return { vLo, vHi, eLo, eHi, tLo: vLo + eLo, tHi: vHi + eHi };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function render() {
  renderChips();
  renderVuelos();
  renderDestinos();
  renderResumen();
  renderComparar();
}

function agregarDestino() {
  const inp = el('destino');
  const v = inp.value.trim();
  if (!v || state.destinos.length >= 8) return;
  state.destinos.push(v);
  inp.value = '';
  render();
}

function guardarViaje() {
  if (!state.destinos.length) return;
  viajes.push({
    nombre: (el('nombre').value.trim() || 'Viaje ' + (viajes.length + 1)),
    origen: el('origen').value.trim() || '—',
    destinos: state.destinos.slice(),
    regresar: el('regresar').checked,
    dias: Object.assign({}, state.dias)
  });
  saveViajes();
  render();
}

function nuevoViaje() {
  state.nombre = ''; state.origen = 'Guadalajara'; state.destinos = []; state.regresar = false; state.dias = {};
  el('nombre').value = ''; el('origen').value = 'Guadalajara'; el('regresar').checked = false;
  render();
}

function init() {
  const dl = el('ciudades');
  dl.innerHTML = Object.values(AEROS).map(a => `<option value="${escapeHtml(a.n)}">`).join('');
  el('origen').value = 'Guadalajara';
  el('btn-add').addEventListener('click', agregarDestino);
  el('destino').addEventListener('keydown', e => { if (e.key === 'Enter') agregarDestino(); });
  el('btn-guardar').addEventListener('click', guardarViaje);
  el('btn-nuevo').addEventListener('click', nuevoViaje);
  el('origen').addEventListener('change', () => { state.origen = el('origen').value.trim() || '—'; render(); });
  el('regresar').addEventListener('change', () => { state.regresar = el('regresar').checked; render(); });
  const fx = el('fx');
  fx.value = tipoCambio.toFixed(2);
  const fxsrc = el('fx-src');
  if (fxsrc) fxsrc.textContent = fuenteFX;
  fx.addEventListener('change', () => {
    const v = parseFloat(fx.value);
    if (v > 0) {
      tipoCambio = v; fuenteFX = 'manual';
      if (fxsrc) fxsrc.textContent = 'manual';
      render();
    }
  });
  render();
  cargarFX();
}

document.addEventListener('DOMContentLoaded', init);

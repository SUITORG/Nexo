'use strict';

/*
 * SuitEntretenimiento - actualizacion diaria sin API keys.
 * Fuentes publicas:
 *  - Google Trends RSS (MX/US)
 *  - trends24.in (X MX/US)
 *  - Rotten Tomatoes (JSON-LD: en cartelera / proximos estrenos)
 *  - Eventbrite Monterrey (JSON-LD: teatro, comedia, musica)
 *  - concerts50.com (JSON-LD: conciertos Monterrey)
 *  - FunCheapSF (HTML con data-event-date: gratis en Bay Area)
 *
 * Uso:
 *   node SuitEntretenimiento/scripts/refresh.js
 *   node SuitEntretenimiento/scripts/refresh.js --force
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CACHE = path.join(DATA_DIR, 'entretenimiento.json');
const DAY = 24 * 60 * 60 * 1000;
const MAX_DAYS_AHEAD = 75;

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const HEADERS = {
  'User-Agent': UA,
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
  'Accept-Language': 'es-MX,es;q=0.9,en;q=0.8'
};

const NOW = new Date();
const TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
const MAX_DATE = new Date(TODAY.getTime() + MAX_DAYS_AHEAD * DAY);
const TODAY_ISO = fmtDate(TODAY);
const NOT_SHOW = /congreso|fashion|workshop|clase|taller|exposici[oó]n|exposicion|networking|conferencia|cer[aá]mica|yoga/i;
const MTY_METRO = /monterrey|san pedro garza garc[ií]a|san nicol[aá]s|santa catarina|guadalupe|apodaca|general escobedo|escombedo|ju[aá]rez|cadereyta|garc[ií]a|salinas victoria|pesquer[ií]a/i;
const ENT_RE = /concierto|sinf[oó]nic|performance|teatro|obra|comedia|stand[ -]?up|danza|ballet|festival|m[uú]sica|jazz|rock|coro|orquesta|exposici[oó]n|museo|arte|cine|circo|show|presentaci[oó]n|ac[uú]stic/i;
const MTY_FREE_EXCLUDE = /congreso|fashion|workshop|clase|taller|networking|conferencia|cer[aá]mica|yoga|hiring|reclutamiento|pmi|aws|oncare|toastmasters|contadores|asamblea|social run|5k|negocio|libro|charla/i;
const CITY_BAD = /adult|gentlemen|strip|club crawl|nightclub|party bus|career fair|hiring|job fair|conference|congress|workshop|\bclass\b|\bcourse\b|networking|business|real estate|expo|summit|retreat|yoga|church service|18\+|21\+|afterparty|bottle service|pool party|nightlife|tables\b/i;

const MTY_FREE_FALLBACK = [
  {
    title: 'Tomoko Sauvage - WATERBOWLS (Performance para agua, cuencos e hidrófonos)',
    date: '2026-11-12', time: '', venue: 'Mexican History Museum', city: 'Monterrey',
    category: 'Gratis', free: true, source: 'Eventbrite',
    url: 'https://www.eventbrite.com.mx/e/tomoko-sauvage-waterbowls-performance-para-agua-cuencos-e-hidrofonos-tickets-2003170967287'
  },
  {
    title: 'Concierto Sinfonico.-Sinfonía mexicana Un viaje a nuestras tradiciones',
    date: '2026-11-15', time: '', venue: 'Teatro de la Ciudad San Nicolás de los Garza', city: 'San Nicolás de los Garza',
    category: 'Gratis', free: true, source: 'Eventbrite',
    url: 'https://www.eventbrite.com.mx/e/concierto-sinfonico-sinfonia-mexicana-un-viaje-a-nuestras-tradiciones-tickets-2004395779734'
  },
  {
    title: 'Reyes Oteo en concierto - Electrónica de interactivos "de Ida y Vuelta"',
    date: '2026-12-03', time: '', venue: 'Mexican History Museum', city: 'Monterrey',
    category: 'Gratis', free: true, source: 'Eventbrite',
    url: 'https://www.eventbrite.com.mx/e/reyes-oteo-en-concierto-electronica-de-interactivos-de-ida-y-vuelta-tickets-2003487444880'
  }
];

const SUGGESTED = [
  '#SuitOrg', '#SaaS', '#PYMES', '#Emprendimiento', '#MarketingDigital', '#InteligenciaArtificial',
  '#Monterrey', '#MTY', '#NuevoLeon', '#ConciertosMTY', '#TeatroMTY', '#ComediaMTY',
  '#Cine', '#Estrenos', '#Películas', '#Series',
  '#Oakland', '#Alameda', '#SanFrancisco', '#BayArea', '#WeekendVibes', '#FreeEvents'
];

function pad(n) { return String(n).padStart(2, '0'); }
function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function fmtTime(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

function decodeEntities(input) {
  const named = {
    amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ',
    aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ',
    Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ',
    uuml: 'ü', Uuml: 'Ü', iexcl: '¡', iquest: '¿', hellip: '…', mdash: '—', ndash: '–',
    rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»',
    middot: '·', deg: '°', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£'
  };
  return String(input || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(parseInt(num, 10)))
    .replace(/&([a-z][a-z0-9]+);/gi, (m, name) => Object.prototype.hasOwnProperty.call(named, name) ? named[name] : m);
}

function stripTags(input) {
  return String(input || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
}

function clean(input) {
  return decodeEntities(stripTags(input)).replace(/\s+/g, ' ').trim();
}

function absoluteUrl(url, base) {
  try { return new URL(url, base).toString(); } catch (e) { return url || ''; }
}

async function fetchText(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || 18000);
  try {
    const res = await fetch(url, { headers: HEADERS, signal: controller.signal, redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' en ' + url);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function parseGoogleTrends(xml) {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  return items.map((m) => {
    const block = m[1];
    const title = (block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
    const link = (block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '';
    const topic = clean(title);
    return { text: topic, url: 'https://www.google.com/search?q=' + encodeURIComponent(topic) };
  }).filter((x) => x.text).slice(0, 10);
}

function newsCategory(title) {
  const t = String(title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/deporte|futbol|beisbol|liga mx|tigres|rayados|nfl|nba|mlb|sport|football|basketball|baseball|match|vs\.?|seleccion|mundial|\bgol\b|torneo|equipo|club|jamaica|liguilla/.test(t)) return 'Deportes';
  if (/econom|finanz|mercado|dinero|dolar|peso|inflaci|banco|empresa|negocio|bolsa|petroleo|arancel|market|stock|trade|tariff|business|company|bank|inflation|dollar|economy/.test(t)) return 'Economía';
  if (/politic|gobierno|presidente|presidenta|senado|congreso|elecci|partido|sheinbaum|ministro|legisl|government|president|trump|senate|congress|election|white house|administration/.test(t)) return 'Política';
  if (/polic|seguridad|asesin|homicid|detenid|robo|narco|violencia|ataque|operativo|fiscal|police|crime|shooting|arrest|murder|killed|security|investigation/.test(t)) return 'Policiaca';
  if (/monterrey|nuevo leon|municipio|alcalde|local|barrio/.test(t)) return 'Local';
  if (/mundo|internacional|guerra|onu|europa|china|ucrania|israel|gaza|estados unidos|eeuu|world|war|ukraine|europe|united nations/.test(t)) return 'Internacional';
  if (/cultura|concierto|pelicula|musica|arte|teatro|culture|music|film|movie|art|theater/.test(t)) return 'Cultura';
  return 'Actualidad';
}

function geopoliticsCategory() {
  return 'Geopol\u00edtica';
}

function geopoliticsRelevant(title) {
  const t = String(title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/master|curso|estudiar|salidas|gastronom|receta|horoscopo|beca|convocatoria|scholarship|universidad|posgrado|academ|course|degree|program|university/.test(t)) return false;
  return /geopolit|arancel|sancion|comercio|conflicto|guerra|diplomac|alianza|otan|union europea|china|eeuu|estados unidos|rusia|ucrania|israel|gaza|medio oriente|g20|brics|onu|naciones unidas|defensa|territorio|energia|petroleo|gas|misil|tension|frontera|migracion|seguridad global|drones|semiconductor|chips|proteccionismo|deuda/.test(t);
}

function pickGeopolitics(items, limit) {
  return pickNews((items || []).filter((x) => geopoliticsRelevant(x.title)), limit);
}

// Mezcla dos listas ya ordenadas por fecha: 2 de la primera por cada 1 de la segunda.
function mixNews(first, second, limit) {
  const a = dedupeTitles(first || []);
  const b = dedupeTitles(second || []);
  const out = [];
  const seen = new Set();
  const add = (item) => {
    if (!item) return;
    const key = String(item.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };
  let i = 0;
  let j = 0;
  while (out.length < limit && (i < a.length || j < b.length)) {
    if (i < a.length) add(a[i++]);
    if (j < b.length && out.length < limit) add(b[j++]);
    if (i < a.length && out.length < limit) add(a[i++]);
  }
  return out;
}

function entertainmentCategory(title) {
  const t = String(title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/musica|music|concierto|concert|tour|album|banda|cantante|singer|song|spotify|coachella/.test(t)) return 'Música';
  if (/farandula|chisme|romance|noviazgo|boda|casamiento|divorcio|gossip|dating|wedding|split|pareja/.test(t)) return 'Farándula';
  if (/cine|pelicula|movie|film|serie|series|actor|actress|hollywood|oscar|emmy/.test(t)) return 'Cine y TV';
  return 'Espectáculos';
}

function recentFirst(items) {
  return items.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}

function dedupeTitles(items) {
  const seen = new Set();
  return items.filter((x) => {
    const key = String(x.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Toma las notas mas nuevas. Si no alcanzan, amplia el rango de dias.
// Nunca devuelve notas de mas de 365 dias: mejor pocas y frescas que viejas.
function pickNews(items, limit) {
  const tiers = [30, 60, 120, 365];
  const now = Date.now();
  const sorted = dedupeTitles(recentFirst(items));
  let older = [];
  for (let i = 0; i < tiers.length; i++) {
    const maxAge = tiers[i] * DAY;
    const fresh = sorted.filter((x) => {
      const t = x.date ? Date.parse(x.date) : NaN;
      return Number.isFinite(t) && (now - t) <= maxAge;
    });
    if (fresh.length >= limit) return fresh.slice(0, limit);
    older = fresh;
  }
  return older.slice(0, limit);
}

function parseNewsRss(xml, categoryFn, sourceLang) {
  const items = String(xml || '').match(/<item>[\s\S]*?<\/item>/g) || [];
  if (!items.length) throw new Error('Noticias: RSS vac?o');
  const parsed = items.map((item) => {
    const rawTitle = (item.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
    const rawLink = (item.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '';
    const rawDate = (item.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '';
    const rawSource = (item.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || '';
    let title = clean(decodeEntities(stripTags(rawTitle))).replace(/^<!\[CDATA\[|\]\]>$/g, '').trim();
    const source = clean(decodeEntities(stripTags(rawSource))).trim();
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -3 - source.length).trim();
    let date = rawDate ? new Date(rawDate).toISOString() : '';
    return { title: title, url: decodeEntities(stripTags(rawLink)).trim(), source: source, date: date, category: (categoryFn || newsCategory)(title), lang: sourceLang || 'es' };
  }).filter((x) => x.title && x.url);
  return recentFirst(parsed);
}

function parseTrends24(html) {
  const lists = [...html.matchAll(/<ol class=trend-card__list>([\s\S]*?)<\/ol>/g)];
  if (!lists.length) throw new Error('trends24: sin listas de tendencias');
  const list = lists[0][1];
  const items = [...list.matchAll(/<a[^>]*class=trend-link[^>]*>([\s\S]*?)<\/a>/g)].map((m) => {
    const text = clean(m[1]);
    const href = (m[0].match(/href="([^"]+)"/) || [])[1] || '';
    return { text: text, url: decodeEntities(href), isTag: text.startsWith('#') };
  }).filter((x) => x.text);
  return items.slice(0, 12);
}

function parseJsonLdScripts(html) {
  const out = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    try { out.push(JSON.parse(m[1])); } catch (e) { /* bloque invalido */ }
  }
  return out;
}

function parseRottenTomatoes(html, limit, platform) {
  const blocks = parseJsonLdScripts(html);
  for (const block of blocks) {
    const list = block && block.itemListElement && block.itemListElement.itemListElement;
    if (Array.isArray(list)) {
      const currentYear = NOW.getFullYear();
      const all = list.filter((x) => x && x.name).map((x) => ({
        title: clean(x.name),
        year: Number(x.dateCreated) || null,
        image: x.image || '',
        url: x.url || '',
        score: x.aggregateRating && x.aggregateRating.ratingValue ? String(x.aggregateRating.ratingValue) : null,
        platform: platform || null
      }));
      const recent = all.filter((x) => !x.year || x.year >= currentYear - 1);
      return (recent.length >= 5 ? recent : all).slice(0, limit || 10);
    }
  }
  throw new Error('Rotten Tomatoes: sin ItemList');
}

function shortenBrief(text, max) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  const limit = max || 260;
  if (value.length <= limit) return value;
  const cut = value.slice(0, limit);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end >= 80 ? cut.slice(0, end + 1) : cut.trim() + '...';
}

function parseSynopsis(html) {
  const m = String(html || '').match(/data-qa="synopsis-value"[^>]*>([\s\S]*?)<\/rt-text>/i);
  if (!m) return '';
  const text = clean(m[1]).replace(/\s+/g, ' ').trim();
  if (!text || /^Discover reviews, ratings/i.test(text)) return '';
  return text;
}


function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

function previousHeadlineMap(previous) {
  const map = {};
  ['news', 'revista'].forEach((bucket) => {
    const groups = (previous && previous[bucket]) || {};
    Object.keys(groups).forEach((region) => {
      (groups[region] || []).forEach((item) => {
        if (item && item.title) map[item.title] = item;
      });
    });
  });
  return map;
}

async function translateHeadline(text, from, to) {
  if (!text) return '';
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + from + '&tl=' + to + '&dt=t&q=' + encodeURIComponent(text);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(9000) });
      if (!res.ok) throw new Error('translate ' + res.status);
      const data = await res.json();
      const out = ((data && data[0]) || []).map((row) => row && row[0]).filter(Boolean).join('').trim();
      if (out) return out;
    } catch (e) {
      if (attempt === 0) await sleep(500);
    }
  }
  return '';
}


function polishHeadline(english, original) {
  let out = String(english || '');
  const source = String(original || '');
  if (/cruz azul/i.test(source)) out = out.replace(/Blue Cross/gi, 'Cruz Azul');
  if (/sheinbaum/i.test(source)) out = out.replace(/\bhis trip\b/gi, 'her trip');
  out = out.replace(/\bGorillaz leader\b/gi, 'Gorillaz frontman');
  return out;
}

async function translateHeadlines(list, sourceLang, previousMap) {
  for (const item of (list || [])) {
    const prior = (previousMap && previousMap[item.title]) || {};
    const lang = item.lang === 'en' || item.lang === 'es' ? item.lang : sourceLang;
    item.lang = lang;
    let translatedEn = '';
    let translatedEs = '';
    if (lang === 'en') {
      translatedEn = item.title;
      translatedEs = prior.titleEs || await translateHeadline(item.title, 'en', 'es');
    } else {
      translatedEs = item.title;
      translatedEn = prior.titleEn || await translateHeadline(item.title, 'es', 'en');
    }
    const completeTranslation = !!(translatedEn && translatedEs);
    item.titleEn = translatedEn || item.title;
    item.titleEs = translatedEs || item.title;
    item.titleEn = polishHeadline(item.titleEn, item.title);
    item.translation = completeTranslation ? 'ok' : 'missing';
    await sleep(45);
  }
}

async function translateBrief(text) {
  if (!text) return '';
  try {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=es&dt=t&q=' + encodeURIComponent(text);
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) return text;
    const data = await res.json();
    const out = (data && data[0] || []).map((x) => x && x[0]).filter(Boolean).join('');
    return out || text;
  } catch (e) { return text; }
}

function parseOpenLibrary(json) {
  const currentYear = new Date().getFullYear();
  const docs = (json && (json.docs || json.works)) || [];
  const seen = new Set();
  const books = docs.filter((b) => {
    if (!b || !b.title || !b.key || !b.cover_i || !b.author_name || !b.author_name.length || Number(b.first_publish_year) < currentYear - 1 || Number(b.first_publish_year) > currentYear) return false;
    const key = String(b.title).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!books.length) throw new Error('Open Library sin novedades');
  return books.slice(0, 10).map((b) => ({
    key: b.key || '',
    title: b.title || 'Libro sin t?tulo',
    author: (b.author_name || []).join(', '),
    year: b.first_publish_year || null,
    image: b.cover_i ? 'https://covers.openlibrary.org/b/id/' + b.cover_i + '-L.jpg' : '',
    platform: 'Open Library',
    url: b.key ? 'https://openlibrary.org' + b.key : 'https://openlibrary.org/trending/now',
    synopsis: ''
  }));
}

function cleanDescription(value) {
  let text = typeof value === 'string' ? value : (value && value.value) || '';
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/[#*_`>]/g, ' ').replace(/\s+/g, ' ').trim();
  return text;
}

async function attachBookDescriptions(books) {
  for (const book of (books || [])) {
    if (!book.key) continue;
    try {
      const data = JSON.parse(await fetchText('https://openlibrary.org' + book.key + '.json', 15000));
      const brief = cleanDescription(data.description);
      if (brief) book.synopsis = shortenBrief(await translateBrief(brief), 260);
    } catch (e) {}
  }
}

async function attachSynopses(movies) {
  const seen = new Set();
  const lists = [movies.now, movies.upcoming, movies.streaming, movies.series];
  for (const list of lists) {
    for (const item of (list || [])) {
      if (!item || !item.url || seen.has(item.url)) continue;
      seen.add(item.url);
      try {
        const raw = parseSynopsis(await fetchText(item.url, 15000));
        if (raw) item.synopsis = shortenBrief(await translateBrief(raw), 260);
      } catch (e) {}
    }
  }
}

function decodeGoogleText(value) {
  return String(value || '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function googleFreeEntries(xml) {
  return String(xml || '').split('<entry>').slice(1).map((entry) => {
    const pick = (tag) => {
      const m = entry.match(new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)<\\/' + tag + '>'));
      return m ? decodeGoogleText(m[1]) : '';
    };
    const view = (entry.match(/gbs:viewability value='[^#]*#([^']+)'/) || [])[1] || '';
    let image = (entry.match(/rel='http:\/\/schemas\.google\.com\/books\/2008\/thumbnail'[^>]*href='([^']+)'/) || [])[1] || '';
    image = decodeGoogleText(image).replace(/^http:/, 'https:').replace('zoom=5', 'zoom=1');
    const id = (pick('dc:identifier').split('\n')[0] || '').trim();
    return {
      id: id,
      title: pick('dc:title') || pick('title'),
      author: [...entry.matchAll(/<dc:creator>([\s\S]*?)<\/dc:creator>/g)].map((m) => decodeGoogleText(m[1])).join(', '),
      year: (pick('dc:date') || '').slice(0, 4),
      language: pick('dc:language'),
      view: view,
      image: image,
      synopsis: pick('dc:description')
    };
  }).filter((b) => b.view === 'view_all_pages' && b.language === 'es' && b.title && b.id && b.image);
}

const FREE_BOOK_BRIEFS = [
  ['don quijote', 'Las aventuras de don Quijote y Sancho Panza, una sátira de los libros de caballerías.'],
  ['la regenta', 'Ana Ozores, casada con un juez mayor, vive un conflicto entre el deseo y las convenciones sociales.'],
  ['fortunata y jacinta', 'Dos mujeres de mundos distintos se cruzan en la España del siglo XIX.'],
  ['don juan tenorio', 'El burlador don Juan desafía a Dios, al amor y a la muerte.'],
  ['burlador de sevilla', 'Don Juan engaña a mujeres y desafía las normas; obra fundacional del mito.'],
  ['la celestina', 'Calisto y Melibea se enamoran con la ayuda de Celestina, una alcahueta trágica.'],
  ['la vida es sueño', 'Segismundo, príncipe encerrado, cuestiona la libertad, el destino y los sueños.'],
  ['pepita jimenez', 'Un seminarista se debate entre su vocación y el amor por Pepita.'],
  ['rimas', 'Poemas breves sobre el amor, la soledad y la muerte, clásicos del romanticismo español.'],
  ['martin fierro', 'El gaucho Martín Fierro narra su vida en la pampa y la injusticia que enfrenta.'],
  ['maria', 'El amor de Efraín y María en el paisaje del Cauca, novela romántica colombiana.'],
  ['la barraca', 'Una familia llega a una huerta valenciana marcada por el odio y la superstición.'],
  ['campos de castilla', 'Poemas sobre Castilla, el paisaje, la memoria y la condición humana.'],
  ['fuente ovejuna', 'Un pueblo se rebela contra el abuso de su señor; drama de honor colectivo.'],
  ['el alcalde de zalamea', 'Un labrador defiende el honor de su hija frente a un capitán.'],
  ['fabulas', 'Fábulas en verso con animales que enseñan lecciones morales.']
];

function freeBookBrief(title, fallback) {
  const key = String(title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  for (const item of FREE_BOOK_BRIEFS) {
    const needle = String(item[0]).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    if (key.includes(needle)) return item[1];
  }
  return fallback;
}

function parseGoogleFree(pages) {
  const seenId = new Set();
  const seenTitle = new Set();
  const seenAuthor = new Set();
  const unique = [];
  for (const xml of pages) {
    for (const book of googleFreeEntries(xml)) {
      if (seenId.has(book.id)) continue;
      const titleKey = String(book.title).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\s+y\s+convidado de piedra.*$/, '').replace(/\s+por\s+.*$/, '').replace(/\s+\(.*$/, '').replace(/\s+(tomo|vol|parte)\s+\d+.*$/, '').trim();
      const authorKey = String(book.author || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
      if (!titleKey || seenTitle.has(titleKey)) continue;
      if (authorKey && seenAuthor.has(authorKey)) continue;
      seenId.add(book.id);
      seenTitle.add(titleKey);
      if (authorKey) seenAuthor.add(authorKey);
      unique.push(book);
    }
  }
  if (!unique.length) throw new Error('Google Books sin libros gratis');
  const known = unique.filter((b) => freeBookBrief(b.title, '') !== '');
  const unknown = unique.filter((b) => freeBookBrief(b.title, '') === '');
  return known.concat(unknown).slice(0, 10).map((b) => {
    const brief = cleanDescription(b.synopsis);
    let title = b.title || 'Libro sin título';
    let author = b.author || 'Anónimo';
    if (/la regenta/i.test(title)) { title = 'La Regenta'; author = 'Leopoldo Alas «Clarín»'; }
    if (/burlador de sevilla/i.test(title)) { title = 'El burlador de Sevilla'; author = 'Tirso de Molina'; }
    if (/fortunata/i.test(title)) title = 'Fortunata y Jacinta';
    if (/don quijote/i.test(title)) title = 'Don Quijote de la Mancha';
    if (/la vida es sue/i.test(title)) title = 'La vida es sueño';
    if (/pepita/i.test(title)) title = 'Pepita Jiménez';
    if (/^rimas/i.test(title)) title = 'Rimas';
    return {
      title: title,
      author: author,
      year: /^\d{4}$/.test(String(b.year || '')) ? b.year : null,
      image: b.image,
      platform: 'Google Books · Gratis',
      url: 'https://books.google.com/books?id=' + b.id,
      synopsis: freeBookBrief(title, brief.length > 80 ? shortenBrief(brief, 260) : 'Obra clásica en español, disponible para leer completa y gratis en Google Books.')
    };
  });
}

function eventbriteEvents(html, category, isFree) {
  const blocks = parseJsonLdScripts(html);
  for (const block of blocks) {
    if (!block || block['@type'] !== 'ItemList' || !Array.isArray(block.itemListElement)) continue;
    const events = block.itemListElement.map((x) => x && x.item).filter((x) => x && x['@type'] === 'Event');
    if (!events.length) continue;
    return events.map((e) => {
      const start = String(e.startDate || '');
      const address = (e.location && e.location.address) || {};
      return {
        title: clean(e.name),
        date: start.slice(0, 10),
        time: start.includes('T') ? start.slice(11, 16) : '',
        venue: clean((e.location && e.location.name) || ''),
        city: clean(address.addressLocality || ''),
        category: category,
        free: !!isFree,
        url: e.url || '',
        image: e.image || '',
        source: 'Eventbrite'
      };
    }).filter((e) => e.title && e.date);
  }
  throw new Error('Eventbrite: sin eventos');
}

function parseEfemerides(json, eventsJson) {
  const selected = (json && json.selected) || [];
  const events = (eventsJson && eventsJson.events) || [];
  const special = /M[e\u00e9]xico|mexican|D[i\u00ed]a Internacional|D[i\u00ed]a Mundial|D[i\u00ed]a Nacional|Naciones Unidas|ONU|internacional/i;
  const toItem = (e) => {
    const text = clean(e.text);
    const page = (e.pages && e.pages[0]) || {};
    const url = page.content_urls && page.content_urls.desktop && page.content_urls.desktop.page;
    let type = 'Evento';
    if (/^Nace\b/i.test(text)) type = 'Nacimiento';
    else if (/^Fallece\b/i.test(text)) type = 'Fallecimiento';
    else if (/D[i\u00ed]a |festividad|conmemora|se celebra/i.test(text)) type = 'Festividad';
    return {
      year: Number(e.year) || null,
      text: text,
      type: type,
      bio: clean(page.extract || '').slice(0, 240),
      url: url || ''
    };
  };
  const picked = [];
  const seen = new Set();
  const add = (e) => {
    const item = toItem(e);
    const key = String(item.text || '').toLowerCase();
    if (!key || seen.has(key) || picked.length >= 6) return;
    seen.add(key);
    picked.push(item);
  };
  const extras = events.filter((e) => special.test(String(e.text || '')));
  selected.slice(0, 4).forEach(add);
  extras.slice(0, 2).forEach(add);
  selected.slice(4).forEach(add);
  extras.slice(2).forEach(add);
  events.forEach(add);
  return picked.slice(0, 6);
}
function arenaMonterreyEvents(json) {
  const rows = Array.isArray(json) ? json : ((json && (json.events || json.data)) || []);
  const out = [];
  for (const event of rows) {
    const title = clean(event.title);
    if (!title) continue;
    for (const d of (event.event_dates || [])) {
      const date = String(d.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      out.push({
        title: title,
        date: date,
        time: d.date && d.date.includes('T') ? d.date.slice(11, 16) : '',
        venue: 'Arena Monterrey',
        city: 'Monterrey',
        category: 'Arena',
        url: d.link_to_tickets || event.link_to_tickets || 'https://www.arenamonterrey.com/cartelera',
        source: 'Arena Monterrey'
      });
    }
  }
  if (!out.length) throw new Error('Arena Monterrey: sin eventos');
  return out;
}

function concerts50Events(html) {
  const blocks = parseJsonLdScripts(html);
  const events = blocks.filter((x) => x && x['@type'] === 'MusicEvent').map((e) => {
    const start = String(e.startDate || '');
    const address = (e.location && e.location.address) || {};
    return {
      title: clean(e.name),
      date: start.slice(0, 10),
      time: start.includes('T') ? start.slice(11, 16) : '',
      venue: clean((e.location && e.location.name) || ''),
      city: clean(address.addressLocality || ''),
      category: 'Concierto',
      url: e.url || '',
      image: e.image && e.image[0] ? e.image[0] : '',
      source: 'Concerts50'
    };
  }).filter((e) => e.title && e.date);
  if (!events.length) throw new Error('Concerts50: sin eventos');
  return events;
}

function funcheapEvents(html, sourceName, weekendOnly) {
  const onlyWeekend = weekendOnly !== false;
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)];
  const out = [];
  for (const row of rows) {
    const block = row[1];
    const date = (block.match(/data-event-date="([^"]+)"/) || [])[1];
    if (!date) continue;
    const end = (block.match(/data-event-date-end="([^"]+)"/) || [])[1] || '';
    const linkMatch = block.match(/<a[^>]*href="([^"]+)"[^>]*title="([^"]*)"/) ||
                      block.match(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!linkMatch) continue;
    const url = decodeEntities(linkMatch[1]);
    const title = clean(linkMatch[2]);
    if (!title) continue;
    const text = clean(block);
    const isFree = /\bFREE\b/i.test(text) && !/\$\s?\d/.test(text);
    if (!isFree) continue;
    const hay = (title + ' ' + url).toLowerCase();
    let city = '';
    if (hay.includes('oakland')) city = 'Oakland';
    else if (hay.includes('alameda')) city = 'Alameda';
    else if (hay.includes('san francisco') || /\bsf\b/.test(hay)) city = 'San Francisco';
    if (!city && (sourceName === 'sf' || sourceName === 'free' || sourceName === 'events')) city = 'San Francisco';
    if (!city) continue;
    if (sourceName === 'east-bay' && !/oakland|alameda/.test(hay)) continue;
    const dayDate = new Date(date.slice(0, 10) + 'T12:00:00');
    if (dayDate < TODAY || dayDate > MAX_DATE) continue;
    const dow = dayDate.getDay();
    if (onlyWeekend && ![0, 5, 6].includes(dow)) continue;
    out.push({
      title: title,
      date: date.replace(' ', 'T'),
      end: end.replace(' ', 'T'),
      time: date.slice(11, 16),
      city: city,
      price: 'GRATIS',
      free: true,
      url: url,
      source: funcheapSourceName(sourceName)
    });
  }

  // Las paginas de region usan tarjetas <div id="post-...">, no tablas.
  const cards = html.split(/(?=<div id="post-\d+")/).slice(1);
  for (const card of cards) {
    const date = (card.match(/data-event-date="([^"]+)"/) || [])[1];
    if (!date) continue;
    const end = (card.match(/data-event-date-end="([^"]+)"/) || [])[1] || '';
    const linkMatch = card.match(/<span class="title entry-title">[\s\S]*?<a[^>]*href="([^"]+)"[^>]*title="([^"]*)"/);
    if (!linkMatch) continue;
    const url = decodeEntities(linkMatch[1]);
    const title = clean(linkMatch[2]);
    if (!title) continue;
    const text = clean(card);
    const isFree = /\bFREE\b/i.test(text) && !/\$\s?\d/.test(text);
    if (!isFree) continue;
    const hay = (title + ' ' + url).toLowerCase();
    let city = '';
    if (sourceName === 'alameda') city = 'Alameda';
    else if (sourceName === 'oakland') city = 'Oakland';
    else if (hay.includes('oakland')) city = 'Oakland';
    else if (hay.includes('alameda')) city = 'Alameda';
    else if (hay.includes('san francisco') || /\bsf\b/.test(hay)) city = 'San Francisco';
    if (!city && (sourceName === 'sf' || sourceName === 'free' || sourceName === 'events')) city = 'San Francisco';
    if (!city) continue;
    if (sourceName === 'east-bay' && !/oakland|alameda/.test(hay)) continue;
    const dayDate = new Date(date.slice(0, 10) + 'T12:00:00');
    if (dayDate < TODAY || dayDate > MAX_DATE) continue;
    const dow = dayDate.getDay();
    if (onlyWeekend && ![0, 5, 6].includes(dow)) continue;
    out.push({
      title: title,
      date: date.replace(' ', 'T'),
      end: end.replace(' ', 'T'),
      time: date.slice(11, 16),
      city: city,
      price: 'GRATIS',
      free: true,
      url: url,
      source: funcheapSourceName(sourceName)
    });
  }
  return out;
}

function funcheapSourceName(sourceName) {
  if (sourceName === 'sf') return 'FunCheap SF';
  if (sourceName === 'free') return 'FunCheap Free';
  if (sourceName === 'events') return 'FunCheap SF';
  if (sourceName === 'alameda') return 'FunCheap Alameda';
  if (sourceName === 'oakland') return 'FunCheap Oakland';
  return 'FunCheap East Bay';
}

function dedupe(items, keyFn) {
  const seen = new Set();
  return items.filter((x) => {
    const key = keyFn(x);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function sortByDate(items) {
  return items.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.title).localeCompare(String(b.title)));
}

async function safe(key, fn) {
  try {
    const value = await fn();
    return { key: key, ok: true, value: value };
  } catch (err) {
    return { key: key, ok: false, error: err.message || String(err) };
  }
}

async function main() {
  const force = process.argv.includes('--force');
  const previous = readJson(CACHE, null);

  const sameDay = !!(previous && previous.generatedAt && new Date(previous.generatedAt).toDateString() === new Date().toDateString());
  if (!force && previous && previous.generatedAt && sameDay) {
    const age = Date.now() - Date.parse(previous.generatedAt);
    if (Number.isFinite(age) && age >= 0 && age < DAY) {
      console.log('[entretenimiento] cache fresco de hoy (' + Math.round(age / 3600000) + ' h). Nada que hacer.');
      return;
    }
  }

  console.log('[entretenimiento] actualizando fuentes...');

  const results = await Promise.all([
    safe('google_mx', async () => parseGoogleTrends(await fetchText('https://trends.google.com/trending/rss?geo=MX'))),
    safe('google_us', async () => parseGoogleTrends(await fetchText('https://trends.google.com/trending/rss?geo=US'))),
    safe('x_mx', async () => parseTrends24(await fetchText('https://trends24.in/mexico/'))),
    safe('x_us', async () => parseTrends24(await fetchText('https://trends24.in/united-states/'))),
    safe('rt_now', async () => parseRottenTomatoes(await fetchText('https://www.rottentomatoes.com/browse/movies_in_theaters/sort:newest'), 10)),
    safe('rt_upcoming', async () => parseRottenTomatoes(await fetchText('https://www.rottentomatoes.com/browse/movies_coming_soon/'), 10)),
    safe('rt_netflix', async () => parseRottenTomatoes(await fetchText('https://www.rottentomatoes.com/browse/movies_at_home/affiliates:netflix'), 10, 'Netflix')),
    safe('rt_prime', async () => parseRottenTomatoes(await fetchText('https://www.rottentomatoes.com/browse/movies_at_home/affiliates:prime-video'), 10, 'Prime Video')),
    safe('rt_apple', async () => parseRottenTomatoes(await fetchText('https://www.rottentomatoes.com/browse/movies_at_home/affiliates:apple-tv-plus'), 10, 'Apple TV')),
    safe('rt_max', async () => parseRottenTomatoes(await fetchText('https://www.rottentomatoes.com/browse/movies_at_home/affiliates:max'), 10, 'Max')),
    safe('rt_series', async () => parseRottenTomatoes(await fetchText('https://www.rottentomatoes.com/browse/tv_series_browse/sort:newest'), 10)),
    safe('news_us', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en'), null, 'en'), 8)),
    safe('news_mx', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss?hl=es-419&gl=MX&ceid=MX:es-419'), null, 'es'), 8)),
    safe('news_es', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss?hl=es&gl=ES&ceid=ES:es'), null, 'es'), 8)),
    safe('news_intl', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss/headlines/section/topic/WORLD?hl=es-419&gl=MX&ceid=MX:es-419'), null, 'es'), 8)),
    safe('news_geo_es', async () => pickGeopolitics(parseNewsRss(await fetchText('https://news.google.com/rss/search?q=geopol%C3%ADtica&hl=es-419&gl=MX&ceid=MX:es-419'), geopoliticsCategory, 'es'), 2)),
    safe('news_geo_en', async () => pickGeopolitics(parseNewsRss(await fetchText('https://news.google.com/rss/search?q=geopolitics&hl=en-US&gl=US&ceid=US:en'), geopoliticsCategory, 'en'), 2)),
    safe('news_mty', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss/search?q=Monterrey&hl=es-419&gl=MX&ceid=MX:es-419'), null, 'es'), 8)),
    safe('revista_us', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=en-US&gl=US&ceid=US:en'), entertainmentCategory, 'en'), 8)),
    safe('revista_mx', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=es-419&gl=MX&ceid=MX:es-419'), entertainmentCategory, 'es'), 8)),
    safe('revista_latam', async () => pickNews(parseNewsRss(await fetchText('https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=es-419&gl=US&ceid=US:es-419'), entertainmentCategory, 'es'), 8)),
    safe('openlib', async () => parseOpenLibrary(JSON.parse(await fetchText('https://openlibrary.org/search.json?q=subject%3Afiction&sort=new&limit=120')))),
    safe('gbooks_free', async () => {
      const terms = ['quijote', 'La Regenta Clarín', 'Fortunata y Jacinta', 'Don Juan Tenorio Zorrilla', 'El burlador de Sevilla', 'La Celestina', 'La vida es sueño', 'Pepita Jiménez', 'Poesías Bécquer', 'María Jorge Isaacs', 'La barraca Blasco Ibáñez', 'Campos de Castilla Machado', 'Fuente Ovejuna'];
      const pages = await Promise.all(terms.map((term) => fetchText('https://books.google.com/books/feeds/volumes?q=' + encodeURIComponent(term) + '&max-results=20', 15000).catch(() => '')));
      return parseGoogleFree(pages);
    }),
    safe('eb_free', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/mexico--monterrey/free/'), 'Gratis', true)),
    safe('eb_cdmx_free', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/mexico--ciudad-de-mexico/free/'), 'Gratis', true)),
    safe('eb_cdmx_theater', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/mexico--ciudad-de-mexico/theater/'), 'Teatro')),
    safe('eb_cdmx_music', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/mexico--ciudad-de-mexico/music/'), 'Música')),
    safe('eb_lv_free', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/nv--las-vegas/free/'), 'Gratis', true)),
    safe('eb_lv_music', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/nv--las-vegas/music/'), 'Música')),
    safe('eb_lv_arts', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/nv--las-vegas/arts/'), 'Artes')),
    safe('eb_sf_music', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/ca--san-francisco/music/'), 'Música')),
    safe('eb_sf_theater', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/ca--san-francisco/theater/'), 'Teatro')),
    safe('efemerides', async () => {
      const mm = String(NOW.getMonth() + 1).padStart(2, '0');
      const dd = String(NOW.getDate()).padStart(2, '0');
      const selected = JSON.parse(await fetchText('https://api.wikimedia.org/feed/v1/wikipedia/es/onthisday/selected/' + mm + '/' + dd));
      let events = { events: [] };
      try { events = JSON.parse(await fetchText('https://api.wikimedia.org/feed/v1/wikipedia/es/onthisday/events/' + mm + '/' + dd)); } catch (e) {}
      return parseEfemerides(selected, events);
    }),
    safe('eb_theater', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/mexico--monterrey/theater/'), 'Teatro')),
    safe('eb_music', async () => eventbriteEvents(await fetchText('https://www.eventbrite.com/d/mexico--monterrey/music/'), 'Música')),
    safe('arena_mty', async () => arenaMonterreyEvents(JSON.parse(await fetchText('https://api.arenamonterrey.com/next_event_dates?page=1&zignia=false&page_size=100&month_filter=0&year_filter=0&location=10&category_filter=0')))),
    safe('concerts50', async () => concerts50Events(await fetchText('https://concerts50.com/es/mexico/monterrey'))),
    safe('fc_east', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/events/east-bay/'), 'east-bay')),
    safe('fc_sf', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/events/san-francisco/'), 'sf')),
    safe('fc_free', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/free-events/'), 'free')),
    safe('fc_events', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/events/'), 'events')),
    safe('fc_sf_all', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/events/san-francisco/'), 'sf', false)),
    safe('fc_free_all', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/free-events/'), 'free', false)),
    safe('fc_events_all', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/events/'), 'events', false)),
    safe('fc_alameda', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/region/alameda/'), 'alameda')),
    safe('fc_oakland', async () => funcheapEvents(await fetchText('https://sf.funcheap.com/region/oakland/'), 'oakland'))
  ]);

  const byKey = Object.fromEntries(results.map((r) => [r.key, r]));
  const ok = (key) => byKey[key] && byKey[key].ok;
  const val = (key) => (ok(key) ? byKey[key].value : []);

  const sources = {};
  for (const r of results) sources[r.key] = r.ok ? { ok: true } : { ok: false, error: r.error };

  const prevHashtags = (previous && previous.hashtags) || {};
  const hashtags = {
    google_mx: ok('google_mx') ? val('google_mx') : (prevHashtags.google_mx || []),
    google_us: ok('google_us') ? val('google_us') : (prevHashtags.google_us || []),
    x_mx: ok('x_mx') ? val('x_mx') : (prevHashtags.x_mx || []),
    x_us: ok('x_us') ? val('x_us') : (prevHashtags.x_us || []),
    suggested: SUGGESTED
  };

  const prevMovies = (previous && previous.movies) || {};
  const markNew = (list, prevList) => {
    const prev = new Set((prevList || []).map((x) => String(x.title || '').toLowerCase()));
    return (list || []).slice(0, 10).map((x) => Object.assign({}, x, { isNew: prev.size > 0 && !prev.has(String(x.title || '').toLowerCase()) }));
  };
  const streamBuckets = ['rt_netflix', 'rt_prime', 'rt_apple', 'rt_max'].map((k) => ok(k) ? val(k) : []);
  const streaming = [];
  for (let i = 0; i < 10 && streaming.length < 10; i++) {
    for (const bucket of streamBuckets) {
      const item = bucket[i];
      if (!item) continue;
      if (streaming.some((x) => String(x.title || '').toLowerCase() === String(item.title || '').toLowerCase())) continue;
      streaming.push(item);
      if (streaming.length >= 10) break;
    }
  }
  const movies = {
    now: markNew(ok('rt_now') ? val('rt_now') : (prevMovies.now || []), prevMovies.now),
    upcoming: markNew(ok('rt_upcoming') ? val('rt_upcoming') : (prevMovies.upcoming || []), prevMovies.upcoming),
    streaming: markNew(streaming.length ? streaming : (prevMovies.streaming || []), prevMovies.streaming),
    series: markNew(ok('rt_series') ? val('rt_series') : (prevMovies.series || []), prevMovies.series),
    books: markNew(ok('openlib') ? val('openlib') : (prevMovies.books || []), prevMovies.books),
    free: markNew(ok('gbooks_free') ? val('gbooks_free') : (prevMovies.free || []), prevMovies.free)
  };
  await attachSynopses(movies);
  await attachBookDescriptions(movies.books);

  const prevNews = (previous && previous.news) || {};
  const prevIntl = prevNews.intl || [];
  const geoEs = ok('news_geo_es') ? val('news_geo_es') : [];
  const geoEn = ok('news_geo_en') ? val('news_geo_en') : [];
  const geo = mixNews(geoEs, geoEn, 3);
  const intlBase = ok('news_intl') ? val('news_intl') : prevIntl.filter((x) => x.category !== 'Geopol\u00edtica');
  const intlMixed = geo.length ? mixNews(intlBase, geo, 10) : (ok('news_intl') ? intlBase : prevIntl);
  const news = {
    us: ok('news_us') ? val('news_us') : (prevNews.us || []),
    mx: ok('news_mx') ? val('news_mx') : (prevNews.mx || []),
    es: ok('news_es') ? val('news_es') : (prevNews.es || []),
    intl: intlMixed,
    mty: ok('news_mty') ? val('news_mty') : (prevNews.mty || [])
  };

  const prevRevista = (previous && previous.revista) || {};
  const revista = {
    us: ok('revista_us') ? val('revista_us') : (prevRevista.us || []),
    mx: ok('revista_mx') ? val('revista_mx') : (prevRevista.mx || []),
    latam: ok('revista_latam') ? val('revista_latam') : (prevRevista.latam || [])
  };

  const previousHeadlines = previousHeadlineMap(previous);
  await translateHeadlines(news.us, 'en', previousHeadlines);
  await translateHeadlines(news.mx, 'es', previousHeadlines);
  await translateHeadlines(news.es, 'es', previousHeadlines);
  await translateHeadlines(news.intl, 'es', previousHeadlines);
  await translateHeadlines(news.mty, 'es', previousHeadlines);
  await translateHeadlines(revista.us, 'en', previousHeadlines);
  await translateHeadlines(revista.mx, 'es', previousHeadlines);
  await translateHeadlines(revista.latam, 'es', previousHeadlines);

  const mty = dedupe(
    [...val('eb_free'), ...val('concerts50'), ...val('eb_theater'), ...val('eb_music')]
      .filter((e) => {
        if (!e.date || e.date < TODAY_ISO) return false;
        if (!MTY_METRO.test(e.city || '')) return false;
        if (/cancel(l)?ed|postponed|suspendid/i.test(e.title)) return false;
        if (e.free) return ENT_RE.test(e.title) && !MTY_FREE_EXCLUDE.test(e.title);
        return !NOT_SHOW.test(e.title);
      }),
    (e) => (e.title + '|' + e.date).toLowerCase()
  );
  const isConcert = (e) => e.category === 'Concierto' || e.category === 'Música' || e.source === 'Concerts50';
  const arenaAll = sortByDate(dedupe(
    val('arena_mty').filter((e) => e.date >= TODAY_ISO),
    (e) => (e.title + '|' + e.date).toLowerCase()
  )).slice(0, 24);
  const arenaPick = arenaAll.slice(0, 2);

  const mtyFreeLive = mty.filter((e) => e.free);
  const mtyFreeFallback = MTY_FREE_FALLBACK.filter((e) => e.date >= TODAY_ISO);
  const mtyFree = sortByDate(dedupe([...mtyFreeLive, ...mtyFreeFallback], (e) => (e.title + '|' + e.date).toLowerCase())).slice(0, 3);
  const mtyOthers = sortByDate(mty.filter((e) => !e.free && !isConcert(e))).slice(0, 3);
  const mtyConcerts = sortByDate(mty.filter((e) => !e.free && isConcert(e))).slice(0, 5);
  const pickedMty = [...mtyFree, ...arenaPick];
  const seenMty = new Set(pickedMty.map((e) => (e.title + '|' + e.date).toLowerCase()));
  for (const e of sortByDate([...mtyConcerts, ...mtyOthers])) {
    if (pickedMty.length >= 8) break;
    const key = (e.title + '|' + e.date).toLowerCase();
    if (seenMty.has(key)) continue;
    pickedMty.push(e);
    seenMty.add(key);
  }
  const monterrey = sortByDate(pickedMty);
  const monterreyFinal = monterrey.length ? monterrey : ((previous && previous.monterrey) || []);
  const arenaFinal = arenaAll.length ? arenaAll : ((previous && previous.arenaMonterrey) || []);

  const bay = dedupe(
    [...val('fc_east'), ...val('fc_sf'), ...val('fc_free'), ...val('fc_events'), ...val('fc_alameda'), ...val('fc_oakland')]
      .filter((e) => !/cancel(l)?ed|postponed|suspendid/i.test(e.title)),
    (e) => (e.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + '|' + e.city.toLowerCase())
  );
  const pickedBay = [];
  for (const city of ['Oakland', 'Alameda', 'San Francisco']) {
    pickedBay.push(...bay.filter((e) => e.city === city).slice(0, 2));
  }
  const restBay = bay.filter((e) => !pickedBay.includes(e));
  const chosenBay = pickedBay.slice();
  for (const e of sortByDate(restBay)) {
    if (chosenBay.length >= 6) break;
    chosenBay.push(e);
  }
  const bayArea = sortByDate(chosenBay);
  const bayAreaFinal = bayArea.length ? bayArea : ((previous && previous.bayArea) || []);

  const cityPick = (keys, cityRe, max) => {
    const raw = keys.flatMap((k) => val(k));
    const picked = dedupe(raw.filter((e) => {
      if (!e.date || e.date < TODAY_ISO) return false;
      if (!cityRe.test(e.city || '')) return false;
      if (/cancel(l)?ed|postponed|suspendid/i.test(e.title)) return false;
      if (e.free) return ENT_RE.test(e.title) && !MTY_FREE_EXCLUDE.test(e.title) && !CITY_BAD.test(e.title);
      return !CITY_BAD.test(e.title) && !NOT_SHOW.test(e.title);
    }), (e) => (e.title + '|' + e.date).toLowerCase());
    return sortByDate(picked).slice(0, max || 8);
  };

  const cdmx = cityPick(['eb_cdmx_free', 'eb_cdmx_theater', 'eb_cdmx_music'], /ciudad de m[eé]xico|cdmx|distrito federal|mexico city/i, 8);
  const vegas = cityPick(['eb_lv_free', 'eb_lv_music', 'eb_lv_arts'], /las vegas/i, 8);
  const sf = cityPick(['eb_sf_music', 'eb_sf_theater', 'fc_sf', 'fc_free', 'fc_events', 'fc_sf_all', 'fc_free_all', 'fc_events_all'], /san francisco/i, 8);
  const prevCities = (previous && previous.cities) || {};
  const cleanCity = (list) => list.filter((e) => {
    if (!e.title || CITY_BAD.test(e.title)) return false;
    if (e.free) return ENT_RE.test(e.title) && !MTY_FREE_EXCLUDE.test(e.title);
    return true;
  });
  const sfFallback = dedupe(
    (prevCities['San Francisco'] || []).concat((bayAreaFinal || []).filter((e) => /san francisco/i.test(e.city || ''))),
    (e) => (e.title + '|' + e.date).toLowerCase()
  );
  const cities = {
    Monterrey: monterreyFinal,
    CDMX: cdmx.length ? cdmx : cleanCity(prevCities.CDMX || []),
    'Las Vegas': vegas.length ? vegas : cleanCity(prevCities['Las Vegas'] || []),
    'San Francisco': sf.length ? sf : dedupe(sfFallback, (e) => (e.title + '|' + e.date).toLowerCase())
  };

  const efemerides = ok('efemerides') ? val('efemerides') : ((previous && previous.efemerides) || []);

  const data = {
    generatedAt: new Date().toISOString(),
    sources: sources,
    hashtags: hashtags,
    movies: movies,
    monterrey: monterreyFinal,
    arenaMonterrey: arenaFinal,
    bayArea: bayAreaFinal,
    cities: cities,
    news: news,
    revista: revista,
    efemerides: efemerides,
    efemeridesDate: fmtDate(NOW)
  };

  writeJson(CACHE, data);

  console.log('[entretenimiento] listo: ' +
    'X MX ' + hashtags.x_mx.length + ', X US ' + hashtags.x_us.length +
    ', Google MX ' + hashtags.google_mx.length + ', Google US ' + hashtags.google_us.length +
    ', cine ' + movies.now.length + '/' + movies.upcoming.length +
    ', MTY ' + monterreyFinal.length + ', Arena ' + arenaFinal.length + ', CDMX ' + cities.CDMX.length + ', LV ' + cities['Las Vegas'].length + ', SF ' + cities['San Francisco'].length + ', Efem ' + efemerides.length + ', Bay Area ' + bayAreaFinal.length);
  const failed = results.filter((r) => !r.ok);
  if (failed.length) console.log('[entretenimiento] fuentes con error: ' + failed.map((r) => r.key).join(', '));
}

main().catch((err) => {
  console.error('[entretenimiento] error fatal:', err.message || err);
  process.exit(1);
});

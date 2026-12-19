const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Try loading .env from this folder first, then fall back to parent (suitorg root)
const localEnv = path.join(__dirname, '.env');
const parentEnv = path.join(__dirname, '..', '.env');
if (fs.existsSync(localEnv)) {
    require('dotenv').config({ path: localEnv });
} else if (fs.existsSync(parentEnv)) {
    require('dotenv').config({ path: parentEnv });
}

// ── Config ──────────────────────────────────────────────────────────────────
const GOOGLE_MAPS_KEY = process.env.GOOGLE_MAPS_API_KEY;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OUTPUT_DIR = path.join(__dirname, 'reportes');
let llamadasGoogle = 0; // llamadas consumidas a Places API (New) en esta corrida

// ── Helpers ─────────────────────────────────────────────────────────────────
function httpGet(url, isJson = true, redirectsLeft = 3) {
    return new Promise((resolve, reject) => {
        if (redirectsLeft < 0) return reject(new Error('Demasiadas redirecciones'));
        const client = url.startsWith('https') ? https : http;
        const req = client.get(url, {
            headers: { 'User-Agent': 'SuitOrg-Prospect/1.0' },
            timeout: 10000,
        }, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                res.resume();
                const next = new URL(res.headers.location, url).toString();
                return resolve(httpGet(next, isJson, redirectsLeft - 1));
            }
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode >= 400) return reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
                if (!isJson) return resolve(data);
                try { resolve(JSON.parse(data)); } catch { resolve(null); }
            });
        });
        req.on('timeout', () => req.destroy(new Error('Timeout 10s')));
        req.on('error', reject);
    });
}

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

function slugify(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function now() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

// ── Supabase ────────────────────────────────────────────────────────────────
function getSupabase() {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
        console.error('❌ SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY requeridos en .env');
        process.exit(1);
    }
    return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
}

async function listIndustrias() {
    const supabase = getSupabase();
    const { data, error } = await supabase
        .from('industrias')
        .select('*, nichos(*)')
        .eq('activo', true)
        .order('categoria');

    if (error) {
        console.error('❌ Error al leer industrias:', error.message);
        process.exit(1);
    }
    return data;
}

// Acepta tanto el valor slug (`restaurantes`) como la etiqueta humana
// (`Restaurantes y Comida Rápida`). El fallback no pasa por PostgREST .or()
// para no tener que escapar comas/paréntesis de la etiqueta.
async function findNicho(valor) {
    const supabase = getSupabase();
    const select = '*, industrias!inner(categoria)';
    const { data: byValor, error } = await supabase
        .from('nichos')
        .select(select)
        .eq('valor', valor)
        .eq('activo', true)
        .maybeSingle();

    if (error) {
        console.error('❌ Error al buscar nicho:', error.message);
        process.exit(1);
    }
    if (byValor) return byValor;

    const { data: todos, error: err2 } = await supabase
        .from('nichos')
        .select(select)
        .eq('activo', true);
    if (err2) {
        console.error('❌ Error al buscar nicho:', err2.message);
        process.exit(1);
    }
    const buscado = String(valor).trim().toLowerCase();
    return (todos || []).find(n => (n.etiqueta || '').trim().toLowerCase() === buscado) || null;
}

// ── Google Places API (New) ─────────────────────────────────────────────────
// Legacy (`/maps/api/place/textsearch/json`) ya no puede habilitarse en
// proyectos GCP nuevos (oct-2026). Text Search (New) devuelve los detalles
// completos, así que se elimina el loop de Place Details: ~20 llamadas menos
// por corrida. Field mask = solo facturamos lo que pedimos.
const FIELD_MASK = [
    'places.id', 'places.displayName', 'places.formattedAddress',
    'places.nationalPhoneNumber', 'places.internationalPhoneNumber',
    'places.websiteUri', 'places.rating', 'places.userRatingCount',
    'places.types', 'places.primaryTypeDisplayName', 'places.editorialSummary',
    'places.location', 'places.googleMapsUri', 'places.regularOpeningHours',
    'places.priceLevel', 'places.businessStatus', 'places.reviews',
    'nextPageToken',
].join(',');

const PRICE_LEVEL = {
    PRICE_LEVEL_INEXPENSIVE: 1,
    PRICE_LEVEL_MODERATE: 2,
    PRICE_LEVEL_EXPENSIVE: 3,
    PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

function httpPost(url, body, headers) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = https.request(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data),
                'User-Agent': 'SuitOrg-Prospect/1.0',
                ...headers,
            },
            timeout: 20000,
        }, (res) => {
            let raw = '';
            res.on('data', c => raw += c);
            res.on('end', () => {
                let json = null;
                try { json = JSON.parse(raw); } catch { /* sin JSON */ }
                if (res.statusCode >= 400) {
                    const msg = (json && json.error && json.error.message) || raw.slice(0, 300);
                    return reject(new Error(`Google Places HTTP ${res.statusCode}: ${msg}`));
                }
                resolve(json);
            });
        });
        req.on('timeout', () => req.destroy(new Error('Google Places timeout (20s)')));
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

// Normaliza el shape de Places API (New) al shape legacy que ya entienden
// analyzeStrengths / inferTargetAudience / analyzeDigitalPresence / etc.
function fromNewPlace(p) {
    return {
        place_id: p.id,
        name: (p.displayName && p.displayName.text) || '',
        formatted_address: p.formattedAddress || '',
        formatted_phone_number: p.nationalPhoneNumber || '',
        international_phone_number: p.internationalPhoneNumber || '',
        website: p.websiteUri || '',
        rating: p.rating,
        user_ratings_total: p.userRatingCount || 0,
        types: p.types || [],
        primary_type: (p.primaryTypeDisplayName && p.primaryTypeDisplayName.text) || '',
        editorial_summary: p.editorialSummary ? { overview: p.editorialSummary.text } : undefined,
        opening_hours: p.regularOpeningHours,
        price_level: PRICE_LEVEL[p.priceLevel],
        business_status: p.businessStatus,
        url: p.googleMapsUri || '',
        location: p.location
            ? { lat: p.location.latitude, lng: p.location.longitude }
            : null,
        reviews: (p.reviews || []).map(r => ({
            text: typeof r.text === 'string' ? r.text : (r.text && r.text.text) || '',
            author_name: (r.authorAttribution && r.authorAttribution.displayName) || '',
        })),
    };
}

async function searchText(textQuery, pageToken) {
    if (!GOOGLE_MAPS_KEY) {
        console.error('❌ GOOGLE_MAPS_API_KEY no está configurada en .env');
        process.exit(1);
    }
    const body = { textQuery, languageCode: 'es', maxResultCount: 20 };
    if (pageToken) body.pageToken = pageToken;
    llamadasGoogle++;
    return httpPost('https://places.googleapis.com/v1/places:searchText', body, {
        'X-Goog-Api-Key': GOOGLE_MAPS_KEY,
        'X-Goog-FieldMask': FIELD_MASK,
    });
}

// 1 query por término (no una query gigante con 5 sinónimos pegados),
// paginación hasta 3 páginas y dedupe por place_id.
async function searchAll(searchTerms, ciudad, zona) {
    const seen = new Set();
    const out = [];
    for (const term of searchTerms) {
        const q = zona ? `${term} en ${zona}, ${ciudad}` : `${term} en ${ciudad}`;
        console.log(`  🔍 Buscando: "${q}"`);
        let token = null;
        let pages = 0;
        do {
            const res = await searchText(q, token);
            for (const raw of (res.places || [])) {
                const p = fromNewPlace(raw);
                if (!p.place_id || seen.has(p.place_id)) continue;
                seen.add(p.place_id);
                out.push(p);
            }
            token = res.nextPageToken || null;
            pages++;
            if (token) await sleep(2000); // Google exige espera antes de reusar el token
        } while (token && pages < 3);
    }
    return out;
}

function haversineKm(a, b) {
    const R = 6371;
    const rad = d => d * Math.PI / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2
        + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

function median(nums) {
    const s = [...nums].sort((x, y) => x - y);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Radio sin costo extra: el centro se deriva de las coordenadas que la propia
// respuesta ya trae (gratis) y el filtro corre en cliente. 0 llamadas añadidas.
function filterByRadius(places, radiusKm) {
    const conLoc = places.filter(p => p.location);
    if (!radiusKm || conLoc.length < 2) return places;
    const anchor = {
        lat: median(conLoc.map(p => p.location.lat)),
        lng: median(conLoc.map(p => p.location.lng)),
    };
    const kept = places.filter(p => !p.location || haversineKm(anchor, p.location) <= radiusKm);
    const fuera = places.length - kept.length;
    if (fuera > 0) {
        console.log(`  📏 Radio ${radiusKm} km: ${fuera} fuera del área descartados (${kept.length} conservados)`);
    }
    return kept;
}

async function extractSocialFromWebsite(website) {
    if (!website) return {};
    try {
        const html = await httpGet(website, false);
        const social = {};
        const patterns = {
            facebook: /(?:https?:\/\/)?(?:www\.)?facebook\.com\/[a-zA-Z0-9._-]+/gi,
            instagram: /(?:https?:\/\/)?(?:www\.)?instagram\.com\/[a-zA-Z0-9._-]+/gi,
            twitter: /(?:https?:\/\/)?(?:www\.)?(?:twitter|x)\.com\/[a-zA-Z0-9_]+/gi,
            tiktok: /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[a-zA-Z0-9._-]+/gi,
            youtube: /(?:https?:\/\/)?(?:www\.)?youtube\.com\/(?:c|channel|user|@)[a-zA-Z0-9_-]+/gi,
            linkedin: /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9_-]+/gi,
            whatsapp: /(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com)\/[a-zA-Z0-9]+/gi,
        };
        for (const [platform, pattern] of Object.entries(patterns)) {
            const matches = html.match(pattern);
            if (matches && matches.length > 0) {
                social[platform] = [...new Set(matches)][0];
            }
        }
        return social;
    } catch {
        return {};
    }
}

function analyzeDigitalPresence(place, social) {
    let score = 0;
    if (place.website) score += 2;
    if (place.formatted_phone_number) score += 1;
    if (place.rating) score += 1;
    if ((place.user_ratings_total || 0) >= 10) score += 1;
    if ((place.user_ratings_total || 0) >= 50) score += 1;
    if (Object.keys(social).length >= 2) score += 2;
    else if (Object.keys(social).length >= 1) score += 1;
    if (place.editorial_summary) score += 1;
    if (place.opening_hours) score += 1;

    if (score >= 7) return 'Alta';
    if (score >= 4) return 'Media';
    return 'Baja';
}

function analyzeStrengths(place) {
    if (!place.reviews || place.reviews.length === 0) return ['Sin reseñas disponibles'];
    const strengths = [];
    const mentions = {};

    const keywords = {
        'Atención/Servicio': ['atención', 'servicio', 'amable', 'trato', 'personal', 'profesional', 'excelente atención'],
        'Calidad/Precio': ['calidad', 'precio', 'económico', 'barato', 'caro', 'relación calidad'],
        'Rapidez': ['rápido', 'rapidez', 'entrega', 'pronto', 'velocidad'],
        'Ubicación': ['ubicación', 'cerca', 'acceso', 'estacionamiento', 'llegar'],
        'Limpieza': ['limpio', 'limpieza', 'higiene', 'ordenado'],
        'Variedad': ['variedad', 'opciones', 'diversidad', 'amplio'],
        'Recomendación': ['recomiendo', 'recomendado', 'volvería', 'repetiré', 'excelente'],
    };

    for (const review of place.reviews.slice(0, 20)) {
        const text = (review.text || '').toLowerCase();
        for (const [category, words] of Object.entries(keywords)) {
            for (const word of words) {
                if (text.includes(word)) {
                    mentions[category] = (mentions[category] || 0) + 1;
                    break;
                }
            }
        }
    }

    const sorted = Object.entries(mentions).sort((a, b) => b[1] - a[1]);
    for (const [cat, count] of sorted.slice(0, 3)) {
        strengths.push(`${cat} (${count} menciones)`);
    }
    return strengths.length > 0 ? strengths : ['Análisis general positivo (basado en reseñas)'];
}

function detectSocialFromPlace(place) {
    const social = {};
    const text = [
        place.editorial_summary?.overview || '',
        place.name || '',
        ...(place.reviews || []).map(r => r.text || '')
    ].join(' ').toLowerCase();

    if (/facebook\.com|fb\.com|fb\.me/i.test(text)) social.facebook = 'mencionado en perfil';
    if (/instagram\.com|ig\.com/i.test(text)) social.instagram = 'mencionado en perfil';
    if (/(?:twitter|x)\.com/i.test(text)) social.twitter = 'mencionado en perfil';
    if (/tiktok\.com/i.test(text)) social.tiktok = 'mencionado en perfil';
    return social;
}

function inferTargetAudience(place, nicho) {
    const audiences = new Set();
    const text = [
        place.editorial_summary?.overview || '',
        place.name || '',
        ...(place.reviews || []).map(r => r.text || '')
    ].join(' ').toLowerCase();

    const indicators = {
        'Familias': ['familia', 'niños', 'hijos', 'familiar'],
        'Jóvenes': ['joven', 'juvenil', 'estudiante', 'universidad'],
        'Profesionales': ['ejecutivo', 'oficina', 'corporativo', 'empresa', 'trabajo'],
        'Turistas': ['turista', 'visitante', 'viajero', 'foráneo'],
        'Cliente local': ['vecino', 'local', 'colonia', 'cerca de casa'],
        'Cliente premium': ['exclusivo', 'premium', 'lujo', 'gourmet', 'alta calidad'],
    };

    for (const [audience, words] of Object.entries(indicators)) {
        for (const word of words) {
            if (text.includes(word)) {
                audiences.add(audience);
                break;
            }
        }
    }

    if (audiences.size === 0) {
        if (place.price_level >= 3) audiences.add('Cliente premium');
        else audiences.add('Público general');
    }

    return [...audiences];
}

function getWhatsapp(place) {
    const phone = place.international_phone_number || place.formatted_phone_number || '';
    const cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.length >= 10) return `https://wa.me/${cleaned}`;
    return '';
}

function formatCell(text) {
    if (!text) return '—';
    return String(text)
        .replace(/\|/g, '\\|')   // rompe la tabla Markdown
        .replace(/\r?\n/g, ' ')  // rompe la fila
        .replace(/"/g, '""');
}

// Escritura CSV a mano: sin dependencias. Todo entre comillas para que
// comas, saltos de línea y comillas dentro del dato no rompan el archivo.
function csvCell(value) {
    if (value === null || value === undefined) return '""';
    const s = String(value).replace(/\r?\n/g, ' ');
    return `"${s.replace(/"/g, '""')}"`;
}

function csvRow(values) {
    return values.map(csvCell).join(',');
}

// ── Selftest (sin red, sin API key) ─────────────────────────────────────────
// Cubre la lógica no trivial introducida en la Fase 2: escape de celdas,
// distancia, radio, mediana y el mapeo New -> legacy.
function runSelfTest() {
    const assert = require('assert');

    // formatCell: | y saltos de línea rompen la tabla Markdown
    assert.strictEqual(formatCell('a|b'), 'a\\|b');
    assert.strictEqual(formatCell('l1\nl2'), 'l1 l2');
    assert.strictEqual(formatCell('l1\r\nl2'), 'l1 l2');
    assert.strictEqual(formatCell(''), '—');
    assert.strictEqual(formatCell(null), '—');

    // csvCell: comillas, comas y saltos no rompen el archivo
    assert.strictEqual(csvCell('hola'), '"hola"');
    assert.strictEqual(csvCell('a,b'), '"a,b"');
    assert.strictEqual(csvCell('dijo "si"'), '"dijo ""si"""');
    assert.strictEqual(csvCell('l1\nl2'), '"l1 l2"');
    assert.strictEqual(csvCell(null), '""');
    assert.strictEqual(csvRow(['a', 'b,c']), '"a","b,c"');

    // haversine: 1 grado de latitud ~111.19 km
    const d = haversineKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    assert.ok(Math.abs(d - 111.19) < 0.5, `1 grado = ${d.toFixed(2)} km`);
    assert.strictEqual(haversineKm({ lat: 0, lng: 0 }, { lat: 0, lng: 0 }), 0);

    // median
    assert.strictEqual(median([3, 1, 2]), 2);
    assert.strictEqual(median([4, 1, 3, 2]), 2.5);

    // filterByRadius: el4to punto está a ~90 km y debe salir
    const lugares = [
        { location: { lat: 25.680, lng: -100.310 } },
        { location: { lat: 25.690, lng: -100.320 } },
        { location: { lat: 25.685, lng: -100.315 } },
        { location: { lat: 26.500, lng: -100.000 } },
    ];
    assert.strictEqual(filterByRadius(lugares, 5).length, 3);
    // sin radio no se filtra nada
    assert.strictEqual(filterByRadius(lugares, 0).length, 4);

    // fromNewPlace: shape de Places API (New) -> legacy de las heuristicas
    const legacy = fromNewPlace({
        id: 'ChIJtest',
        displayName: { text: 'Cafe Norte' },
        formattedAddress: 'Av. Siempre Viva 1',
        nationalPhoneNumber: '8112345678',
        internationalPhoneNumber: '+528112345678',
        websiteUri: 'https://cafe.mx',
        rating: 4.5,
        userRatingCount: 120,
        types: ['cafe', 'establishment'],
        primaryTypeDisplayName: { text: 'Café' },
        editorialSummary: { text: 'Buen café' },
        location: { latitude: 25.68, longitude: -100.31 },
        googleMapsUri: 'https://maps.google.com/?cid=1',
        priceLevel: 'PRICE_LEVEL_MODERATE',
        regularOpeningHours: { weekdayDescriptions: ['lun: abierto'] },
        businessStatus: 'OPERATIONAL',
        reviews: [{ text: 'Excelente', authorAttribution: { displayName: 'Ana' } }],
    });
    assert.strictEqual(legacy.place_id, 'ChIJtest');
    assert.strictEqual(legacy.name, 'Cafe Norte');
    assert.strictEqual(legacy.website, 'https://cafe.mx');
    assert.strictEqual(legacy.formatted_phone_number, '8112345678');
    assert.strictEqual(legacy.international_phone_number, '+528112345678');
    assert.strictEqual(legacy.user_ratings_total, 120);
    assert.strictEqual(legacy.price_level, 2, 'PRICE_LEVEL_MODERATE -> 2');
    assert.strictEqual(legacy.editorial_summary.overview, 'Buen café');
    assert.strictEqual(legacy.location.lat, 25.68);
    assert.strictEqual(legacy.location.lng, -100.31);
    assert.strictEqual(legacy.url, 'https://maps.google.com/?cid=1');
    assert.strictEqual(legacy.reviews.length, 1);
    assert.strictEqual(legacy.reviews[0].text, 'Excelente');
    assert.strictEqual(legacy.reviews[0].author_name, 'Ana');

    // review con shape { text: { text } } (defensa)
    const r2 = fromNewPlace({ id: 'x', reviews: [{ text: { text: 'hola' } }] });
    assert.strictEqual(r2.reviews[0].text, 'hola');

    console.log('✅ selftest OK — formatCell, haversine, median, filterByRadius, fromNewPlace');
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main() {
    const args = {};
    const raw = process.argv.slice(2);

    for (let i = 0; i < raw.length; i++) {
        if (raw[i].startsWith('--')) {
            const key = raw[i].replace('--', '');
            const next = raw[i + 1];
            if (next && !next.startsWith('--')) {
                args[key] = next;
                i++;
            } else {
                args[key] = true;
            }
        }
    }

    if (args.selftest) {
        runSelfTest();
        return;
    }

    if (args.help || args.h || Object.keys(args).length === 0) {
        console.log(`
🔍 SuitOrg — Prospector Comercial
===================================
Uso: node prospect.js [opciones]

Opciones:
  --ciudad   TEXT    Ciudad a buscar (requerido)
  --nicho    TEXT    Nicho/industria (requerido, ver --list)
  --radio    NUM     Radio en km (default: 5)
  --zona     TEXT    Zona/colonia específica
  --especializacion TEXT  Especialización dentro del nicho
  --list             Listar industrias y nichos disponibles
  --selftest         Correr checks locales (sin API key ni red)
  --limite   NUM     Maximo de establecimientos a analizar (default: 20)
  --output   TEXT    Nombre del archivo de reporte
  --help             Mostrar esta ayuda

Ejemplos:
  node prospect.js --ciudad Monterrey --nicho restaurantes --radio 3
  node prospect.js --ciudad CDMX --nicho abogados --especializacion "Derecho Corporativo"
  node prospect.js --list
`);
        return;
    }

    if (args.list) {
        const industrias = await listIndustrias();
        console.log('\n📋 Industrias y Nichos disponibles en Supabase:\n');
        for (const ind of industrias) {
            console.log(`  ${ind.icono || '📦'} ${ind.categoria}`);
            for (const n of (ind.nichos || [])) {
                const esp = n.especializaciones?.length > 0 ? ` [${n.especializaciones.slice(0, 3).join(', ')}${n.especializaciones.length > 3 ? '...' : ''}]` : '';
                console.log(`    └ ${n.etiqueta} (${n.valor})${esp}`);
            }
        }
        console.log();
        return;
    }

    if (!args.ciudad || !args.nicho) {
        console.error('❌ --ciudad y --nicho son requeridos. Usa --help para ayuda.');
        process.exit(1);
    }

    const radio = parseInt(args.radio) || 5;
    const limite = parseInt(args.limite) || 20;
    const outputName = args.output || `prospectos_${slugify(args.ciudad)}_${slugify(args.nicho)}_${now()}`;
    const outputFile = path.join(OUTPUT_DIR, `${outputName}.md`);

    // ── Find niche in Supabase ──────────────────────────────────────────
    console.log(`\n🔎 Buscando nicho "${args.nicho}" en Supabase...`);
    const nichoData = await findNicho(args.nicho);
    if (!nichoData) {
        console.error(`❌ Nicho "${args.nicho}" no encontrado en Supabase. Usa --list para ver disponibles.`);
        process.exit(1);
    }
    console.log(`  ✅ ${nichoData.industrias?.categoria || '?'} > ${nichoData.etiqueta} (${nichoData.valor})`);

    const sinonimos = (nichoData.sinonimos || []).filter(Boolean);
    const searchTerms = [...sinonimos, args.nicho, args.especializacion].filter(Boolean).slice(0, 5);

    // ── Search Google Places (New) ─────────────────────────────────────
    console.log(`\n📍 Buscando establecimientos en ${args.ciudad}...`);
    const encontrados = filterByRadius(await searchAll(searchTerms, args.ciudad, args.zona), radio);
    const places = encontrados.slice(0, limite); // tope: cada sitio scrapea su web
    console.log(`  📊 ${encontrados.length} únicos · procesando ${places.length}`);

    if (places.length === 0) {
        console.log('  No se encontraron resultados. Intenta con otro nicho, ciudad o radio más amplio.');
        return;
    }

    // ── Analizar cada establecimiento (sin llamada extra: Text Search ya
    //    trae los detalles; solo se scrapea la web para redes sociales) ──
    console.log(`\n📋 Analizando cada establecimiento...`);
    const results = [];
    for (let i = 0; i < places.length; i++) {
        const details = places[i];
        process.stdout.write(`  [${i + 1}/${places.length}] ${details.name}... `);

        const social = await extractSocialFromWebsite(details.website);
        const socialFromPlace = detectSocialFromPlace(details);
        const allSocial = { ...socialFromPlace, ...social };

        const strengths = analyzeStrengths(details);
        const audience = inferTargetAudience(details, nichoData);
        const presence = analyzeDigitalPresence(details, allSocial);
        const whatsapp = getWhatsapp(details);
        const tipos = (details.types || []).filter(t => !t.startsWith('_') && t !== 'establishment');

        process.stdout.write('✅\n');

        results.push({
            nombre: details.name || '—',
            direccion: details.formatted_address || '',
            rating: details.rating || '—',
            totalReviews: details.user_ratings_total || 0,
            telefono: details.formatted_phone_number || '',
            whatsapp,
            website: details.website || '',
            redesSociales: allSocial,
            tipoNegocio: tipos.slice(0, 4).join(', ') || details.primary_type || '—',
            publicoObjetivo: audience,
            puntosFuertes: strengths,
            presenciaDigital: presence,
            googleUrl: details.url || `https://www.google.com/maps/place/?q=place_id:${details.place_id}`,
        });
    }

    // ── Generate Report ─────────────────────────────────────────────────
    console.log(`\n📝 Generando reporte...`);

    const lines = [
        `# Reporte de Prospección Comercial`,
        ``,
        `**Generado:** ${new Date().toLocaleString('es-MX')}`,
        `**Ciudad:** ${args.ciudad}${args.zona ? ` | **Zona:** ${args.zona}` : ''}`,
        `**Radio:** ${radio} km`,
        `**Industria:** ${nichoData.industrias?.categoria || '?'}`,
        `**Nicho:** ${nichoData.etiqueta} (${args.nicho})${args.especializacion ? ` | **Especialización:** ${args.especializacion}` : ''}`,
        `**Establecimientos encontrados:** ${results.length} de ${encontrados.length} totales`,
        ``,
        `---`,
        ``,
        `| Nombre del Negocio | Dirección Completa | Puntuación Google | N° Reseñas | Teléfono | WhatsApp | Redes Sociales | Tipo de Negocio | Público Objetivo | Puntos Fuertes (basados en reseñas) | Presencia Digital |`,
        `|---|---|---|---|---|---|---|---|---|---|---|`,
    ];

    for (const r of results) {
        const redes = Object.entries(r.redesSociales)
            .map(([k, v]) => `${k}: ${v}`)
            .join('; ') || '—';

        lines.push([
            formatCell(r.nombre),
            formatCell(r.direccion),
            r.rating,
            r.totalReviews,
            formatCell(r.telefono || '—'),
            formatCell(r.whatsapp || '—'),
            formatCell(redes),
            formatCell(r.tipoNegocio),
            formatCell(r.publicoObjetivo.join(', ')),
            formatCell(r.puntosFuertes.join('. ')),
            r.presenciaDigital,
        ].join(' | '));
    }

    lines.push(``);
    lines.push(`---`);
    lines.push(``);
    lines.push(`## Detalles por establecimiento`);
    lines.push(``);

    for (const r of results) {
        lines.push(`### ${r.nombre}`);
        lines.push(`- **Dirección:** ${r.direccion}`);
        lines.push(`- **Google Maps:** [Abrir en Maps](${r.googleUrl})`);
        if (r.telefono) lines.push(`- **Teléfono:** ${r.telefono}`);
        if (r.whatsapp) lines.push(`- **WhatsApp:** [Enviar mensaje](${r.whatsapp})`);
        if (r.website) lines.push(`- **Sitio web:** ${r.website}`);
        if (Object.keys(r.redesSociales).length > 0) {
            lines.push(`- **Redes sociales:**`);
            for (const [platform, url] of Object.entries(r.redesSociales)) {
                lines.push(`  - ${platform}: ${url}`);
            }
        }
        lines.push(`- **Tipo:** ${r.tipoNegocio}`);
        lines.push(`- **Público objetivo:** ${r.publicoObjetivo.join(', ')}`);
        lines.push(`- **Puntos fuertes:** ${r.puntosFuertes.join('. ')}`);
        lines.push(`- **Presencia digital:** ${r.presenciaDigital}`);
        lines.push(`- **Google Rating:** ${r.rating} ⭐ (${r.totalReviews} reseñas)`);
        lines.push(``);
    }

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    fs.writeFileSync(outputFile, lines.join('\n'), 'utf8');

    // ── CSV (mismas columnas que la tabla del Markdown) ────────────────
    const csvFile = outputFile.replace(/\.md$/, '.csv');
    const csvLines = [csvRow([
        'Nombre', 'Direccion', 'Puntuacion Google', 'N Resenas', 'Telefono',
        'WhatsApp', 'Redes Sociales', 'Tipo de Negocio', 'Publico Objetivo',
        'Puntos Fuertes', 'Presencia Digital', 'Google Maps',
    ])];
    for (const r of results) {
        csvLines.push(csvRow([
            r.nombre,
            r.direccion,
            r.rating,
            r.totalReviews,
            r.telefono,
            r.whatsapp,
            Object.entries(r.redesSociales).map(([k, v]) => `${k}: ${v}`).join('; '),
            r.tipoNegocio,
            r.publicoObjetivo.join(', '),
            r.puntosFuertes.join('. '),
            r.presenciaDigital,
            r.googleUrl,
        ]));
    }
    fs.writeFileSync(csvFile, csvLines.join('\r\n'), 'utf8');

    console.log(`\n✅ Reporte Markdown: ${outputFile}`);
    console.log(`✅ Reporte CSV:      ${csvFile}`);
    console.log(`📊 ${results.length} establecimientos analizados`);
    console.log(`☁️  Llamadas a Google Places en esta corrida: ${llamadasGoogle}\n`);
}

main().catch(err => {
    console.error('Error fatal:', err.message);
    process.exit(1);
});

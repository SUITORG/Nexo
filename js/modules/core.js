/**
 * SuitOrg Core Module - v16.5.5
 * ---------------------------------------------------------
 * Sincronización: 2026-03-25 04:30 PM (Self-Recovery)
 * ---------------------------------------------------------
 * Responsabilidad: Estado global, carga de datos y utilidades base.
 */

// logo_url puede traer segmentos etiquetados (logo:/hero:/oferta:/cta:) en
// cualquier posición del string, mezclados con el vector de Brief (industria:,
// nicho:, LAPVTFU:, ...) — así el orden del campo queda libre. Si no hay
// ninguna etiqueta, cae al formato clásico posicional "{logo}|{hero}|{oferta}|{cta}"
// (retrocompatible con los tenants que nunca agregaron etiquetas). Gemela de
// la copia en scripts/ssg-engine.mjs (Node, sin módulo compartido con el SPA).
function resolveLogoUrlParts(raw) {
    const segments = (raw || '').toString().trim().split('|').map(s => s.trim());
    const labeled = {};
    segments.forEach(seg => {
        const m = seg.match(/^(logo|hero|oferta|cta)\s*:\s*([\s\S]*)$/i);
        if (m) labeled[m[1].toLowerCase()] = m[2].trim();
    });
    if (Object.keys(labeled).length > 0) {
        return { logo: labeled.logo || '', hero: labeled.hero || '', oferta: labeled.oferta || '', cta: labeled.cta || '' };
    }
    return { logo: segments[0] || '', hero: segments[1] || '', oferta: segments[2] || '', cta: segments[3] || '' };
}

function parseOrigenPoliticas(raw) {
    const segments = (raw || '').toString().trim().split('|').map(s => s.trim());
    const labeled = {};
    segments.forEach(seg => {
        const m = seg.match(/^(op|presentacion|lp)\s*:\s*([\s\S]*)$/i);
        if (m) labeled[m[1].toLowerCase()] = m[2].trim();
    });
    if (Object.keys(labeled).length > 0) {
        return { op: labeled.op || '', presentacion: labeled.presentacion || '', lp: labeled.lp || '' };
    }
    return { op: segments[0] || '', presentacion: segments[1] || '', lp: segments[2] || '' };
}

var app = {
    // --- APP CONFIG ---
    version: "260424-0953", // Sistema Inteligente (v260424-0953) - Secure Proxy 🛡️
    PAUSE_SUPABASE: false, // ✅ Supabase ACTIVO - Migración v16.7.0
    // Se cargan desde js/modules/config.js (inyectado en deploy)
    apiUrl: (typeof SUIT_CONFIG !== 'undefined') ? String(SUIT_CONFIG.apiUrl || "").trim() : '',
    apiToken: (typeof SUIT_CONFIG !== 'undefined') ? String(SUIT_CONFIG.apiToken || "").trim() : '',
    config: {
        engine: "OPENROUTER",
        openRouterKey: (typeof SUIT_CONFIG !== 'undefined') ? String(SUIT_CONFIG.openRouterKey || "").trim() : '',
        defaultModel: "mistralai/mistral-7b-instruct:free",
        aiMaxTokens: 1000,
        aiTemperature: 0.7
    },
    sbUrl: (typeof SUIT_CONFIG !== 'undefined') ? String(SUIT_CONFIG.sbUrl || "https://egyxgnlnzanxpqyuvmsg.supabase.co").trim() : 'https://egyxgnlnzanxpqyuvmsg.supabase.co',
    sbKey: (typeof SUIT_CONFIG !== 'undefined') ? String(SUIT_CONFIG.sbKey || "").trim() : '',
    openRouterKey: (typeof SUIT_CONFIG !== 'undefined') ? String(SUIT_CONFIG.openRouterKey || "").trim() : '',
    data: {
        Config_Empresas: [],
        Usuarios: [],
        Leads: [],
        Catalogo: [],
        Proyectos: [],
        Config_Roles: [],
        Config_Flujo_Proyecto: [],
        Config_Galeria: [],
        Empresa_Documentos: [],
        Logs: [],
        Prompts_IA: [],
        Config_SEO: [],
        Cuotas_Pagos: [],
        Config_Paginas: [],
        Config_IA_Notebooks: [],
        // Config_Auth: [], // Huerfana
        // Logs: [], // Huerfana
        // Logs_Chat_IA: [], // Huerfana
        // Memoria_IA_Snapshots: [], // Huerfana
        // Logs_Consultas_SOP: [] // Huerfana
    },
    state: {
        currentUser: null,
        companyId: null,
        dbEngine: 'GSHEETS', // Valor por defecto.
        cameFromOrbit: false,
        isFood: false,
        lastActivity: Date.now(),
        currentAgent: null,
        chatHistory: [],
        cart: [],
        deliveryMethod: 'PICKUP',
        posFilter: 'PEDIDO-RECIBIDO',
        reportPaymentFilter: 'TODOS',
        activeReportSubtype: 'general',
        _isUpdatingStatus: false,
        _recentStatusCache: {},
        _chartSales: null,
        _chartPay: null,
        _consoleStarted: false,
        currentLeadId: null
    },
    utils: {
        // Placeholder local (SVG embebido, sin red): el logo por defecto anterior vivia
        // en Google Drive (lh3.googleusercontent.com/d/1ZJjHncVDFsXiyzoT9pPPt4ojpJfKPAMm) y
        // quedo bloqueado (ERR_BLOCKED_BY_ORB) para todos los tenants sin imagen propia.
        // Comillas del SVG codificadas como %27: este valor se reinserta tal cual dentro
        // de atributos HTML inline (onerror="...src='${DEFAULT_IMG}'"); una comilla simple
        // sin codificar cortaria esa cadena a la mitad.
        DEFAULT_IMG: "data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 100 100%27%3E%3Crect width=%27100%27 height=%27100%27 rx=%2712%27 fill=%27%23e0e0e0%27/%3E%3Ctext x=%2750%27 y=%2760%27 font-size=%2742%27 text-anchor=%27middle%27 fill=%27%23999%27%3E%3F%3C/text%3E%3C/svg%3E",
        hexColor: (colorTema) => {
            if (!colorTema || typeof colorTema !== 'string') return '#2563eb';
            const t = colorTema.trim();
            if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t)) return t;
            for (const part of t.split('|')) {
                if (/^#[0-9a-fA-F]{3,6}$/.test(part.trim())) return part.trim();
            }
            return t.split('|')[0] || '#2563eb';
        },
        fixDriveUrl: (url) => {
            if (!url) return "";
            // ronda 3 (landing-pages) + resolveLogoUrlParts (orden libre): logo_url
            // puede traer el logo etiquetado (logo:) en cualquier posición, mezclado
            // con el resto del vector de Brief/landing. El SPA solo consume ese logo.
            const sUrl = resolveLogoUrlParts(url).logo;
            // 1. Detectar si es una URL de Drive estándar o el formato obsoleto 'uc?id='
            const idMatch = sUrl.match(/\/d\/([^\/?#]+)/) ||
                sUrl.match(/[?&]id=([^&?#]+)/) ||
                sUrl.match(/\/file\/d\/([^\/?#]+)/) ||
                sUrl.match(/\/open\?id=([^&?#]+)/);

            if (idMatch && idMatch[1] && (sUrl.includes('google.com') || sUrl.includes('drive.google.com'))) {
                return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
            }
            // 2. Si no es URL pero parece un ID de Drive (aprox 33 chars y sin puntos/slashes)
            if (!sUrl.includes('/') && !sUrl.includes('.') && sUrl.length > 20) {
                return `https://lh3.googleusercontent.com/d/${sUrl}`;
            }
            return sUrl;
        },
        getEffectivePrice: (p) => {
            if (!p) return 0;
            const reg = parseFloat(p.precio) || 0;
            const off = parseFloat(p.precio_oferta || p.Precio_Oferta) || 0;
            return (reg > 0 && off > 0) ? Math.min(reg, off) : (off || reg || 0);
        },
        playNotification: () => {
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);
                gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.1);
            } catch (e) { }
        },
        playBuzz: () => {
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                if (audioCtx.state === 'suspended') audioCtx.resume();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
                oscillator.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 0.2);
                gainNode.gain.setValueAtTime(0.02, audioCtx.currentTime);
                gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.2);
            } catch (e) { }
        },

        playClick: () => {
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);
                gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.05);
            } catch (e) { }
        },
        getCoId: (p) => {
            return (p.id_empresa || p.empresa || p.company || "SuitOrg").toString().trim().toUpperCase();
        },
        sanitizeString: (str) => {
            if (typeof str !== 'string') return str;
            return str
                .replace(/ñƒ³/g, "ó").replace(/ñƒâ€œ/g, "Ó").replace(/ñƒ¡/g, "á")
                .replace(/ñƒ©/g, "é").replace(/ñƒ­/g, "í").replace(/ñƒº/g, "ú")
                .replace(/ñƒâ€°/g, "É").replace(/ñ‚©/g, "©").replace(/ñ‚¡/g, "¡")
                .replace(/ñƒ/g, "ñ").replace(/ñš/g, "Ú")
                .replace(/Ã¡/g, "á").replace(/Ã©/g, "é").replace(/Ã\xad/g, "í")
                .replace(/Ã³/g, "ó").replace(/Ãº/g, "ú").replace(/Ã±/g, "ñ")
                .trim();
        },
        // --- MAESTRO DEL TIEMPO (v5.2.0 Inmortal) ---
        getTimestamp: () => {
            // Formato ISO 8601 para registros de precisión
            return new Date().toISOString();
        },
        getDate: () => {
            // Formato estándar YYYY-MM-DD para campos base
            return new Date().toLocaleDateString('en-CA');
        },
        // --- MODO FLAGS (v7.0.0) ---
        // Parsea el campo modo de Config_Empresas con formato VISIBILIDAD,STRIPE,EXPRESS,POS,PRODUCTOS,INVENTARIOS,BODEGA
        // Ej: PROD,1,1,1,1,1,1 — partes faltantes default a 1 (retrocompatible)
        parseModo: (company) => {
            const modo = (company?.modo || '').trim();
            if (!modo) return { hub: 'PROD', stripe: false, express: true, pos: true, productos: true, inventarios: true, bodega: true };
            const parts = modo.split(',');
            return {
                hub: (parts[0] || 'PROD').trim(),
                stripe: parts.length > 1 && parts[1].trim() === '1',
                express: parts.length > 2 ? parts[2].trim() === '1' : true,
                pos: parts.length > 3 ? parts[3].trim() === '1' : true,
                productos: parts.length > 4 ? parts[4].trim() === '1' : true,
                inventarios: parts.length > 5 ? parts[5].trim() === '1' : true,
                bodega: parts.length > 6 ? parts[6].trim() === '1' : true
            };
        },
        // --- AI CONFIG (v8.0.0) ---
        // Normaliza usa_soporte_ia + agent_enabled en un solo objeto
        // Devuelve { enabled, models[], hasAudit, telegramLink } independientemente del formato del campo
        // agent_enabled acepta: TRUE[,https://t.me/bot?start=EMPRESA]
        parseAiConfig: (biz) => {
            const raw = (biz?.usa_soporte_ia || biz?.agent_enabled || '').toString();
            const upper = raw.toUpperCase();
            const hasComma = raw.includes(',');
            const hasSlash = raw.includes('/');
            const hasModelKeyword = hasSlash || hasComma || upper.includes('GEMINI') || upper.includes('GPT') || upper.includes('QWEN');
            const isExplicitlyOff = upper.startsWith('FALSE') || upper.endsWith(',NO');
            const enabled = !isExplicitlyOff && upper !== '' && (upper === 'TRUE' || hasModelKeyword);
            const models = raw.split(',').map(m => m.trim()).filter(m => {
                const u = m.toUpperCase();
                return m && !['TRUE', 'FALSE', 'NO', ''].includes(u);
            });
            const hasAudit = (biz?.agent_enabled || '').toString().toUpperCase() === 'TRUE';
            // --- TELEGRAM LINK desde agent_enabled (v1.0.0) ---
            // Formato: "TRUE,https://t.me/bot?start=EMPRESA"
            const agentRaw = (biz?.agent_enabled || '').toString();
            const agentParts = agentRaw.split(',');
            const telegramLink = agentParts.length > 1 && agentParts[1].trim().startsWith('https://t.me/')
                ? agentParts[1].trim()
                : '';
            return { enabled, models, hasAudit, raw, telegramLink };
        },
        // --- SOCIAL LINKS PARSER (v17.0.0) ---
        // Convierte un string separado por comas con URLs/usuarios de redes sociales
        // en un array de {url, platform, icon, color, className}
        parseSocialLinks: (rrss) => {
            if (!rrss || typeof rrss !== 'string') return [];
            const platforms = [
                { patterns: ['facebook.com', 'fb.com', 'fb.me'], name: 'facebook', icon: 'fa-facebook-f', color: '#1877F2' },
                { patterns: ['instagram.com', 'instagr.am'], name: 'instagram', icon: 'fa-instagram', color: '#E4405F' },
                { patterns: ['tiktok.com', 'vm.tiktok.com'], name: 'tiktok', icon: 'fa-tiktok', color: '#000000' },
                { patterns: ['youtube.com', 'youtu.be'], name: 'youtube', icon: 'fa-youtube', color: '#FF0000' },
                { patterns: ['linkedin.com'], name: 'linkedin', icon: 'fa-linkedin-in', color: '#0A66C2' },
                { patterns: ['twitter.com', 'x.com'], name: 'twitter', icon: 'fa-x-twitter', color: '#000000' },
            ];
            return rrss.split(',').map(function(entry) {
                var url = entry.trim();
                if (!url) return null;
                var lower = url.toLowerCase();
                var match = null;
                for (var i = 0; i < platforms.length; i++) {
                    for (var j = 0; j < platforms[i].patterns.length; j++) {
                        if (lower.indexOf(platforms[i].patterns[j]) !== -1) {
                            match = platforms[i];
                            break;
                        }
                    }
                    if (match) break;
                }
                if (match) return { url: url, platform: match.name, icon: match.icon, color: match.color, className: match.name };
                return { url: url, platform: 'link', icon: 'fa-link', color: '#666', className: 'link' };
            }).filter(function(item) { return item !== null; });
        },
        // --- GET SOCIAL LINKS (v17.0.0) ---
        // Obtiene las redes sociales desde company, priorizando rrss unificado
        // con fallback a los campos individuales legacy
        getSocialLinks: (company) => {
            if (!company) return [];
            if (company.rrss && company.rrss.toString().trim()) {
                return app.utils.parseSocialLinks(company.rrss.toString().trim());
            }
            var links = [];
            var legacy = [
                { field: 'rsface', platform: 'facebook', icon: 'fa-facebook-f', color: '#1877F2', className: 'facebook' },
                { field: 'rsinsta', platform: 'instagram', icon: 'fa-instagram', color: '#E4405F', className: 'instagram' },
                { field: 'rstik', platform: 'tiktok', icon: 'fa-tiktok', color: '#000000', className: 'tiktok' },
                { field: 'rsyt', platform: 'youtube', icon: 'fa-youtube', color: '#FF0000', className: 'youtube' },
            ];
            for (var k = 0; k < legacy.length; k++) {
                var val = company[legacy[k].field];
                if (val && val.toString().trim()) {
                    links.push({ url: val.toString().trim(), platform: legacy[k].platform, icon: legacy[k].icon, color: legacy[k].color, className: legacy[k].className });
                }
            }
            return links;
        },
    },
    loadEnvConfig: async () => {
        try {
            const res = await fetch('/api/config', { cache: 'no-store' });
            if (!res.ok) throw new Error(`HTTP ${res.status} - El servidor no tiene el endpoint /api/config`);
            const cfg = await res.json();
            
            if (cfg.sbUrl && cfg.sbKey) {
                app.sbUrl = cfg.sbUrl;
                app.sbKey = cfg.sbKey;
                if (cfg.openRouterKey) app.openRouterKey = cfg.openRouterKey;
                console.log('🔑 [ENV] Configuración de llaves cargada exitosamente.');
            } else {
                console.warn('⚠️ [ENV] El servidor respondió pero las llaves están vacías. Revisa tu archivo .env');
            }
        } catch (e) {
            console.error('❌ [ENV_FAIL] Error al cargar configuración:', e.message);
            // Fallback: usa valores de config.js (SUIT_CONFIG) si existe
            if (typeof SUIT_CONFIG !== 'undefined' && SUIT_CONFIG.sbUrl) {
                app.sbUrl = SUIT_CONFIG.sbUrl;
                app.sbKey = SUIT_CONFIG.sbKey;
                console.warn('⚠️ [ENV] Usando fallback de config.js');
            }
        }
    },
    _lastErrorTime: 0,
    init: async () => {
        try {
            console.log("🚀 Iniciando Orquestador EVASOL...");

            // Captura global de errores JS del navegador
            // Se envian al server para almacenar en Logs (autopurga 24h)
            window.onerror = (msg, src, line, col, err) => {
                const now = Date.now();
                if (now - app._lastErrorTime < 5000) return;
                app._lastErrorTime = now;
                const payload = {
                    message: String(msg),
                    source: src || '',
                    lineno: line,
                    colno: col,
                    stack: err?.stack || '',
                    url: window.location.href,
                    companyId: app.state?.companyId || '',
                    userAgent: navigator.userAgent
                };
                fetch('/api/logs/error', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).catch(() => {});
            };
            window.addEventListener('unhandledrejection', (e) => {
                const now = Date.now();
                if (now - app._lastErrorTime < 5000) return;
                app._lastErrorTime = now;
                const reason = e.reason;
                const payload = {
                    message: String(reason?.message || reason || 'Unhandled Promise Rejection'),
                    stack: reason?.stack || '',
                    url: window.location.href,
                    companyId: app.state?.companyId || '',
                    userAgent: navigator.userAgent
                };
                fetch('/api/logs/error', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).catch(() => {});
            });

            // 0. Cargar recursos externos (.env)
            await app.loadEnvConfig();

            // 1. Inicializar Router (Observador de Hash)
            if (app.router && app.router.init) app.router.init();

            const urlParams = new URLSearchParams(window.location.search);
            const coParam = urlParams.get('co') || urlParams.get('id');
            if (coParam) app.state.companyId = coParam.trim().toUpperCase();

            if (app.ui && app.ui.bindEvents) app.ui.bindEvents();
            if (app.monitor && app.monitor.start) app.monitor.start();

            const loaded = await app.loadData();
            const loader = document.getElementById('transition-loader');
            if (loader) loader.classList.add('hidden'); // Use hidden class instead of remove if preferred, but for now just fix the ID.

            // --- ESPERA DE MÓDULOS (v6.5.3 Blindaje Total) ---
            // Aseguramos que public.js y otros módulos se hayan inyectado correctamente en el objeto app
            let modulesReady = false;
            let retries = 0;
            while (!modulesReady && retries < 10) {
                if (app.public && app.public.renderHome && app.ui && app.ui.applyTheme) {
                    modulesReady = true;
                } else {
                    console.warn(`⏳ Esperando módulos... Intento ${retries + 1}/10`);
                    await new Promise(resolve => setTimeout(resolve, 150));
                    retries++;
                }
            }

            if (loaded) {
                // --- ULTRA DEBUG MODE (v5.3.5) ---
                console.log("🔍 [DATA_CHECK] Estructura de Config_Empresas:");
                console.table(app.data.Config_Empresas.slice(0, 2)); // Solo ver los primeros 2
                if (app.data.Config_Empresas[0]) {
                    console.log("📄 LLAVES DETECTADAS EN EXCEL:", Object.keys(app.data.Config_Empresas[0]).join(', '));
                }

                // Determine Principal Context
                const mainBiz = (app.data.Config_Empresas || []).find(c => {
                    const isPri = c.es_principal || c.esprincipal || c.Es_Principal || c.esPrincipal;
                    return String(isPri).toUpperCase() === 'TRUE' || isPri === true || isPri === 1;
                });

                // --- REDIRECCIONADOR MAESTRO (v6.3.0) ---
                // Intentar buscar por id_empresa O por alias_seo
                let company = app.data.Config_Empresas.find(c =>
                    String(c.id_empresa).toUpperCase() === String(app.state.companyId).toUpperCase() ||
                    (c.alias_seo && String(c.alias_seo).toLowerCase() === String(app.state.companyId).toLowerCase())
                );

                // Si se encontró por alias, normalizar el state.companyId al ID técnico
                if (company && company.alias_seo && String(company.alias_seo).toLowerCase() === String(app.state.companyId).toLowerCase()) {
                    console.log(`🔗 Redirección Maestro: [${app.state.companyId}] -> [${company.id_empresa}]`);
                    
                    // --- MAQUILLAJE ELITE (v16.8.0) ---
                    // Si tenemos Alias SEO, lo usamos para limpiar la URL del navegador
                    const cleanPath = `/${company.alias_seo}`;
                    if (window.location.pathname !== cleanPath) {
                        window.history.replaceState({}, '', cleanPath);
                    }
                    app.state.companyId = company.id_empresa;
                }

                const hasUrlParam = !!coParam;

                // If it's the first visit follow the "Main Biz" rule (v5.3.7)
                // DELAY v16.7.29: Muestra el hub con burbujas 8s antes de redirigir
                const hasVisited = !!sessionStorage.getItem('suit_visited');
                if (!hasUrlParam && mainBiz && !hasVisited) {
                    const currentHash = window.location.hash;
                    if (!currentHash || currentHash === "" || currentHash === "#orbit") {
                        const mode = (mainBiz.modo_sitio || 'HUB').toString().toUpperCase();
                        if (mode !== 'HUB') {
                            console.log("🌌 Mostrando hub 8s antes de redirigir a:", mainBiz.id_empresa);
                            app.state.companyId = null;
                            window.location.hash = '#orbit';
                            if (app.ui && app.ui.renderOrbit) app.ui.renderOrbit();
                            if (app._hubTimer) clearTimeout(app._hubTimer);
                            app._hubTimer = setTimeout(() => {
                                console.log("🚀 Redirección Automática a Empresa Principal:", mainBiz.id_empresa);
                                sessionStorage.setItem('suit_visited', '1');
                                app.switchCompany(mainBiz.id_empresa);
                            }, 8000);
                            return;
                        }
                    }
                }

                // Standard Resolution
                const isHubMode = (window.location.hash === '#orbit' || (!window.location.hash && !hasUrlParam && !mainBiz)) && !hasUrlParam;

                if (isHubMode) {
                    console.log("🌌 Hub Mode Active - Rendering Orbit");
                    app.state.companyId = null;
                    window.location.hash = '#orbit';
                    if (app.ui && app.ui.renderOrbit) app.ui.renderOrbit();
                    company = null;
                } else if (!company && hasUrlParam) {
                    // Logic for manual links
                    console.warn(`[V5.3.2] Identity Lock: Company ${coParam} not yet in cache, preserving ID.`);
                    app.state.companyId = coParam.trim().toUpperCase();
                } else if (!company && !hasUrlParam) {
                    // Fallback unchanged if no main biz and no param
                    company = app.data.Config_Empresas[0];
                    if (company) app.state.companyId = company.id_empresa;
                }

                if (company) {
                    app.state.dbEngine = company.db_engine || company.dbengine || 'GSHEETS';
                    if (app.ui && app.ui.applyTheme) app.ui.applyTheme(company);
                }

                // --- RE-ENRUTADO POST-CARGA (v6.5.2) ---
                if (app.router && app.router.handleRoute) {
                    console.log("🔄 Re-sincronizando ruta tras carga de datos...");
                    app.router.handleRoute();
                }

                if (app.pos && app.pos.loadCart) app.pos.loadCart();
                app.checkBackendVersion();

                // Cargar galería UNA SOLA VEZ al inicio (no en cada sync del watchdog)
                if (app.state.companyId && app.loadGalleryFromStorage) {
                    app.loadGalleryFromStorage(app.state.companyId);
                }
            } else {
                console.error("[INIT_FAILED] DATA_LOAD_FAILED");
                alert(`Error de conexión con la base de datos.`);
            }
        } catch (err) {
            console.error("CRITICAL_INIT_ERROR:", err);
            alert("Error crítico en el arranque: " + err.message);
        }
    },
    checkBackendVersion: async () => {
        const text = document.getElementById('gs-version-text');
        if (!text) return;
        try {
            const res = await fetch(`${app.apiUrl}?action=ping&token=${app.apiToken}`);
            const data = await res.json();
            if (data.version) {
                const backendVer = data.version.split(/\s+/)[0].replace('v', '').trim();
                const frontendVer = app.version.replace('v', '').trim();
                text.innerText = "V: " + data.version;
                if (backendVer === frontendVer) text.style.color = "#00e676";
                else text.style.color = "#ffb300";
            }
        } catch (e) {
            text.innerText = "V: OFFLINE";
            text.style.color = "red";
        }
    },
    loadData: async () => {
        try {
            const fetchId = app.state.companyId || "SuitOrg";

            // 1. CARGA DE CONFIGURACIÓN MAESTRA (Siempre desde Google Sheets)
            const masterUrl = `${app.apiUrl}?action=getAll&id_empresa=${fetchId}&token=${app.apiToken}`;
            const masterRes = await fetch(masterUrl);
            const masterData = await masterRes.json();

            if (masterData.status === 'ERROR' || masterData.error) throw new Error(masterData.message || masterData.error);

            // Sanitizar datos maestros
            const sanitizedMaster = JSON.parse(JSON.stringify(masterData), (key, value) =>
                typeof value === 'string' ? app.utils.sanitizeString(value) : value
            );

            // 2. DETECTAR MOTOR DE DATOS
            const currentBiz = (sanitizedMaster.Config_Empresas || []).find(c =>
                String(c.id_empresa).toUpperCase() === String(fetchId).toUpperCase()
            ) || sanitizedMaster.Config_Empresas[0];

            const dbEngine = (currentBiz?.db_engine || currentBiz?.dbengine || 'GSHEETS').toUpperCase();
            console.log(`[DB_ENGINE] Motor Detectado: ${dbEngine} para ${fetchId}`);

            let finalData = sanitizedMaster;

            app.data = finalData;

            // 🚀 ESTRATEGIA DE VELOCIDAD 1% (v16.7.14) - CARGA EN PARALELO
            // No esperamos uno por uno, pedimos todo al mismo tiempo
            if (dbEngine === 'SUPABASE' && !app.PAUSE_SUPABASE) {
                const supabaseData = await app.loadFromSupabase(fetchId);
                const gasPromptsIA = finalData.Prompts_IA || [];
                app.data = { ...app.data, ...supabaseData };
                if ((!app.data.Prompts_IA || app.data.Prompts_IA.length === 0) && gasPromptsIA.length > 0) {
                    app.data.Prompts_IA = gasPromptsIA;
                }
                const sbCompanies = supabaseData.Config_Empresas || [];
                if (sbCompanies.length > 0) {
                    const gasCopy = [...sanitizedMaster.Config_Empresas];
                    sbCompanies.forEach(sb => {
                        const idx = gasCopy.findIndex(gc => String(gc.id_empresa).toUpperCase() === String(sb.id_empresa).toUpperCase());
                        if (idx >= 0) {
                            Object.keys(sb).forEach(key => {
                                if (sb[key] != null) gasCopy[idx][key] = sb[key];
                            });
                        }
                    });
                    app.data.Config_Empresas = gasCopy;
                } else {
                    app.data.Config_Empresas = sanitizedMaster.Config_Empresas;
                }
                app.data.Usuarios = sanitizedMaster.Usuarios;
                app.state.dbEngine = 'SUPABASE';
            }

            // Normalize usa_reservaciones once at load time (0/1/2)
            app.data.Config_Empresas.forEach(c => {
                const raw = c.usa_reservaciones;
                if (raw == null || raw === '') {
                    c.usa_reservaciones = 0;
                } else {
                    const s = String(raw).trim().toUpperCase();
                    c.usa_reservaciones = s === '2' ? 2 : (s === 'TRUE' || s === '1') ? 1 : 0;
                }
            });

            if (app.ui && app.ui.updateEstandarBarraST) app.ui.updateEstandarBarraST();
            return true;
        } catch (e) {
            console.error("[DATA_LOAD_CRITICAL]", e);
            return false;
        }
    },
    // EVASOL - CORE MODULE (v16.7.0 - MIGRACIÓN COMPLETA SUPABASE)
    loadFromSupabase: async (coId) => {
        console.log(`⚡ [SECURE_DB] Cargando tablas desde Supabase para ${coId}...`);

        const tables = [
            'Catalogo', 'Leads', 'Proyectos', 'Pagos', 'Proyectos_Pagos',
            'Proyectos_Etapas', 'Proyectos_Bitacora', 'Config_Flujo_Proyecto',
            'Proyectos_Materiales', 'Prompts_IA', 'Logs_Chat_IA',
            'Memoria_IA_Snapshots', 'Logs', 'Config_Galeria',
            'Empresa_Galeria', 'Empresa_Documentos', 'Reservaciones',
            'Config_Empresas', 'Config_SEO', 'Config_Paginas', 'Cuotas_Pagos', 'Config_IA_Notebooks'
        ];

        if (!app.sbUrl || !app.sbKey) {
            console.warn('⚠️ [SECURE_DB] Falta sbUrl/sbKey (revisa js/modules/config.js) — no se puede leer Supabase.');
            return {};
        }

        const results = {};
        try {
            await Promise.all(tables.map(async (table) => {
                // Lectura directa a la REST API de Supabase (funciona igual en local y en GitHub Pages;
                // /api/db/:table solo responde cuando server.js está corriendo, que no es el caso en producción)
                const url = `${app.sbUrl}/rest/v1/${table}?id_empresa=eq.${encodeURIComponent(coId)}&select=*`;
                const res = await fetch(url, { headers: { apikey: app.sbKey, Authorization: `Bearer ${app.sbKey}` } });
                if (res.ok) {
                    const raw = await res.json();
                    results[table] = JSON.parse(JSON.stringify(raw), (key, value) =>
                        typeof value === 'string' ? app.utils.sanitizeString(value) : value
                    );
                    console.log(`  ✓ ${table}: ${results[table].length} registros`);
                } else {
                    console.warn(`  ⚠️ [SECURE_DB] Error en tabla ${table}: ${res.status}`);
                    results[table] = [];
                }
            }));
            return results;
        } catch (err) {
            console.error("❌ [SECURE_DB_FAIL]", err);
            return {};
        }
    },

    /**
     * EVASOL - STORAGE ENGINE (v16.7.13)
     * Automatización total para galerías sin copy-paste.
     */
    _lastGalleryCompanyId: null,
    loadGalleryFromStorage: async (coId) => {
        if (!coId) return;
        // Cache: solo escanear UNA VEZ por empresa por sesión
        if (app._lastGalleryCompanyId === coId) {
            console.log(`📸 [STORAGE] Usando caché para ${coId} (ya escaneado)`);
            return;
        }
        app._lastGalleryCompanyId = coId;
        // Configuración desde el estado global (v16.7.17)
        const SB_URL = app.sbUrl;
        const SB_KEY = app.sbKey || (typeof SUIT_CONFIG !== 'undefined' ? SUIT_CONFIG.sbKey : '');
        const bucket = 'galeria-privada';
        const path = coId.toUpperCase();

        if (!SB_URL || !SB_KEY) {
            console.warn("⚠️ [STORAGE] Falta configuración de Supabase (URL/KEY)");
            return;
        }

        console.log(`📸 [STORAGE] Escaneando bucket '${bucket}' para el tenant: ${path}...`);

            try {
            const res = await fetch(`${SB_URL}/storage/v1/object/list/${bucket}`, {
                method: 'POST',
                headers: {
                    'apikey': SB_KEY,
                    'Authorization': `Bearer ${SB_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ prefix: path, limit: 30, offset: 0, sortBy: { column: 'created_at', order: 'desc' } })
            });

            if (res.ok) {
                const rawFiles = await res.json();
                // Filtro Élite: Destruir ".emptyFolderPlaceholder" y subcarpetas sin ID
                let files = rawFiles.filter(f => f.id && f.name && !f.name.includes('emptyFolder'));
                
                // Ordenar por las 20 más recientes (v16.7.24)
                files.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
                files = files.slice(0, 20);
                
                console.log(`  ✓ Storage: ${files.length} fotos recientes detectadas en ${path} (Autoplay)`);

                // Convertir archivos de storage al formato que espera el componente Gallery
                const storagePhotos = files.map(f => ({
                    id_empresa: coId,
                    foto_url: `${SB_URL}/storage/v1/object/public/${bucket}/${path}/${f.name}`,
                    orden: 1,
                    titulo: f.name.replace(/_/g, ' ').replace(/\.[^/.]+$/, "") // Nombre limpio
                }));

                // Integrar con el caché global de galerías
                if (!app.data.Config_Galeria) app.data.Config_Galeria = [];
                // Evitar duplicados si ya existen o combinar
                app.data.Config_Galeria = [...storagePhotos, ...app.data.Config_Galeria.filter(g => g.id_empresa !== coId)];
            } else {
                console.warn(`  ⚠️ [STORAGE] No se pudo leer el bucket. Asegúrate que sea público.`);
            }
        } catch (e) {
            console.error("[STORAGE_REFRESH_ERROR]", e);
        }
    },
    switchCompany: async (newId) => {
        sessionStorage.setItem('suit_visited', '1');
        if (app._hubTimer) { clearTimeout(app._hubTimer); app._hubTimer = null; }
        // 1. Mostrar Loader de Transición
        const loader = document.getElementById('transition-loader');
        if (loader) {
            loader.classList.remove('hidden');
            const msg = document.getElementById('loader-msg');
            if (msg) msg.innerText = `Accediendo a ${newId}...`;
        }

        // 2. Limpieza Agresiva de UI
        const menu = document.getElementById('menu-public');
        if (menu) menu.innerHTML = '';

        // Limpiar secciones de contenido dinámico previas
        ['story-h2', 'story-h3', 'story-content', 'story-img'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                if (el.tagName === 'IMG') el.src = '';
                else el.innerHTML = '';
            }
        });

        const orbitView = document.getElementById('view-orbit');
        if (orbitView) orbitView.classList.add('hidden');

            if (app.pos && app.pos.saveCart) app.pos.saveCart(); // Guardar el anterior por seguridad
            app.state.companyId = newId;
            app.state.isFood = false;

            const success = await app.loadData();
            if (success) {
                const company = app.data.Config_Empresas.find(c => c.id_empresa === newId);
                if (app.ui.applyTheme) app.ui.applyTheme(company);
                
                app.loadGalleryFromStorage(newId);
                if (app.ui.updateEstandarBarraST) app.ui.updateEstandarBarraST();

                if (app.pos && app.pos.loadCart) app.pos.loadCart(); // Cargar la nueva sesión aislada
                
                // --- NAVEGACIÓN LIMPIA (v16.8.1) ---
                if (company.alias_seo) {
                    window.history.replaceState({}, '', `/${company.alias_seo}`);
                    // Forzamos al router a procesar la vista de inicio
                    if (app.router && app.router.handleRoute) app.router.handleRoute();
                } else {
                    window.location.hash = "#home";
                }

            if (app.ui.updateConsole) app.ui.updateConsole(`TENANT_SWITCH: ${newId}`);
        }

        // 3. Ocultar Loader
        if (loader) {
            setTimeout(() => loader.classList.add('hidden'), 800);
        }
    },
    createAgentTask: async (taskType, params) => {
        const SB_URL = 'https://hmrpotibipxhsnowgjvq.supabase.co';
        const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhtcnBvdGliaXB4aHNub3dnanZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzNzAxMzQsImV4cCI6MjA4ODk0NjEzNH0.6Ftmwtbw5Prp-TQhMkmGivo6CDVV8QDP_Xj1OJZ7G5w';

        try {
            const res = await fetch(`${SB_URL}/rest/v1/Agent_Tasks`, {
                method: 'POST',
                headers: {
                    'apikey': SB_KEY,
                    'Authorization': `Bearer ${SB_KEY}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify({
                    id_empresa: app.state.companyId,
                    task_type: taskType,
                    parameters: params,
                    status: 'PENDING'
                })
            });
            if (res.ok) {
                const data = await res.json();
                return data[0]?.id;
            }
            return null;
        } catch (e) {
            console.error("❌ [AGENT_TASK_FAIL]", e);
            return null;
        }
    },
    saveRecord: async (tabla, registro, campoId) => {
        registro.id_empresa = registro.id_empresa || app.state.companyId;

        if (app.state.dbEngine === 'SUPABASE' && !app.PAUSE_SUPABASE) {
            try {
                // v17.0.0: Guardado Seguro vía Proxy
                const res = await fetch(`/api/db/${tabla}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(registro)
                });

                if (res.ok) {
                    const saved = await res.json();
                    console.log(`✅ [SECURE_WRITE] ${tabla} → ${registro[campoId]}`);
                    return { ok: true, data: saved.data };
                } else {
                    const err = await res.json();
                    console.warn(`⚠️ [SECURE_WRITE] Error en ${tabla}:`, err);
                    return { ok: false, error: err.error || "Fallo en Proxy" };
                }
            } catch (e) {
                console.error(`❌ [SECURE_WRITE_FAIL] ${tabla}`, e);
                return { ok: false, error: e.message };
            }
        } else {
            console.log(`[GAS WRITE] ${tabla} → motor no es SUPABASE, sin acción.`);
            return { ok: false, error: 'Motor no es SUPABASE' };
        }
    }
};

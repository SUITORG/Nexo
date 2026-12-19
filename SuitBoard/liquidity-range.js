/*
 * SuitBoard - Rango de Liquidez
 * Módulo separado de Rangos de Precio y de la Calculadora de Pools.
 * Datos: CoinGecko 90d para el par relativo; demo local si la API falla.
 */
(function () {
    'use strict';

    const TOKENS = {
        BTC: { id: 'bitcoin', name: 'Bitcoin' },
        ETH: { id: 'ethereum', name: 'Ethereum' },
        SOL: { id: 'solana', name: 'Solana' },
        USDC: { id: 'usd-coin', name: 'USD Coin' },
        USDT: { id: 'tether', name: 'Tether' }
    };

    const CACHE_KEY = 'suitboard_liquidity_90d_v1';
    const CACHE_TTL = 6 * 60 * 60 * 1000;
    const DAY_MS = 24 * 60 * 60 * 1000;
    let CHART_W = 1000;
    let CHART_H = 360;
    let PAD_L = 74;
    let PAD_R = 28;
    let PAD_T = 24;
    let PAD_B = 54;
    let PLOT_W = CHART_W - PAD_L - PAD_R;
    let PLOT_H = CHART_H - PAD_T - PAD_B;

    function liqUpdateLayout() {
        const compact = window.innerWidth <= 760;
        CHART_W = compact ? 480 : 1000;
        CHART_H = compact ? 300 : 360;
        PAD_L = compact ? 52 : 74;
        PAD_R = compact ? 46 : 72;
        PAD_T = compact ? 20 : 24;
        PAD_B = compact ? 46 : 54;
        PLOT_W = CHART_W - PAD_L - PAD_R;
        PLOT_H = CHART_H - PAD_T - PAD_B;
    }

    const state = {
        base: 'ETH',
        quote: 'USDC',
        pairKey: '',
        series: [],
        fullSeries: [],
        period: 90,
        marketMode: 'auto',
        source: '',
        demo: false,
        loading: false,
        lower: null,
        upper: null,
        viewMin: null,
        viewMax: null,
        requestId: 0,
        dragCleanup: null
    };

    const $ = id => document.getElementById(id);

    function initLiquidityRange() {
        const baseEl = $('liqBase');
        const quoteEl = $('liqQuote');
        if (!baseEl || !quoteEl) return;

        const options = Object.keys(TOKENS).map(sym =>
            `<option value="${sym}">${sym} · ${TOKENS[sym].name}</option>`
        ).join('');
        baseEl.innerHTML = options;
        quoteEl.innerHTML = options;
        baseEl.value = state.base;
        quoteEl.value = state.quote;
        $('liqPairLabel').textContent = state.base + '/' + state.quote;
        try {
            const savedPeriod = Number(localStorage.getItem('suitboard_liq_period_v1'));
            if ([30, 60, 90].indexOf(savedPeriod) >= 0) state.period = savedPeriod;
            const savedMarket = localStorage.getItem('suitboard_liq_market_v1');
            if (['auto', 'alcista', 'lateral', 'bajista'].indexOf(savedMarket) >= 0) {
                state.marketMode = savedMarket;
            }
        } catch (e) {}
        $('liqChartTitle').textContent = state.base + '/' + state.quote + ' · ' + state.period + ' días';
        liqSyncPeriodButtons();
        liqSyncMarketButtons();
    }

    function liqPairLabel() {
        return state.base + '/' + state.quote;
    }

    function liqDayKey(ts) {
        return new Date(ts).toISOString().slice(0, 10);
    }

    function liqReadCache() {
        try {
            const raw = localStorage.getItem(CACHE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    }

    function liqWriteCache(cache) {
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
        } catch (e) {}
    }

    function liqCacheEntry(sym) {
        const cache = liqReadCache();
        const entry = cache[sym];
        return entry && entry.points && entry.points.length >= 20 ? entry : null;
    }

    function liqFetchJsonOnce(url, timeoutMs) {
        return new Promise((resolve, reject) => {
            const ctrl = new AbortController();
            const timer = setTimeout(() => {
                ctrl.abort();
                reject(new Error('Tiempo de espera agotado'));
            }, timeoutMs || 15000);

            fetch(url, { signal: ctrl.signal })
                .then(res => {
                    if (!res.ok) {
                        const err = new Error('HTTP ' + res.status);
                        err.status = res.status;
                        throw err;
                    }
                    return res.json();
                })
                .then(data => {
                    clearTimeout(timer);
                    resolve(data);
                })
                .catch(err => {
                    clearTimeout(timer);
                    reject(err);
                });
        });
    }

    function liqDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function liqFetchJson(url, timeoutMs, attempts) {
        const maxAttempts = Math.max(1, Number(attempts) || 2);
        let lastError = null;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                return await liqFetchJsonOnce(url, timeoutMs);
            } catch (err) {
                lastError = err;
                if (attempt < maxAttempts - 1) {
                    await liqDelay(err && err.status === 429 ? 1200 : 450);
                }
            }
        }
        throw lastError || new Error('Sin respuesta');
    }

    function liqFlatSeries(price) {
        const days = 90;
        const end = new Date();
        end.setUTCHours(0, 0, 0, 0);
        const out = [];
        for (let i = 0; i < days; i++) {
            out.push({ t: end.getTime() - (days - 1 - i) * DAY_MS, p: price });
        }
        return out;
    }

    function liqDailyPoints(points) {
        const byDay = new Map();
        (points || []).forEach(p => {
            if (Number.isFinite(p.t) && Number.isFinite(p.p) && p.p > 0) {
                byDay.set(liqDayKey(p.t), p);
            }
        });
        return Array.from(byDay.values())
            .sort((a, b) => a.t - b.t)
            .slice(-90);
    }

    async function liqFetchBinanceSeries(sym) {
        if (sym === 'USDT') {
            return { points: liqFlatSeries(1), src: 'Binance Vision' };
        }

        const pairMap = {
            BTC: 'BTCUSDT',
            ETH: 'ETHUSDT',
            SOL: 'SOLUSDT',
            USDC: 'USDCUSDT'
        };
        const pair = pairMap[sym];
        if (!pair) throw new Error('Par Binance no configurado');

        const url = 'https://data-api.binance.vision/api/v3/klines?symbol=' +
            encodeURIComponent(pair) + '&interval=1d&limit=90';
        const rows = await liqFetchJson(url, 15000, 2);
        if (!Array.isArray(rows)) throw new Error('Binance respuesta inválida');

        const points = liqDailyPoints(rows.map(r => ({
            t: Number(r[0]),
            p: Number(r[4])
        })));

        if (points.length < 20) throw new Error('Binance historial insuficiente');
        return { points: points, src: 'Binance Vision' };
    }

    async function liqFetchSeries(sym, force) {
        const cached = liqCacheEntry(sym);
        if (!force && cached && Date.now() - cached.ts < CACHE_TTL) {
            return {
                points: cached.points,
                cached: true,
                stale: false,
                src: cached.src || 'Caché local'
            };
        }

        const token = TOKENS[sym];
        if (!token) throw new Error('Token no configurado');
        const cgUrl = 'https://api.coingecko.com/api/v3/coins/' + token.id +
            '/market_chart?vs_currency=usd&days=90';
        let lastError = null;

        // CoinGecko primero; si CORS/red/rate-limit falla, Binance Vision da velas reales.
        try {
            const json = await liqFetchJson(cgUrl, 15000, 2);
            const points = liqDailyPoints((json.prices || [])
                .map(p => ({ t: Number(p[0]), p: Number(p[1]) })));
            if (points.length < 20) throw new Error('Historial CoinGecko insuficiente');

            const cache = liqReadCache();
            cache[sym] = { ts: Date.now(), points: points, src: 'CoinGecko' };
            liqWriteCache(cache);
            return { points: points, cached: false, stale: false, src: 'CoinGecko' };
        } catch (err) {
            lastError = err;
        }

        try {
            const fallback = await liqFetchBinanceSeries(sym);
            const cache = liqReadCache();
            cache[sym] = { ts: Date.now(), points: fallback.points, src: fallback.src };
            liqWriteCache(cache);
            return { points: fallback.points, cached: false, stale: false, src: fallback.src };
        } catch (err) {
            lastError = err;
        }

        if (cached) {
            return {
                points: cached.points,
                cached: true,
                stale: true,
                src: cached.src || 'Caché local',
                error: lastError
            };
        }
        throw lastError || new Error('Sin historial');
    }

    function liqAlignPair(basePoints, quotePoints) {
        const byDay = new Map();
        quotePoints.forEach(p => byDay.set(liqDayKey(p.t), p.p));

        const out = [];
        basePoints.forEach(p => {
            const q = byDay.get(liqDayKey(p.t));
            if (q && q > 0 && p.p > 0) out.push({ t: p.t, p: p.p / q });
        });
        return out.slice(-90);
    }

    function liqHash(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function liqRng(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function liqDemoSeries(base, quote) {
        const days = 90;
        const end = new Date();
        end.setUTCHours(0, 0, 0, 0);
        const seed = liqHash(base + '/' + quote + '-' + end.toISOString().slice(0, 10));
        const rnd = liqRng(seed);
        const anchors = { BTC: 68000, ETH: 3400, SOL: 150, USDC: 1, USDT: 1 };
        const vol = { BTC: 0.022, ETH: 0.03, SOL: 0.05, USDC: 0.0004, USDT: 0.0004 };

        function makeSeries(sym) {
            let price = anchors[sym] * (0.92 + rnd() * 0.16);
            const drift = (rnd() - 0.46) * 0.0022;
            const out = [];
            for (let i = 0; i < days; i++) {
                const shock = (rnd() - 0.5) * 2 * vol[sym];
                const cycle = Math.sin((i + (sym === base ? 0 : 11)) / 8.5) * vol[sym] * 0.38;
                price = Math.max(anchors[sym] * 0.3, price * (1 + drift + shock + cycle));
                out.push({ t: end.getTime() - (days - 1 - i) * DAY_MS, p: price });
            }
            return out;
        }

        return liqAlignPair(makeSeries(base), makeSeries(quote));
    }

    function liqPrepareBounds() {
        const values = state.series.map(p => p.p);
        let min = Math.min.apply(null, values);
        let max = Math.max.apply(null, values);

        if (!Number.isFinite(min) || !Number.isFinite(max)) {
            min = 1;
            max = 1.01;
        }
        if (max <= min) {
            const pad = Math.max(Math.abs(max) * 0.01, 0.00000001);
            min -= pad;
            max += pad;
        }

        const pad = (max - min) * 0.06;
        state.viewMin = Math.max(0, min - pad);
        state.viewMax = max + pad;
    }

    function liqPercentile(values, q) {
        const sorted = values.slice().sort((a, b) => a - b);
        if (!sorted.length) return null;
        const pos = (sorted.length - 1) * q;
        const base = Math.floor(pos);
        const rest = pos - base;
        if (sorted[base + 1] !== undefined) {
            return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
        }
        return sorted[base];
    }

    function liqDefaultRange() {
        const values = state.series.map(p => p.p);
        const current = values[values.length - 1] || 1;
        const coreLow = liqPercentile(values, 0.20);
        const coreHigh = liqPercentile(values, 0.80);
        let width = coreLow > 0 ? (coreHigh / coreLow) - 1 : 0.20;
        if (!Number.isFinite(width) || width <= 0) width = 0.20;
        width = Math.max(0.04, Math.min(0.80, width));

        // Rango inicial centrado en el precio actual: es el punto donde se aporta liquidez.
        liqSetRange(current * (1 - width / 2), current * (1 + width / 2), true);
    }

    function liqRangeStep() {
        return (state.viewMax - state.viewMin) / 1000;
    }

    function liqSetRange(low, high, skipRender) {
        if (!Number.isFinite(state.viewMin) || !Number.isFinite(state.viewMax)) return;
        const min = state.viewMin;
        const max = state.viewMax;
        const step = liqRangeStep();
        let lo = Number(low);
        let hi = Number(high);
        if (!Number.isFinite(lo)) lo = min;
        if (!Number.isFinite(hi)) hi = max;

        lo = Math.min(Math.max(lo, min), max - step);
        hi = Math.min(Math.max(hi, min + step), max);
        if (hi <= lo) hi = Math.min(max, lo + step);

        state.lower = lo;
        state.upper = hi;
        if (!skipRender) liqRenderAll();
    }

    function liqFormatPrice(value) {
        if (!Number.isFinite(value)) return '—';
        const abs = Math.abs(value);
        let digits;
        if (abs >= 1000) digits = 0;
        else if (abs >= 10) digits = 2;
        else if (abs >= 1) digits = 3;
        else if (abs >= 0.01) digits = 4;
        else if (abs >= 0.0001) digits = 6;
        else digits = 8;

        return value.toLocaleString('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: digits
        });
    }

    function liqInputValue(value) {
        if (!Number.isFinite(value)) return '';
        const abs = Math.abs(value);
        let digits = 8;
        if (abs >= 1000) digits = 2;
        else if (abs >= 10) digits = 3;
        else if (abs >= 1) digits = 4;
        else if (abs >= 0.01) digits = 6;
        return String(Number(value.toFixed(digits)));
    }

    function liqDateLabel(ts) {
        try {
            return new Date(ts).toLocaleDateString('es-MX', {
                day: '2-digit',
                month: 'short',
                timeZone: 'UTC'
            });
        } catch (e) {
            return liqDayKey(ts);
        }
    }

    function liqPriceToY(price) {
        const t = (state.viewMax - price) / (state.viewMax - state.viewMin);
        return PAD_T + Math.max(0, Math.min(1, t)) * PLOT_H;
    }

    function liqYToPrice(y) {
        const t = Math.max(0, Math.min(1, (y - PAD_T) / PLOT_H));
        return state.viewMax - t * (state.viewMax - state.viewMin);
    }

    function liqX(index, count) {
        return PAD_L + (count <= 1 ? 0 : index / (count - 1)) * PLOT_W;
    }

    function liqChartHTML() {
        const points = state.series;
        const n = points.length;
        const lo = state.lower;
        const hi = state.upper;
        const current = points[n - 1].p;
        const values = points.map(p => p.p);
        const periodMin = Math.min.apply(null, values);
        const periodMax = Math.max.apply(null, values);
        const compact = CHART_W <= 480;

        const yLo = liqPriceToY(lo);
        const yHi = liqPriceToY(hi);
        const yTop = Math.min(yLo, yHi);
        const yBottom = Math.max(yLo, yHi);

        const linePath = points.map((p, i) => {
            return (i === 0 ? 'M' : 'L') + liqX(i, n).toFixed(1) + ',' + liqPriceToY(p.p).toFixed(1);
        }).join(' ');

        const areaPath = linePath +
            ' L' + liqX(n - 1, n).toFixed(1) + ',' + (PAD_T + PLOT_H).toFixed(1) +
            ' L' + liqX(0, n).toFixed(1) + ',' + (PAD_T + PLOT_H).toFixed(1) + ' Z';

        let grid = '';
        for (let i = 0; i <= 4; i++) {
            const value = state.viewMax - ((state.viewMax - state.viewMin) * i / 4);
            const y = PAD_T + (PLOT_H * i / 4);
            grid += `<line x1="${PAD_L}" y1="${y.toFixed(1)}" x2="${CHART_W - PAD_R}" y2="${y.toFixed(1)}" stroke="#334155" stroke-width="1" opacity="0.55"/>`;
            grid += `<text x="${PAD_L - 12}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="12">${liqFormatPrice(value)}</text>`;
        }

        const xTicks = [0, Math.round((n - 1) / 3), Math.round((n - 1) * 2 / 3), n - 1];
        const seen = new Set();
        let xLabels = '';
        xTicks.forEach(i => {
            if (seen.has(i)) return;
            seen.add(i);
            const x = liqX(i, n);
            const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
            xLabels += `<line x1="${x.toFixed(1)}" y1="${PAD_T + PLOT_H}" x2="${x.toFixed(1)}" y2="${PAD_T + PLOT_H + 5}" stroke="#475569"/>`;
            xLabels += `<text x="${x.toFixed(1)}" y="${CHART_H - 24}" text-anchor="${anchor}" fill="#94a3b8" font-size="11">${liqDateLabel(points[i].t)}</text>`;
        });

        const currentY = liqPriceToY(current);
        const handleX = CHART_W - PAD_R;

        // Perfil horizontal: cuántos cierres del periodo cayeron en cada nivel de precio.
        const bins = compact ? 14 : 20;
        const histW = compact ? 34 : 68;
        const histRight = CHART_W - PAD_R - 4;
        const histLeft = histRight - histW;
        const binH = PLOT_H / bins;
        const counts = new Array(bins).fill(0);
        values.forEach(v => {
            let idx = Math.floor(((state.viewMax - v) / (state.viewMax - state.viewMin)) * bins);
            if (idx < 0) idx = 0;
            if (idx >= bins) idx = bins - 1;
            counts[idx]++;
        });
        const maxCount = Math.max(1, Math.max.apply(null, counts));
        let histogram = '<g class="liq-hist" aria-hidden="true">';
        for (let i = 0; i < bins; i++) {
            const y = PAD_T + i * binH;
            const bh = Math.max(1, binH - 1.3);
            const w = counts[i] ? Math.max(2, (counts[i] / maxCount) * histW) : 0;
            if (w) {
                histogram += `<rect x="${(histRight - w).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="#fb7185" opacity="0.58"/>`;
            }
        }
        histogram += `<line x1="${histLeft.toFixed(1)}" y1="${PAD_T}" x2="${histLeft.toFixed(1)}" y2="${(PAD_T + PLOT_H).toFixed(1)}" stroke="#475569" stroke-width="0.8" opacity="0.35"/>`;
        histogram += `<text x="${histRight}" y="${PAD_T - 8}" text-anchor="end" fill="#fda4af" font-size="9" font-weight="800" opacity="0.9">DÍAS</text>`;
        histogram += '</g>';

        const tagY = value => Math.max(PAD_T + 8, Math.min(PAD_T + PLOT_H - 3, liqPriceToY(value)));
        const tagItems = [
            { label: 'MAX', value: periodMax, color: '#fca5a5', y: tagY(periodMax) },
            { label: 'HOY', value: current, color: '#fbbf24', y: tagY(current) },
            { label: 'MIN', value: periodMin, color: '#fca5a5', y: tagY(periodMin) }
        ].sort((a, b) => a.y - b.y);
        const tagGap = compact ? 10 : 11;
        for (let i = 1; i < tagItems.length; i++) {
            if (tagItems[i].y - tagItems[i - 1].y < tagGap) {
                tagItems[i].y = tagItems[i - 1].y + tagGap;
            }
        }
        const overflow = tagItems[tagItems.length - 1].y - (PAD_T + PLOT_H - 3);
        if (overflow > 0) {
            tagItems.forEach(item => { item.y -= overflow; });
        }
        const histTags = tagItems.map(item => {
            const txt = compact ? item.label : item.label + ' ' + liqFormatPrice(item.value);
            return `<text x="${CHART_W - 4}" y="${item.y.toFixed(1)}" text-anchor="end" fill="${item.color}" font-size="${compact ? 8 : 9}" font-weight="800" pointer-events="none">${txt}</text>`;
        }).join('');

        return `
            <svg class="liq-chart-svg" viewBox="0 0 ${CHART_W} ${CHART_H}" role="img" aria-label="Precio relativo de ${liqPairLabel()} en los últimos ${state.period} días. Barras horizontales: días por nivel de precio.">
                <defs>
                    <linearGradient id="liqAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.24"/>
                        <stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/>
                    </linearGradient>
                </defs>
                ${grid}
                <rect x="${PAD_L}" y="${yTop.toFixed(1)}" width="${PLOT_W}" height="${Math.max(1, yBottom - yTop).toFixed(1)}"
                    fill="rgba(34,197,94,0.12)" stroke="rgba(34,197,94,0.42)" stroke-dasharray="5 5"/>
                <path d="${areaPath}" fill="url(#liqAreaFill)"/>
                <path d="${linePath}" fill="none" stroke="#22d3ee" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
                ${histogram}
                <line x1="${PAD_L}" y1="${currentY.toFixed(1)}" x2="${handleX}" y2="${currentY.toFixed(1)}"
                    stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 5" opacity="0.45"/>
                <line x1="${PAD_L}" y1="${yHi.toFixed(1)}" x2="${handleX}" y2="${yHi.toFixed(1)}" stroke="#4ade80" stroke-width="1.5" stroke-dasharray="6 4"/>
                <line x1="${PAD_L}" y1="${yLo.toFixed(1)}" x2="${handleX}" y2="${yLo.toFixed(1)}" stroke="#4ade80" stroke-width="1.5" stroke-dasharray="6 4"/>
                <text x="${(histLeft - 8).toFixed(1)}" y="${(yHi - 10).toFixed(1)}" text-anchor="end" fill="#86efac" font-size="12" font-weight="700">Techo</text>
                <text x="${(histLeft - 8).toFixed(1)}" y="${(yLo + 19).toFixed(1)}" text-anchor="end" fill="#86efac" font-size="12" font-weight="700">Piso</text>
                ${histTags}
                <g style="cursor:ns-resize;touch-action:none" onpointerdown="startLiqDrag(event,'upper')">
                    <circle cx="${handleX}" cy="${yHi.toFixed(1)}" r="15" fill="transparent"/>
                    <circle cx="${handleX}" cy="${yHi.toFixed(1)}" r="8" fill="#0f172a" stroke="#4ade80" stroke-width="3"/>
                </g>
                <g style="cursor:ns-resize;touch-action:none" onpointerdown="startLiqDrag(event,'lower')">
                    <circle cx="${handleX}" cy="${yLo.toFixed(1)}" r="15" fill="transparent"/>
                    <circle cx="${handleX}" cy="${yLo.toFixed(1)}" r="8" fill="#0f172a" stroke="#4ade80" stroke-width="3"/>
                </g>
                ${xLabels}
            </svg>
        `;
    }

    function liqWidthClass(pct) {
        if (!Number.isFinite(pct)) return 'sin dato';
        if (pct < 10) return 'muy estrecho / arriesgado';
        if (pct <= 40) return 'equilibrado';
        return 'muy amplio / conservador';
    }

    function liqProfileFor(pct) {
        if (!Number.isFinite(pct)) {
            return { level: 0, title: 'Sin datos', text: 'Abre el módulo para calcular el perfil con el histórico.' };
        }
        if (pct < 25) {
            return {
                level: 0,
                title: 'Muy estrecho / arriesgado',
                text: 'Concentra mucho la liquidez y cobra más comisiones mientras está dentro, pero si el precio se sale a menudo toca vigilar y reajustar.'
            };
        }
        if (pct < 50) {
            return {
                level: 1,
                title: 'Estrecho / activo',
                text: 'Cubre una parte limitada del histórico. Puede cobrar más comisiones cuando el precio se queda dentro, pero requiere revisar salidas.'
            };
        }
        if (pct < 75) {
            return {
                level: 2,
                title: 'Equilibrado / moderado',
                text: 'Cubre una parte razonable del histórico. Busca equilibrio entre comisiones y riesgo de que el precio salga del rango.'
            };
        }
        return {
            level: 3,
            title: 'Muy amplio / conservador',
            text: 'Cubre casi todo el histórico. Requiere menos reajustes, pero el capital se reparte más y el rendimiento por unidad puede ser menor.'
        };
    }

    function liqStats() {
        const points = state.series;
        if (!points.length || !Number.isFinite(state.lower) || !Number.isFinite(state.upper)) {
            return {
                pct: 0, inside: 0, total: 0, current: null, position: null,
                widthPct: 0, trend: 'sin datos', totalReturn: 0, vol: 0,
                lowerPct: 0, upperPct: 0, concentration: 0, exits: 0
            };
        }

        const values = points.map(p => p.p);
        const inside = values.filter(v => v >= state.lower && v <= state.upper).length;
        const current = values[values.length - 1];
        const widthPct = state.lower > 0 ? ((state.upper / state.lower) - 1) * 100 : 0;
        const position = state.upper > state.lower
            ? Math.max(0, Math.min(100, ((current - state.lower) / (state.upper - state.lower)) * 100))
            : 0;

        const first = values[0];
        const totalReturn = first > 0 ? (current / first - 1) * 100 : 0;
        const lowerPct = current > 0 ? (state.lower / current - 1) * 100 : 0;
        const upperPct = current > 0 ? (state.upper / current - 1) * 100 : 0;
        const concentration = state.lower > 0 && state.upper > state.lower
            ? Math.max(0, Math.min(99.9, 2 / (1 - Math.sqrt(state.lower / state.upper))))
            : 0;
        let exits = 0;
        for (let i = 1; i < values.length; i++) {
            const wasInside = values[i - 1] >= state.lower && values[i - 1] <= state.upper;
            const isInside = values[i] >= state.lower && values[i] <= state.upper;
            if (wasInside && !isInside) exits++;
        }
        let vol = 0;
        if (values.length > 2) {
            const returns = [];
            for (let i = 1; i < values.length; i++) {
                if (values[i - 1] > 0 && values[i] > 0) returns.push(Math.log(values[i] / values[i - 1]));
            }
            if (returns.length > 1) {
                const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
                const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (returns.length - 1);
                vol = Math.sqrt(variance) * Math.sqrt(365) * 100;
            }
        }

        let trend = 'lateral';
        if (totalReturn > 8) trend = 'alcista';
        else if (totalReturn < -8) trend = 'bajista';

        return {
            pct: values.length ? inside / values.length * 100 : 0,
            inside: inside,
            total: values.length,
            current: current,
            position: position,
            widthPct: widthPct,
            widthClass: liqWidthClass(widthPct),
            trend: trend,
            totalReturn: totalReturn,
            vol: vol,
            lowerPct: lowerPct,
            upperPct: upperPct,
            concentration: concentration,
            exits: exits
        };
    }

    function liqRenderStats() {
        const s = liqStats();
        const timeEl = $('liqTimePct');
        if (!timeEl) return;

        if (!state.series.length) {
            timeEl.textContent = '—';
            $('liqTimeSub').textContent = 'sin datos';
            $('liqCurrentPx').textContent = '—';
            $('liqCurrentSub').textContent = '—';
            $('liqWidthPct').textContent = '—';
            $('liqWidthSub').textContent = '—';
            return;
        }

        timeEl.textContent = s.pct.toFixed(1) + '%';
        $('liqTimeSub').textContent = s.inside + ' de ' + s.total + ' días dentro';
        $('liqCurrentPx').textContent = liqFormatPrice(s.current) + ' ' + state.quote;
        $('liqCurrentSub').textContent = s.current >= state.lower && s.current <= state.upper
            ? s.position.toFixed(0) + '% dentro del rango'
            : 'fuera del rango';
        $('liqWidthPct').textContent = s.widthPct.toFixed(1) + '%';
        $('liqWidthSub').textContent = liqFormatPrice(state.lower) + ' → ' + liqFormatPrice(state.upper) + ' · ' + s.widthClass;
    }

    function liqSignedPct(value) {
        if (!Number.isFinite(value)) return '—';
        return (value >= 0 ? '+' : '') + value.toFixed(1) + '%';
    }

    function liqClearSideSummary() {
        ['liqSidePrice', 'liqSidePriceSub', 'liqSideRange', 'liqSideRangeSub',
            'liqSideConcentration', 'liqSideTime', 'liqSideTimeSub',
            'liqSideProfile', 'liqSideProfileText'].forEach(id => {
            const el = $(id);
            if (el) el.textContent = '—';
        });
        const scale = $('liqProfileScale');
        if (scale) scale.setAttribute('data-level', '0');
        const fill = $('liqProfileFill');
        if (fill) fill.style.width = '0%';
    }

    function liqRenderSideSummary() {
        if (!$('liqSidePrice')) return;
        if (!state.series.length) {
            liqClearSideSummary();
            return;
        }

        const s = liqStats();
        $('liqSidePrice').textContent = liqFormatPrice(s.current) + ' ' + state.quote;
        $('liqSidePriceSub').textContent = state.quote + ' por 1 ' + state.base + ' · ' +
            liqSignedPct(s.totalReturn) + ' en ' + state.period + ' días';

        $('liqSideRange').textContent = liqFormatPrice(state.lower) + ' – ' + liqFormatPrice(state.upper);
        $('liqSideRangeSub').textContent = liqSignedPct(s.lowerPct) + ' / ' +
            liqSignedPct(s.upperPct) + ' respecto al precio actual';
        $('liqSideConcentration').textContent = s.concentration > 0
            ? 'Liquidez ' + s.concentration.toFixed(1) + '× más concentrada que el rango completo (estimado).'
            : '—';

        $('liqSideTime').textContent = s.pct.toFixed(0) + '%';
        $('liqSideTimeSub').textContent = s.inside + ' de ' + s.total + ' días dentro · salió del rango ' +
            s.exits + ' ' + (s.exits === 1 ? 'vez' : 'veces');

        const profile = liqProfileFor(Number(s.pct.toFixed(0)));
        $('liqSideProfile').textContent = profile.title;
        $('liqSideProfileText').textContent = profile.text;
        const scale = $('liqProfileScale');
        if (scale) scale.setAttribute('data-level', String(profile.level));
        const fill = $('liqProfileFill');
        if (fill) fill.style.width = Math.max(0, Math.min(100, s.pct)).toFixed(1) + '%';
    }

    function liqRenderStrategy() {
        const s = liqStats();
        const chip = $('liqScenarioChip');
        const grid = $('liqScenarioGrid');
        const trendLine = $('liqTrendLine');
        const advice = $('liqAdvice');
        if (!chip || !grid || !trendLine || !advice) return;

        if (!state.series.length) {
            chip.textContent = 'sin datos';
            chip.className = 'liq-scenario-chip';
            trendLine.innerHTML = '<span>Sin datos suficientes. Abre el módulo para cargar el historial.</span>';
            grid.innerHTML = '';
            document.querySelectorAll('[data-liq-rec]').forEach(el => el.classList.remove('on'));
            advice.textContent = '';
            liqSyncMarketButtons();
            return;
        }

        const auto = state.marketMode === 'auto';
        const selected = auto ? s.trend : state.marketMode;
        chip.textContent = auto ? (s.trend + ' · auto') : (selected + ' · manual');
        chip.className = 'liq-scenario-chip ' + selected;

        trendLine.innerHTML = `
            <span><b>Retorno ${state.period}d:</b> ${s.totalReturn >= 0 ? '+' : ''}${s.totalReturn.toFixed(1)}%</span>
            <span><b>Volatilidad anualizada:</b> ${s.vol.toFixed(1)}%</span>
            <span><b>Cobertura actual:</b> ${s.pct.toFixed(1)}%</span>
            <span><b>Selección:</b> ${auto ? 'automática' : 'manual'}</span>
        `;

        const scenarios = {
            alcista: {
                icon: '↗',
                title: 'Alcista',
                text: 'El precio viene subiendo. Un rango que cubra retrocesos deja espacio para que el movimiento siga, pero upside limitado puede dejar el capital fuera si hay ruptura.',
                watch: 'Vigila volumen y cierres por encima del techo.'
            },
            lateral: {
                icon: '→',
                title: 'Lateral',
                text: 'El precio se mueve sin dirección clara. Un rango más estrecho y simétrico suele cubrir mejor el historial, siempre que aceptes el riesgo de ruptura.',
                watch: 'Vigila una salida con volumen del piso o del techo.'
            },
            bajista: {
                icon: '↘',
                title: 'Bajista',
                text: 'El precio viene cayendo. Un rango defensivo evita estirar el piso solo por buscar más cobertura; el capital puede quedar atrapado si sigue la caída.',
                watch: 'Vigila si el piso aguanta o si hay cierres por debajo.'
            }
        };

        grid.innerHTML = Object.keys(scenarios).map(key => {
            const item = scenarios[key];
            const active = key === selected;
            return `
                <div class="liq-scenario ${active ? 'active ' + selected : ''}">
                    <div class="liq-scenario-top">
                        <span class="liq-scenario-icon">${item.icon}</span>
                        <strong>${item.title}</strong>
                        ${active ? '<span class="liq-current-badge">' + (auto ? 'detectado' : 'seleccionado') + '</span>' : ''}
                    </div>
                    <p>${item.text}</p>
                    <div class="liq-watch"><b>Qué vigilar:</b> ${item.watch}</div>
                </div>
            `;
        }).join('');

        document.querySelectorAll('[data-liq-rec]').forEach(el => {
            el.classList.toggle('on', el.getAttribute('data-liq-rec') === selected);
        });
        liqSyncMarketButtons();

        if (s.pct < 35) {
            advice.textContent = 'Tu rango cubre poco del historial. Si buscas más cobertura, tendrías que ampliarlo; si buscas precisión, acepta que el precio salga más seguido.';
        } else if (s.pct > 85) {
            advice.textContent = 'Tu rango cubre casi todo el historial. Es más estable, pero el capital queda muy repartido y el rendimiento por unidad puede ser menor.';
        } else {
            advice.textContent = 'El rango cubre una parte razonable del historial. Revisa si su ancho tiene sentido para tu tolerancia y para el par que estás mirando.';
        }
    }

    function liqSyncControls() {
        const lower = $('liqLowerInput');
        const upper = $('liqUpperInput');
        const lowerSlider = $('liqLowerSlider');
        const upperSlider = $('liqUpperSlider');
        if (!lower || !upper || !lowerSlider || !upperSlider) return;

        const hasData = state.series.length > 0 && Number.isFinite(state.viewMin);
        [lower, upper, lowerSlider, upperSlider].forEach(el => { el.disabled = !hasData; });
        if (!hasData) return;

        [lower, upper].forEach(el => {
            el.min = liqInputValue(state.viewMin);
            el.max = liqInputValue(state.viewMax);
        });

        if (document.activeElement !== lower) lower.value = liqInputValue(state.lower);
        if (document.activeElement !== upper) upper.value = liqInputValue(state.upper);

        const span = state.viewMax - state.viewMin;
        lowerSlider.value = Math.round(((state.lower - state.viewMin) / span) * 1000);
        upperSlider.value = Math.round(((state.upper - state.viewMin) / span) * 1000);
    }

    function liqRenderAll() {
        if (!state.series.length) return;
        liqRenderChart();
        liqRenderStats();
        liqRenderSideSummary();
        liqRenderStrategy();
        liqSyncControls();
    }

    function liqRenderChart() {
        const wrap = $('liqChartWrap');
        if (!wrap || !state.series.length) return;
        liqUpdateLayout();

        const points = state.series;
        const n = points.length;
        const current = points[n - 1].p;
        const status = $('liqChartStatus');
        if (status) status.textContent = state.demo ? 'DEMO · datos sintéticos' : ((state.source || 'datos') + ' · ' + n + ' cierres');
        $('liqChartTitle').textContent = liqPairLabel() + ' · ' + state.period + ' días';
        $('liqPairLabel').textContent = liqPairLabel();
        $('liqCurrentHint').textContent = '1 ' + state.base + ' = ' + liqFormatPrice(current) + ' ' + state.quote;

        wrap.innerHTML = liqChartHTML();
        $('liqRangeError').textContent = '';
    }

    function liqRenderLoading() {
        const wrap = $('liqChartWrap');
        if (!wrap) return;
        wrap.innerHTML = `
            <div class="liq-empty">
                <div class="liq-spinner"></div>
                <b>Cargando historial…</b>
                <span>${liqPairLabel()} · CoinGecko con respaldo Binance Vision</span>
            </div>
        `;
        $('liqChartStatus').textContent = 'cargando…';
        $('liqChartStatus').style.color = '#eab308';
        $('liqSource').textContent = 'cargando…';
        $('liqUpdated').textContent = 'consultando CoinGecko';
        $('liqTimePct').textContent = '—';
        $('liqTimeSub').textContent = 'esperando datos';
        $('liqCurrentPx').textContent = '—';
        $('liqCurrentSub').textContent = '—';
        $('liqWidthPct').textContent = '—';
        $('liqWidthSub').textContent = '—';
        liqClearSideSummary();
        const demoBanner = $('liqDemoBanner');
        if (demoBanner) demoBanner.hidden = true;
    }

    function liqSetSourceLabel(source, demo, stale) {
        const sourceEl = $('liqSource');
        const updatedEl = $('liqUpdated');
        const statusEl = $('liqChartStatus');
        const demoBanner = $('liqDemoBanner');
        if (sourceEl) {
            sourceEl.textContent = demo ? 'Demo local' : source;
            sourceEl.style.color = demo ? '#eab308' : '#22c55e';
            sourceEl.title = demo
                ? 'Datos sintéticos: CoinGecko y Binance Vision no respondieron.'
                : 'Fuente de los datos: ' + source;
        }
        if (updatedEl) {
            updatedEl.textContent = demo ? 'sin conexión · datos sintéticos' : 'actualizado ' + new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
        }
        if (demoBanner) demoBanner.hidden = !demo;
        if (statusEl) {
            statusEl.style.color = demo ? '#eab308' : stale ? '#eab308' : '#22c55e';
        }
    }

    async function loadLiquidityRange(force, resetRange) {
        const base = $('liqBase') ? $('liqBase').value : state.base;
        const quote = $('liqQuote') ? $('liqQuote').value : state.quote;
        if (!TOKENS[base] || !TOKENS[quote] || base === quote) return;

        const pairKey = base + '/' + quote;
        if (!force && state.series.length && state.pairKey === pairKey && !state.demo) {
            liqRenderAll();
            return;
        }

        const requestId = ++state.requestId;
        const shouldReset = resetRange !== false || state.pairKey !== pairKey;
        state.base = base;
        state.quote = quote;
        state.pairKey = pairKey;
        state.loading = true;
        liqRenderLoading();

        try {
            const results = await Promise.all([
                liqFetchSeries(base, force),
                liqFetchSeries(quote, force)
            ]);
            if (requestId !== state.requestId) return;

            const points = liqAlignPair(results[0].points, results[1].points);
            if (points.length < 20) throw new Error('Pocos días en común');

            state.fullSeries = points;
            state.series = points.slice(-state.period);
            state.demo = false;
            const srcs = results.map(r => r.src || 'Caché local');
            state.source = results.some(r => r.stale)
                ? 'Caché local'
                : (srcs.every(s => s === 'CoinGecko') ? 'CoinGecko' : srcs.every(s => s === 'Binance Vision') ? 'Binance Vision' : 'CoinGecko + Binance');
            liqPrepareBounds();
            if (shouldReset || !Number.isFinite(state.lower) || !Number.isFinite(state.upper)) {
                liqDefaultRange();
            }
            liqSetSourceLabel(state.source, false, results.some(r => r.stale));
            liqRenderAll();
        } catch (err) {
            if (requestId !== state.requestId) return;

            const points = liqDemoSeries(base, quote);
            state.fullSeries = points;
            state.series = points.slice(-state.period);
            state.demo = true;
            state.source = 'Demo local';
            liqPrepareBounds();
            liqDefaultRange();
            liqSetSourceLabel('Demo local', true, false);
            liqRenderAll();
            const status = $('liqChartStatus');
            if (status) {
                status.textContent = 'DEMO · datos sintéticos';
                status.style.color = '#eab308';
            }
        } finally {
            if (requestId === state.requestId) {
                state.loading = false;
            }
        }
    }

    function onLiqPairChange(changed) {
        const baseEl = $('liqBase');
        const quoteEl = $('liqQuote');
        let base = baseEl.value;
        let quote = quoteEl.value;

        if (base === quote) {
            const alt = base === 'USDC' ? 'USDT' : 'USDC';
            if (changed === 'base') quote = alt;
            else base = alt;
        }
        if (!TOKENS[base]) base = 'ETH';
        if (!TOKENS[quote]) quote = 'USDC';
        baseEl.value = base;
        quoteEl.value = quote;
        state.base = base;
        state.quote = quote;
        state.series = [];
        state.fullSeries = [];
        state.lower = null;
        state.upper = null;
        state.demo = false;
        loadLiquidityRange(false, true);
    }

    function invertLiqPair() {
        const baseEl = $('liqBase');
        const quoteEl = $('liqQuote');
        const oldBase = baseEl.value;
        baseEl.value = quoteEl.value;
        quoteEl.value = oldBase;
        state.base = baseEl.value;
        state.quote = quoteEl.value;
        state.series = [];
        state.fullSeries = [];
        state.lower = null;
        state.upper = null;
        state.demo = false;
        loadLiquidityRange(false, true);
    }

    function refreshLiquidityRange() {
        loadLiquidityRange(true, false);
    }

    function liqSyncPeriodButtons() {
        document.querySelectorAll('.liq-period').forEach(btn => {
            const on = Number(btn.getAttribute('data-period')) === state.period;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    function liqSyncMarketButtons() {
        document.querySelectorAll('[data-market]').forEach(btn => {
            const on = btn.getAttribute('data-market') === state.marketMode;
            btn.classList.toggle('on', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const note = $('liqMarketNote');
        if (note) {
            const labels = { alcista: 'alcista', lateral: 'lateral', bajista: 'bajista' };
            note.textContent = state.marketMode === 'auto'
                ? 'Automático: se detecta por el retorno del periodo.'
                : 'Selección manual: ' + labels[state.marketMode] + '.';
        }
    }

    function setLiqMarket(mode) {
        if (['auto', 'alcista', 'lateral', 'bajista'].indexOf(mode) < 0) return;
        state.marketMode = mode;
        try {
            localStorage.setItem('suitboard_liq_market_v1', mode);
        } catch (e) {}
        liqSyncMarketButtons();
        if (state.series.length) liqRenderStrategy();
    }

    function setLiqPeriod(days) {
        const period = Number(days);
        if ([30, 60, 90].indexOf(period) < 0) return;
        state.period = period;
        try {
            localStorage.setItem('suitboard_liq_period_v1', String(period));
        } catch (e) {}
        liqSyncPeriodButtons();
        if (!state.series.length) return;

        if (state.fullSeries.length) {
            state.series = state.fullSeries.slice(-period);
        } else if (state.series.length > period) {
            state.series = state.series.slice(-period);
        }

        liqPrepareBounds();
        if (Number.isFinite(state.lower) && Number.isFinite(state.upper)) {
            liqSetRange(state.lower, state.upper, true);
        } else {
            liqDefaultRange();
        }
        liqRenderAll();
    }

    function onLiqManualInput(which) {
        if (!state.series.length) return;
        const id = which === 'lower' ? 'liqLowerInput' : 'liqUpperInput';
        const el = $(id);
        const value = parseFloat(el.value);
        if (!Number.isFinite(value)) return;
        const step = liqRangeStep();

        if (which === 'lower') {
            const upper = state.upper;
            liqSetRange(Math.min(value, upper - step), upper, false);
        } else {
            const lower = state.lower;
            liqSetRange(lower, Math.max(value, lower + step), false);
        }
    }

    function onLiqSlider(which, raw) {
        if (!state.series.length) return;
        const pct = Math.max(0, Math.min(1000, Number(raw)));
        const value = state.viewMin + (pct / 1000) * (state.viewMax - state.viewMin);
        const step = liqRangeStep();
        if (which === 'lower') {
            liqSetRange(Math.min(value, state.upper - step), state.upper, false);
        } else {
            liqSetRange(state.lower, Math.max(value, state.lower + step), false);
        }
    }

    function setLiqPreset(kind) {
        if (!state.series.length) return;
        const values = state.series.map(p => p.p);
        const current = values[values.length - 1];
        if (kind === 'p20') {
            liqSetRange(liqPercentile(values, 0.20), liqPercentile(values, 0.80), false);
        } else if (kind === 'p10') {
            liqSetRange(liqPercentile(values, 0.10), liqPercentile(values, 0.90), false);
        } else if (kind === 'full') {
            liqSetRange(Math.min.apply(null, values), Math.max.apply(null, values), false);
        } else if (kind === 'tight') {
            liqSetRange(current * 0.925, current * 1.075, false);
        }
    }

    function resetLiqRange() {
        if (!state.series.length) return;
        liqDefaultRange();
    }

    function startLiqDrag(evt, which) {
        if (!state.series.length || !evt) return;
        evt.preventDefault();
        evt.stopPropagation();
        if (state.dragCleanup) state.dragCleanup();
        liqUpdateLayout();

        const svg = document.querySelector('.liq-chart-svg');
        if (!svg) return;
        const move = e => {
            const rect = svg.getBoundingClientRect();
            if (!rect.height) return;
            const y = (e.clientY - rect.top) * (CHART_H / rect.height);
            const price = liqYToPrice(y);
            const step = liqRangeStep();
            if (which === 'lower') {
                liqSetRange(Math.min(price, state.upper - step), state.upper, false);
            } else {
                liqSetRange(state.lower, Math.max(price, state.lower + step), false);
            }
        };
        const end = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', end);
            window.removeEventListener('pointercancel', end);
            document.body.style.userSelect = '';
            state.dragCleanup = null;
        };
        state.dragCleanup = end;
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
        document.body.style.userSelect = 'none';
    }

    // Exportar solo lo que usa el HTML inline.
    window.loadLiquidityRange = loadLiquidityRange;
    window.onLiqPairChange = onLiqPairChange;
    window.invertLiqPair = invertLiqPair;
    window.refreshLiquidityRange = refreshLiquidityRange;
    window.setLiqPeriod = setLiqPeriod;
    window.setLiqMarket = setLiqMarket;
    window.onLiqManualInput = onLiqManualInput;
    window.onLiqSlider = onLiqSlider;
    window.setLiqPreset = setLiqPreset;
    window.resetLiqRange = resetLiqRange;
    window.startLiqDrag = startLiqDrag;

    let liqResizeTimer = null;
    window.addEventListener('resize', function () {
        clearTimeout(liqResizeTimer);
        liqResizeTimer = setTimeout(function () {
            if (state.series.length) liqRenderChart();
        }, 120);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLiquidityRange, { once: true });
    } else {
        initLiquidityRange();
    }
})();

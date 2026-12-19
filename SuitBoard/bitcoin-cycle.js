/*
 * SuitBoard - Ciclo Bitcoin
 * Datos locales: BTC mensual, oro COMEX, ETF proxy, halvings y eventos.
 * Lectura historica; no es asesoria financiera ni senal de compra/venta.
 */
(function () {
    'use strict';

    var DATA_URL = 'data/bitcoin-cycle.json';
    var MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    var state = {
        data: null,
        loading: false,
        asset: 'BTC',
        eventFilter: 'todos'
    };

    function $(id) { return document.getElementById(id); }

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function fmt(value, digits) {
        if (!Number.isFinite(Number(value))) return '—';
        return Number(value).toLocaleString('es-MX', {
            minimumFractionDigits: digits == null ? 0 : digits,
            maximumFractionDigits: digits == null ? 0 : digits
        });
    }

    function pct(value, digits) {
        if (!Number.isFinite(Number(value))) return '—';
        return (value >= 0 ? '+' : '') + Number(value).toFixed(digits == null ? 1 : digits) + '%';
    }

    function monthDate(date) {
        return new Date(date + '-01T00:00:00Z');
    }

    function monthLabel(date) {
        var d = monthDate(date);
        return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
    }

    function shortDate(date) {
        if (!date) return '—';
        var d = new Date(date + 'T12:00:00Z');
        if (isNaN(d.getTime())) return date;
        return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
    }

    function dayDiff(a, b) {
        return Math.round((b - a) / (24 * 60 * 60 * 1000));
    }

    function currentMonthKey() {
        return new Date().toISOString().slice(0, 7);
    }

    function completedRows(rows) {
        var cm = currentMonthKey();
        return (rows || []).filter(function (p) { return p.date < cm; });
    }

    function lastRow(rows) {
        return rows && rows.length ? rows[rows.length - 1] : null;
    }

    function monthlyReturns(rows) {
        var out = {};
        for (var i = 1; i < rows.length; i++) {
            var prev = Number(rows[i - 1].close);
            var cur = Number(rows[i].close);
            if (prev > 0 && cur > 0) out[rows[i].date] = (cur / prev - 1) * 100;
        }
        return out;
    }

    function averageLast(rows, n) {
        var list = rows.slice(-n);
        if (!list.length) return null;
        return list.reduce(function (sum, p) { return sum + Number(p.close); }, 0) / list.length;
    }

    function findHalving(data) {
        var today = new Date();
        var past = (data.halvings || []).filter(function (h) {
            return !h.tentative && new Date(h.date + 'T00:00:00Z') <= today;
        });
        past.sort(function (a, b) { return a.date.localeCompare(b.date); });
        return past.length ? past[past.length - 1] : null;
    }

    function nextMajorEvent(data) {
        var today = new Date().toISOString().slice(0, 10);
        var list = (data.events || []).filter(function (e) {
            return e.type !== 'fed' && e.date >= today;
        }).sort(function (a, b) { return a.date.localeCompare(b.date); });
        return list.length ? list[0] : null;
    }

    function zoneForRatio(ratio) {
        if (!Number.isFinite(ratio)) return { key: 'neutral', label: 'Zona media', tone: 'amarillo', text: 'Sin zona clara' };
        if (ratio < 0.8) return { key: 'baja', label: 'Zona baja', tone: 'verde', text: 'Precio por debajo de 0.8× la media de 10 meses' };
        if (ratio <= 1.2) return { key: 'acumulacion', label: 'Acumulación', tone: 'verde', text: 'Precio entre 0.8× y 1.2× la media de 10 meses' };
        if (ratio <= 2.4) return { key: 'media', label: 'Zona media', tone: 'amarillo', text: 'Precio entre 1.2× y 2.4× la media de 10 meses' };
        return { key: 'alta', label: 'Zona alta', tone: 'rojo', text: 'Precio por encima de 2.4× la media de 10 meses' };
    }

    function assetRows(asset) {
        var data = state.data || {};
        if (asset === 'ETH') return data.ethMonthly || [];
        if (asset === 'SOL') return data.solMonthly || [];
        return data.btcMonthly || [];
    }

    function assetZone(asset) {
        var rows = completedRows(assetRows(asset));
        var current = lastRow(assetRows(asset));
        var ma10 = averageLast(rows, 10);
        var ratio = current && ma10 ? current.close / ma10 : null;
        return { rows: rows, current: current, ma10: ma10, ratio: ratio, zone: zoneForRatio(ratio) };
    }

    function eventLabel(type) {
        return {
            halving: 'Halving',
            mundial: 'Mundial',
            eleccion: 'Elecciones',
            fed: 'Fed',
            presidente: 'Presidente'
        }[type] || 'Evento';
    }

    function formatGenerated(iso) {
        if (!iso) return 'sin fecha';
        var d = new Date(iso);
        if (isNaN(d.getTime())) return 'sin fecha';
        return d.toLocaleString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    function setText(id, value) {
        var el = $(id);
        if (el) el.textContent = value == null ? '—' : value;
    }

    function setHtml(id, value) {
        var el = $(id);
        if (el) el.innerHTML = value;
    }

    function fail(message) {
        setText('btcSource', 'sin datos');
        setText('btcUpdated', message || 'No se pudo cargar');
        ['btcMainChart', 'btcMonthlyHeatmap', 'btcEventList', 'btcGoldChart', 'btcEtfList', 'btcCombinedChart'].forEach(function (id) {
            setHtml(id, '<div class="btc-empty">' + esc(message || 'No hay datos disponibles.') + '</div>');
        });
        setText('btcSignalStatus', 'Sin datos');
        setText('btcSignalText', 'No se pudo cargar el archivo local.');
        var sem = $('btcSemaforo');
        if (sem) sem.setAttribute('data-level', 'neutral');
    }

    function loadBitcoinCycle() {
        if (state.data) {
            renderBitcoinCycle();
            return;
        }
        if (state.loading) return;
        state.loading = true;
        setText('btcSource', 'cargando…');
        setText('btcUpdated', 'leyendo datos locales');
        fetch(DATA_URL + '?t=' + Date.now(), { cache: 'no-store' })
            .then(function (res) {
                if (!res.ok) throw new Error('No se pudo leer ' + DATA_URL);
                return res.json();
            })
            .then(function (data) {
                state.data = data;
                state.loading = false;
                setText('btcSource', 'Blockchain.com + Yahoo');
                setText('btcUpdated', 'datos ' + formatGenerated(data.generatedAt));
                renderBitcoinCycle();
            })
            .catch(function (err) {
                state.loading = false;
                fail(err.message || 'No se pudo cargar el ciclo.');
            });
    }

    function getStats() {
        var data = state.data;
        if (!data) return null;
        var completed = completedRows(data.btcMonthly);
        var current = lastRow(data.btcMonthly);
        var ma10 = averageLast(completed, 10);
        var ratio = current && ma10 ? current.close / ma10 : null;
        var returns = monthlyReturns(completed);
        var lastReturn = null;
        if (completed.length > 1) {
            var last = completed[completed.length - 1];
            lastReturn = returns[last.date];
        }
        var last12 = null;
        if (completed.length > 12) {
            last12 = (completed[completed.length - 1].close / completed[completed.length - 13].close - 1) * 100;
        }
        var gold = completedRows(data.goldMonthly);
        var gold12 = null;
        if (gold.length > 12) {
            gold12 = (gold[gold.length - 1].close / gold[gold.length - 13].close - 1) * 100;
        }
        var zone = zoneForRatio(ratio);
        return {
            completed: completed,
            current: current,
            ma10: ma10,
            ratio: ratio,
            lastReturn: lastReturn,
            last12: last12,
            gold: gold,
            gold12: gold12,
            zone: zone,
            halving: findHalving(data),
            nextEvent: nextMajorEvent(data),
            returns: returns
        };
    }

    function renderSummary(stats) {
        if (!stats || !stats.current) return;
        setText('btcPrice', '$' + fmt(stats.current.close, 0));
        setText('btcPriceSub', monthLabel(stats.current.date) + ' · ' + (stats.lastReturn == null ? 'sin retorno previo' : pct(stats.lastReturn)));
        setText('btcZone', stats.zone.label);
        setText('btcZoneSub', Number.isFinite(stats.ratio) ? 'Precio / MA10m = ' + stats.ratio.toFixed(2) + '×' : stats.zone.text);
        if (stats.halving) {
            var days = dayDiff(new Date(stats.halving.date + 'T00:00:00Z'), new Date());
            setText('btcHalvingAge', fmt(Math.max(0, Math.round(days / 30.44)), 0) + ' meses');
            setText('btcHalvingSub', stats.halving.label + ' · ' + shortDate(stats.halving.date));
        }
        if (stats.nextEvent) {
            var d = new Date(stats.nextEvent.date + 'T12:00:00Z');
            var daysTo = Math.ceil((d - new Date()) / (24 * 60 * 60 * 1000));
            setText('btcNextEvent', stats.nextEvent.label);
            setText('btcNextEventSub', shortDate(stats.nextEvent.date) + (daysTo >= 0 ? ' · en ' + daysTo + ' días' : ' · reciente'));
        } else {
            setText('btcNextEvent', 'Sin evento próximo');
            setText('btcNextEventSub', 'revisar calendario');
        }
    }

    function chartBase(width, height, pad) {
        return {
            width: width || 1000,
            height: height || 400,
            padL: pad && pad.l || 64,
            padR: pad && pad.r || 82,
            padT: pad && pad.t || 22,
            padB: pad && pad.b || 42
        };
    }

    function dateValue(date) {
        var d = String(date).length === 7
            ? monthDate(date)
            : new Date(String(date) + 'T00:00:00Z');
        return d.getTime();
    }

    function xFor(date, minX, maxX, box) {
        var plotW = box.width - box.padL - box.padR;
        if (maxX === minX) return box.padL;
        return box.padL + ((dateValue(date) - minX) / (maxX - minX)) * plotW;
    }

    function logTicks(min, max) {
        var candidates = [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000, 300000];
        return candidates.filter(function (v) { return v >= min && v <= max; });
    }

    function yFor(value, minY, maxY, box) {
        var plotH = box.height - box.padT - box.padB;
        var lmin = Math.log10(Math.max(0.0000001, minY));
        var lmax = Math.log10(Math.max(0.0000001, maxY));
        var lv = Math.log10(Math.max(0.0000001, value));
        return box.padT + (1 - (lv - lmin) / (lmax - lmin)) * plotH;
    }

    function svgOpen(box, label) {
        return '<svg class="btc-chart-svg" viewBox="0 0 ' + box.width + ' ' + box.height + '" role="img" aria-label="' + esc(label) + '">';
    }

    function gridAndAxes(box, minX, maxX, minY, maxY, ticks) {
        var html = '';
        var plotH = box.height - box.padT - box.padB;
        ticks.forEach(function (tick) {
            var y = yFor(tick, minY, maxY, box);
            html += '<line x1="' + box.padL + '" y1="' + y.toFixed(1) + '" x2="' + (box.width - box.padR) + '" y2="' + y.toFixed(1) + '" stroke="#334155" stroke-width="1" opacity="0.55"/>';
            html += '<text x="' + (box.padL - 8) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" fill="#64748b" font-size="9" class="btc-axis-text">' + (tick >= 1000 ? '$' + (tick / 1000) + 'k' : '$' + tick) + '</text>';
        });
        var startYear = new Date(minX).getUTCFullYear();
        var endYear = new Date(maxX).getUTCFullYear();
        // Líneas mensuales suaves + separadores anuales visibles.
        for (var ym = 0; ym <= (endYear - startYear) * 12 + 11; ym++) {
            var md = Date.UTC(startYear, ym, 1);
            if (md < minX || md > maxX) continue;
            var mx = box.padL + ((md - minX) / (maxX - minX)) * (box.width - box.padL - box.padR);
            html += '<line x1="' + mx.toFixed(1) + '" y1="' + box.padT + '" x2="' + mx.toFixed(1) + '" y2="' + (box.padT + plotH) + '" stroke="#334155" stroke-width="0.55" opacity="0.25"/>';
        }
        for (var y = startYear; y <= endYear; y++) {
            var d = Date.UTC(y, 0, 1);
            if (d < minX || d > maxX) continue;
            var x = box.padL + ((d - minX) / (maxX - minX)) * (box.width - box.padL - box.padR);
            html += '<line x1="' + x.toFixed(1) + '" y1="' + box.padT + '" x2="' + x.toFixed(1) + '" y2="' + (box.padT + plotH) + '" stroke="#60a5fa" stroke-width="1.05" opacity="0.35"/>';
            html += '<text x="' + x.toFixed(1) + '" y="' + (box.height - 18) + '" text-anchor="middle" fill="#93c5fd" font-size="8.5">' + y + '</text>';
        }
        html += '<line x1="' + box.padL + '" y1="' + (box.padT + plotH) + '" x2="' + (box.width - box.padR) + '" y2="' + (box.padT + plotH) + '" stroke="#475569" stroke-width="1"/>';
        return html;
    }

    function renderMainChart(stats) {
        var data = state.data;
        var asset = state.asset || 'BTC';
        var rows = assetRows(asset);
        var assetStats = assetZone(asset);
        if (!data || !stats || !rows.length) return;
        var assetName = asset === 'ETH' ? 'Ethereum' : asset === 'SOL' ? 'Solana' : 'Bitcoin';
        var box = chartBase(1000, 410, { l: 64, r: 82, t: 24, b: 44 });
        var minX = dateValue(rows[0].date);
        var maxX = dateValue(rows[rows.length - 1].date);
        var vals = rows.map(function (p) { return Number(p.close); });
        var minY = Math.max(0.01, Math.min.apply(null, vals) * 0.58);
        var maxY = Math.max.apply(null, vals) * 1.3;
        var ticks = logTicks(minY, maxY);
        var html = svgOpen(box, 'Precio mensual de ' + assetName + ', zonas estimadas' + (asset === 'BTC' ? ', halvings' : ''));
        html += '<rect x="' + box.padL + '" y="' + box.padT + '" width="' + (box.width - box.padL - box.padR) + '" height="' + (box.height - box.padT - box.padB) + '" fill="#0b1220"/>';
        // Las bandas son niveles actuales: el usuario ve dónde está el precio hoy.
        var ma = assetStats.ma10;
        if (Number.isFinite(ma)) {
            var yLow = yFor(0.8 * ma, minY, maxY, box);
            var yAccum = yFor(1.2 * ma, minY, maxY, box);
            var yHigh = yFor(2.4 * ma, minY, maxY, box);
            var plotBottom = box.height - box.padB;
            html += '<rect x="' + box.padL + '" y="' + Math.max(box.padT, yHigh).toFixed(1) + '" width="' + (box.width - box.padL - box.padR) + '" height="' + Math.max(0, plotBottom - Math.max(box.padT, yHigh)).toFixed(1) + '" fill="#ef4444" opacity="0.055"/>';
            html += '<rect x="' + box.padL + '" y="' + Math.max(box.padT, yAccum).toFixed(1) + '" width="' + (box.width - box.padL - box.padR) + '" height="' + Math.max(0, yLow - yAccum).toFixed(1) + '" fill="#22c55e" opacity="0.075"/>';
            html += '<rect x="' + box.padL + '" y="' + Math.max(box.padT, yLow).toFixed(1) + '" width="' + (box.width - box.padL - box.padR) + '" height="' + Math.max(0, plotBottom - Math.max(box.padT, yLow)).toFixed(1) + '" fill="#38bdf8" opacity="0.06"/>';
            html += '<line x1="' + box.padL + '" y1="' + yLow.toFixed(1) + '" x2="' + (box.width - box.padR) + '" y2="' + yLow.toFixed(1) + '" stroke="#38bdf8" stroke-width="1" stroke-dasharray="4 5" opacity="0.6"/>';
            html += '<line x1="' + box.padL + '" y1="' + yAccum.toFixed(1) + '" x2="' + (box.width - box.padR) + '" y2="' + yAccum.toFixed(1) + '" stroke="#22c55e" stroke-width="1" stroke-dasharray="4 5" opacity="0.6"/>';
            html += '<line x1="' + box.padL + '" y1="' + yHigh.toFixed(1) + '" x2="' + (box.width - box.padR) + '" y2="' + yHigh.toFixed(1) + '" stroke="#ef4444" stroke-width="1" stroke-dasharray="4 5" opacity="0.6"/>';
            html += '<text x="' + (box.width - box.padR + 7) + '" y="' + (yLow + 3).toFixed(1) + '" fill="#38bdf8" font-size="8">BAJA</text>';
            html += '<text x="' + (box.width - box.padR + 7) + '" y="' + (yAccum + 3).toFixed(1) + '" fill="#22c55e" font-size="8">ACUM.</text>';
            html += '<text x="' + (box.width - box.padR + 7) + '" y="' + (yHigh + 3).toFixed(1) + '" fill="#ef4444" font-size="8">ALTA</text>';
        }
        html += gridAndAxes(box, minX, maxX, minY, maxY, ticks);
        // Event bands first, behind the price.
        (data.events || []).forEach(function (event) {
            if (event.type === 'fed' || event.type === 'halving') return;
            var x1 = xFor(event.date, minX, maxX, box);
            var endDate = new Date(event.date + 'T00:00:00Z');
            endDate.setUTCMonth(endDate.getUTCMonth() + (event.windowMonths || 6));
            var endKey = endDate.toISOString().slice(0, 7);
            var x2 = xFor(endKey, minX, maxX, box);
            if (x2 < box.padL || x1 > box.width - box.padR) return;
            var color = event.type === 'mundial' ? '#22c55e' : event.type === 'eleccion' ? '#a78bfa' : '#f9a8d4';
            html += '<rect x="' + Math.max(box.padL, x1).toFixed(1) + '" y="' + box.padT + '" width="' + Math.max(0, Math.min(box.width - box.padR, x2) - Math.max(box.padL, x1)).toFixed(1) + '" height="' + (box.height - box.padT - box.padB) + '" fill="' + color + '" opacity="0.035"/>';
        });
        // Las líneas de halving solo pertenecen a Bitcoin.
        if (asset === 'BTC') {
            (data.halvings || []).forEach(function (h) {
                if (h.date < rows[0].date || h.date > rows[rows.length - 1].date) return;
                var x = xFor(h.date, minX, maxX, box);
                html += '<line x1="' + x.toFixed(1) + '" y1="' + box.padT + '" x2="' + x.toFixed(1) + '" y2="' + (box.height - box.padB) + '" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.78"><title>' + esc(h.label + ' · ' + shortDate(h.date)) + '</title></line>';
                html += '<text x="' + (x + 3).toFixed(1) + '" y="' + (box.padT + 10) + '" fill="#fbbf24" font-size="8" font-weight="700">HALVING</text>';
            });
        }
        // Price area and line.
        var points = rows.map(function (p) {
            return { x: xFor(p.date, minX, maxX, box), y: yFor(p.close, minY, maxY, box), close: p.close, date: p.date };
        });
        var line = points.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
        var area = box.padL + ',' + (box.height - box.padB) + ' ' + line + ' ' + (box.width - box.padR) + ',' + (box.height - box.padB);
        html += '<polygon points="' + area + '" fill="#0891b2" opacity="0.09"/>';
        html += '<polyline points="' + line + '" fill="none" stroke="#22d3ee" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/>';
        // Event dots on the bottom.
        (data.events || []).forEach(function (event) {
            if (event.type === 'halving') return;
            var x = xFor(event.date, minX, maxX, box);
            if (x < box.padL || x > box.width - box.padR) return;
            var y = box.height - box.padB + 12;
            var color = event.type === 'mundial' ? '#22c55e' : event.type === 'eleccion' ? '#a78bfa' : event.type === 'fed' ? '#fbbf24' : '#f9a8d4';
            html += '<circle cx="' + x.toFixed(1) + '" cy="' + y + '" r="' + (event.type === 'fed' ? 1.8 : 2.6) + '" fill="' + color + '" opacity="0.82"><title>' + esc(shortDate(event.date) + ' · ' + eventLabel(event.type) + ' · ' + event.label) + '</title></circle>';
        });
        // Last point.
        var last = points[points.length - 1];
        html += '<circle cx="' + last.x.toFixed(1) + '" cy="' + last.y.toFixed(1) + '" r="3.5" fill="#22d3ee" stroke="#0b1220" stroke-width="2"/>';
        html += '<text x="' + (last.x - 4).toFixed(1) + '" y="' + (last.y - 8).toFixed(1) + '" text-anchor="end" fill="#67e8f9" font-size="9" font-weight="700">$' + fmt(last.close, 0) + '</text>';
        html += '</svg>';
        setHtml('btcMainChart', html);
        setText('btcChartStamp', assetName + ' · último cierre: ' + monthLabel(last.date));
        setText('btcChartTitle', asset === 'BTC' ? 'Precio, halving y zonas estimadas' : assetName + ' · precio y zonas');
        setText('btcLegendAsset', asset);
        setText('btcAssetNote', asset === 'BTC'
            ? 'Halving y zonas solo de Bitcoin.'
            : assetName + ' aislado · sin líneas de halving.');
        setText('btcChartHint', asset === 'BTC'
            ? 'Zonas orientativas: < 0.8× y 0.8–1.2× de la media de 10 meses; zona alta > 2.4×. Líneas azules = años; tenues = meses; ámbar = halving.'
            : 'Zonas orientativas: < 0.8× y 0.8–1.2× de la media de 10 meses; zona alta > 2.4×. Líneas azules = años; tenues = meses; sin halving.');
        setHtml('btcHalvingList', asset === 'BTC'
            ? (data.halvings || []).map(function (h) {
                return '<div class="btc-halving-item"><span>' + (h.tentative ? 'estimado' : 'halving') + '</span><b>' + esc(shortDate(h.date)) + '</b><small>' + esc(h.blockReward || h.label) + '</small></div>';
            }).join('')
            : '<div class="btc-small-note">El halving solo aplica a Bitcoin. Cambia a Bitcoin para ver sus líneas y fechas.</div>');
        syncBtcAssetButtons();
    }

    function eventShort(type) {
        return { halving: 'Halving', mundial: 'Mundial', eleccion: 'Elecc.', presidente: 'Pres.', fed: 'Fed' }[type] || 'Evento';
    }

    function eventTypesInYear(year) {
        var found = {};
        (state.data.events || []).forEach(function (event) {
            if (event.type === 'halving' && state.asset !== 'BTC') return;
            if (event.date.slice(0, 4) === year) found[event.type] = true;
        });
        return ['halving', 'mundial', 'eleccion', 'presidente', 'fed'].filter(function (type) { return found[type]; });
    }

    function eventMark(key, events) {
        events = (events || []).filter(function (event) {
            return state.asset === 'BTC' || event.type !== 'halving';
        });
        if (!events.length) return '';
        var types = {};
        events.forEach(function (event) { types[event.type] = true; });
        var type = ['halving', 'mundial', 'eleccion', 'presidente', 'fed'].filter(function (t) { return types[t]; })[0] || 'fed';
        var title = events.map(function (event) { return eventLabel(event.type) + ': ' + event.label; }).join(' · ');
        return '<i class="btc-month-dot ' + type + '" title="' + esc(title) + '"></i>';
    }

    function renderMonthlyTable(stats) {
        var asset = state.asset || 'BTC';
        var assetName = asset === 'ETH' ? 'Ethereum' : asset === 'SOL' ? 'Solana' : 'Bitcoin';
        var rows = completedRows(assetRows(asset));
        if (!rows.length) {
            setHtml('btcMonthlyHeatmap', '<div class="btc-empty">No hay meses disponibles para ' + assetName + '.</div>');
            setHtml('btcMonthSummary', '');
            return;
        }
        setText('btcMonthlyTitle', '¿' + assetName + ' subió o bajó?');
        var returns = monthlyReturns(rows);
        var years = {};
        var eventsByMonth = {};
        var eventsByYear = {};
        (state.data.events || []).forEach(function (event) {
            var month = event.date.slice(0, 7);
            var year = event.date.slice(0, 4);
            if (!eventsByMonth[month]) eventsByMonth[month] = [];
            eventsByMonth[month].push(event);
            if (!eventsByYear[year]) eventsByYear[year] = [];
            eventsByYear[year].push(event);
        });
        rows.forEach(function (p) {
            years[p.date.slice(0, 4)] = true;
        });
        var yearList = Object.keys(years).sort();
        var halvingYears = {};
        if (asset === 'BTC') {
            (state.data.halvings || []).forEach(function (h) { halvingYears[h.date.slice(0, 4)] = true; });
        }
        var monthTotals = MONTHS.map(function () { return { pos: 0, neg: 0 }; });
        var totalPos = 0;
        var totalNeg = 0;
        var eventSigns = { up: {}, down: {} };

        var html = '<table class="btc-month-table"><thead><tr><th>Año</th>' +
            MONTHS.map(function (m) { return '<th>' + m + '</th>'; }).join('') +
            '<th class="btc-month-count-head">+ / −</th><th class="btc-month-events-head">Eventos del año</th></tr></thead><tbody>';

        yearList.forEach(function (year) {
            var rowPos = 0;
            var rowNeg = 0;
            html += '<tr><td class="year">' + year + (halvingYears[year] ? ' <span title="Año de halving">H</span>' : '') + '</td>';
            for (var m = 1; m <= 12; m++) {
                var key = year + '-' + String(m).padStart(2, '0');
                var value = returns[key];
                var monthEvents = eventsByMonth[key] || [];
                var visibleMonthEvents = monthEvents.filter(function (event) {
                    return asset === 'BTC' || event.type !== 'halving';
                });
                var title = key + (Number.isFinite(value) ? ' · ' + pct(value) : ' · sin retorno') +
                    (visibleMonthEvents.length ? ' · ' + visibleMonthEvents.map(function (e) { return eventLabel(e.type); }).join(', ') : '');
                if (!Number.isFinite(value)) {
                    html += '<td class="na" title="' + esc(title) + '">—' + eventMark(key, visibleMonthEvents) + '</td>';
                } else {
                    var cls = value > 0.05 ? 'up' : value < -0.05 ? 'down' : 'flat';
                    if (cls === 'up') { rowPos++; monthTotals[m - 1].pos++; totalPos++; }
                    else if (cls === 'down') { rowNeg++; monthTotals[m - 1].neg++; totalNeg++; }
                    if (cls === 'up' || cls === 'down') {
                        var signKey = cls === 'up' ? 'up' : 'down';
                        monthEvents.forEach(function (event) {
                            if (event.type === 'halving' && asset !== 'BTC') return;
                            eventSigns[signKey][event.type] = (eventSigns[signKey][event.type] || 0) + 1;
                        });
                    }
                    html += '<td class="' + cls + '" title="' + esc(title) + '">' + (value >= 0 ? '+' : '') + value.toFixed(1) + eventMark(key, visibleMonthEvents) + '</td>';
                }
            }
            var yearTypes = eventTypesInYear(year);
            html += '<td class="btc-month-count"><span class="pos">+' + rowPos + '</span><span class="neg">−' + rowNeg + '</span></td>';
            html += '<td class="btc-month-events">' + (yearTypes.length ? yearTypes.map(function (type) {
                return '<span class="btc-month-event-tag ' + type + '">' + eventShort(type) + '</span>';
            }).join('') : '<span class="btc-month-no-event">—</span>') + '</td></tr>';
        });

        html += '</tbody><tfoot><tr><td class="year">Total</td>';
        monthTotals.forEach(function (totals) {
            html += '<td class="btc-month-count"><span class="pos">+' + totals.pos + '</span><span class="neg">−' + totals.neg + '</span></td>';
        });
        html += '<td class="btc-month-count"><span class="pos">+' + totalPos + '</span><span class="neg">−' + totalNeg + '</span></td><td class="btc-month-events"></td></tr></tfoot></table>';
        setHtml('btcMonthlyHeatmap', html);

        var posEvents = Object.keys(eventSigns.up).map(function (type) {
            return eventShort(type) + ' ' + eventSigns.up[type];
        }).join(' · ');
        var negEvents = Object.keys(eventSigns.down).map(function (type) {
            return eventShort(type) + ' ' + eventSigns.down[type];
        }).join(' · ');
        setHtml('btcMonthSummary',
            '<div class="btc-month-summary-box up"><b>Meses positivos: ' + totalPos + '</b><small>Eventos en esos meses: ' + (posEvents || 'sin eventos') + '</small></div>' +
            '<div class="btc-month-summary-box down"><b>Meses negativos: ' + totalNeg + '</b><small>Eventos en esos meses: ' + (negEvents || 'sin eventos') + '</small></div>' +
            '<div class="btc-month-summary-note">El conteo es una coincidencia de calendario, no una relación causal. Los meses planos no se suman.</div>');
    }

    function renderEvents() {
        if (!state.data) return;
        var events = state.data.events || [];
        var filter = state.eventFilter;
        var now = Date.now();
        var distance = function (event) {
            return Math.abs(new Date(event.date + 'T12:00:00Z').getTime() - now);
        };
        var list = events.filter(function (e) { return filter === 'todos' || e.type === filter; })
            .sort(function (a, b) { return distance(a) - distance(b); });
        setText('btcEventCount', list.length + ' eventos');
        document.querySelectorAll('[data-btc-event]').forEach(function (btn) {
            var on = btn.getAttribute('data-btc-event') === filter;
            btn.classList.toggle('on', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        setHtml('btcEventList', list.map(function (e) {
            return '<div class="btc-event-item"><div class="btc-event-date">' + esc(shortDate(e.date)) + '</div><div class="btc-event-label"><span class="btc-event-type ' + esc(e.type) + '">' + esc(eventLabel(e.type)) + '</span>' + esc(e.label) + '</div></div>';
        }).join('') || '<div class="btc-empty">Sin eventos para este filtro.</div>');
    }

    function setBtcEventFilter(filter) {
        if (['todos', 'halving', 'mundial', 'eleccion', 'fed', 'presidente'].indexOf(filter) < 0) return;
        state.eventFilter = filter;
        renderEvents();
    }

    function syncBtcAssetButtons() {
        document.querySelectorAll('[data-btc-asset]').forEach(function (btn) {
            var on = btn.getAttribute('data-btc-asset') === state.asset;
            btn.classList.toggle('on', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    function setBtcAsset(asset) {
        if (['BTC', 'ETH', 'SOL'].indexOf(asset) < 0) return;
        state.asset = asset;
        syncBtcAssetButtons();
        if (state.data) renderBitcoinCycle();
    }

    function renderGold(stats) {
        if (!stats || !stats.gold.length) return;
        var rows = stats.gold;
        var box = chartBase(620, 260, { l: 52, r: 24, t: 18, b: 32 });
        var minX = dateValue(rows[0].date);
        var maxX = dateValue(rows[rows.length - 1].date);
        var base = rows[0].close;
        var vals = rows.map(function (p) { return p.close / base * 100; });
        var minY = Math.min.apply(null, vals) * 0.92;
        var maxY = Math.max.apply(null, vals) * 1.08;
        var html = svgOpen(box, 'Oro normalizado a base 100');
        html += '<rect x="' + box.padL + '" y="' + box.padT + '" width="' + (box.width - box.padL - box.padR) + '" height="' + (box.height - box.padT - box.padB) + '" fill="#0b1220"/>';
        var ticks = 4;
        for (var i = 0; i <= ticks; i++) {
            var v = minY + (maxY - minY) * i / ticks;
            var y = box.padT + (1 - (v - minY) / (maxY - minY)) * (box.height - box.padT - box.padB);
            html += '<line x1="' + box.padL + '" y1="' + y.toFixed(1) + '" x2="' + (box.width - box.padR) + '" y2="' + y.toFixed(1) + '" stroke="#334155" opacity="0.5"/>';
            html += '<text x="' + (box.padL - 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" fill="#64748b" font-size="8">' + v.toFixed(0) + '</text>';
        }
        var y = function (v) { return box.padT + (1 - (v - minY) / (maxY - minY)) * (box.height - box.padT - box.padB); };
        var x = function (date) { return box.padL + ((dateValue(date) - minX) / (maxX - minX)) * (box.width - box.padL - box.padR); };
        var line = rows.map(function (p, idx) { return x(p.date).toFixed(1) + ',' + y(vals[idx]).toFixed(1); }).join(' ');
        html += '<polyline points="' + line + '" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linejoin="round"/>';
        html += '<text x="' + (box.width - box.padR) + '" y="' + (box.padT + 10) + '" text-anchor="end" fill="#fbbf24" font-size="9" font-weight="700">' + pct((rows[rows.length - 1].close / base - 1) * 100) + '</text>';
        html += '<text x="' + box.padL + '" y="' + (box.height - 10) + '" fill="#64748b" font-size="8">' + rows[0].date + '</text>';
        html += '<text x="' + (box.width - box.padR) + '" y="' + (box.height - 10) + '" text-anchor="end" fill="#64748b" font-size="8">' + rows[rows.length - 1].date + '</text>';
        html += '</svg>';
        setHtml('btcGoldChart', html);
    }

    function renderEtf() {
        if (!state.data || !state.data.etfMonthly) return;
        var names = ['IBIT', 'FBTC', 'GBTC'];
        var html = '<div class="btc-etf-list">';
        names.forEach(function (sym) {
            var rows = completedRows(state.data.etfMonthly[sym] || []);
            if (!rows.length) {
                html += '<div class="btc-etf-row"><span class="btc-etf-symbol">' + sym + '</span><span class="btc-etf-meta">sin datos</span><span class="btc-etf-value">—</span></div>';
                return;
            }
            var last = rows[rows.length - 1];
            var base = rows[0].close;
            var ret = (last.close / base - 1) * 100;
            html += '<div class="btc-etf-row"><span class="btc-etf-symbol">' + sym + '</span><span class="btc-etf-meta">' + rows.length + ' meses · desde ' + monthLabel(rows[0].date) + '<br>proxy de precio, no flujo neto</span><span class="btc-etf-value">' + pct(ret) + '<br><small>' + monthLabel(last.date) + '</small></span></div>';
        });
        html += '</div>';
        setHtml('btcEtfList', html);
    }

    function renderSignal(stats) {
        if (!stats || !stats.current) return;
        var tone = stats.zone.tone;
        var status = stats.zone.key === 'baja' || stats.zone.key === 'acumulacion'
            ? 'Contexto bajo / acumulación'
            : stats.zone.key === 'alta' ? 'Contexto alto' : 'Contexto medio';
        if (stats.zone.key === 'baja') status = 'Contexto bajo';
        var sem = $('btcSemaforo');
        if (sem) sem.setAttribute('data-level', tone);
        setText('btcSignalStatus', status);
        var relation = combinedStats();
        var relationText = relation.lastCorr == null
            ? ''
            : (relation.lastCorr >= 0
                ? ' BTC y oro tienden a moverse en la misma dirección.'
                : ' BTC y oro tienden a moverse en direcciones opuestas.');
        setText('btcSignalText', stats.zone.text + '.' + relationText);
        var next = stats.nextEvent ? stats.nextEvent.label + ' · ' + shortDate(stats.nextEvent.date) : 'Sin evento próximo';
        var corrText = relation.lastCorr == null ? '—' : (relation.lastCorr >= 0 ? '+' : '') + relation.lastCorr.toFixed(2);
        var sameText = relation.samePct == null ? '—' : relation.samePct.toFixed(0) + '%';
        var rows = [
            ['Zona de precio', stats.zone.label],
            ['BTC 12 meses', stats.last12 == null ? '—' : pct(stats.last12)],
            ['Oro 12 meses', stats.gold12 == null ? '—' : pct(stats.gold12)],
            ['Correlación 12m', corrText],
            ['Misma dirección', sameText],
            ['Próximo mid-term', next]
        ];
        setHtml('btcSignalRows', rows.map(function (row) {
            return '<div class="btc-signal-row"><span>' + esc(row[0]) + '</span><b>' + esc(row[1]) + '</b></div>';
        }).join(''));
    }

    function pearson(a, b) {
        if (!a.length || a.length !== b.length) return null;
        var ma = a.reduce(function (sum, v) { return sum + v; }, 0) / a.length;
        var mb = b.reduce(function (sum, v) { return sum + v; }, 0) / b.length;
        var num = 0;
        var da = 0;
        var db = 0;
        for (var i = 0; i < a.length; i++) {
            var x = a[i] - ma;
            var y = b[i] - mb;
            num += x * y;
            da += x * x;
            db += y * y;
        }
        if (!da || !db) return null;
        return num / Math.sqrt(da * db);
    }

    function standardize(values) {
        if (!values.length) return [];
        var mean = values.reduce(function (sum, v) { return sum + v; }, 0) / values.length;
        var variance = values.reduce(function (sum, v) { return sum + Math.pow(v - mean, 2); }, 0) / values.length;
        var sd = Math.sqrt(variance) || 1;
        return values.map(function (v) { return (v - mean) / sd; });
    }

    function combinedStats() {
        var btc = completedRows(state.data.btcMonthly);
        var goldMap = {};
        completedRows(state.data.goldMonthly).forEach(function (p) { goldMap[p.date] = p.close; });
        var pairs = [];
        for (var i = 1; i < btc.length; i++) {
            var prev = btc[i - 1];
            var cur = btc[i];
            if (!goldMap[prev.date] || !goldMap[cur.date]) continue;
            var btcReturn = cur.close / prev.close - 1;
            var goldReturn = goldMap[cur.date] / goldMap[prev.date] - 1;
            if (Number.isFinite(btcReturn) && Number.isFinite(goldReturn)) {
                pairs.push({ date: cur.date, btc: btcReturn * 100, gold: goldReturn * 100 });
            }
        }
        var btcReturns = pairs.map(function (p) { return p.btc; });
        var goldReturns = pairs.map(function (p) { return p.gold; });
        var btcZ = standardize(btcReturns);
        var goldZ = standardize(goldReturns);
        var corr = [];
        for (var j = 11; j < pairs.length; j++) {
            corr[j] = pearson(btcReturns.slice(j - 11, j + 1), goldReturns.slice(j - 11, j + 1));
        }
        var valid = 0;
        var same = 0;
        pairs.forEach(function (p) {
            if (p.btc === 0 || p.gold === 0) return;
            valid++;
            if ((p.btc > 0) === (p.gold > 0)) same++;
        });
        return {
            pairs: pairs,
            btcZ: btcZ,
            goldZ: goldZ,
            corr: corr,
            lastCorr: corr.length ? corr[corr.length - 1] : null,
            samePct: valid ? same / valid * 100 : null
        };
    }

    function renderCombined(stats) {
        if (!state.data) return;
        var c = combinedStats();
        if (!c || c.pairs.length < 2) return;
        var box = chartBase(700, 430, { l: 50, r: 30, t: 24, b: 34 });
        var minX = dateValue(c.pairs[0].date);
        var maxX = dateValue(c.pairs[c.pairs.length - 1].date);
        var topH = 170;
        var topBottom = box.padT + topH;
        var corrTop = 236;
        var corrH = 130;
        var corrBottom = corrTop + corrH;
        var allZ = c.btcZ.concat(c.goldZ);
        var maxAbs = Math.max(1, Math.ceil(Math.max.apply(null, allZ.map(function (v) { return Math.abs(v); })) * 10) / 10);
        var zY = function (v) { return box.padT + (1 - (v + maxAbs) / (maxAbs * 2)) * topH; };
        var cY = function (v) { return corrTop + (1 - (v + 1) / 2) * corrH; };
        var x = function (date) { return box.padL + ((dateValue(date) - minX) / (maxX - minX)) * (box.width - box.padL - box.padR); };
        var html = svgOpen(box, 'Bitcoin y oro: retornos estandarizados y correlación móvil');
        html += '<rect x="' + box.padL + '" y="' + box.padT + '" width="' + (box.width - box.padL - box.padR) + '" height="' + (corrBottom - box.padT) + '" fill="#0b1220"/>';
        // Las líneas de retorno están estandarizadas: comparan forma, no precio.
        [-1, 0, 1].forEach(function (v) {
            var yy = zY(v);
            html += '<line x1="' + box.padL + '" y1="' + yy.toFixed(1) + '" x2="' + (box.width - box.padR) + '" y2="' + yy.toFixed(1) + '" stroke="' + (v === 0 ? '#64748b' : '#334155') + '" stroke-width="' + (v === 0 ? '1' : '0.6') + '" opacity="0.65"/>';
            html += '<text x="' + (box.padL - 7) + '" y="' + (yy + 3).toFixed(1) + '" text-anchor="end" fill="#64748b" font-size="8">' + (v > 0 ? '+' : '') + v + '</text>';
        });
        var btcLine = c.btcZ.map(function (v, i) { return x(c.pairs[i].date).toFixed(1) + ',' + zY(v).toFixed(1); }).join(' ');
        var goldLine = c.goldZ.map(function (v, i) { return x(c.pairs[i].date).toFixed(1) + ',' + zY(v).toFixed(1); }).join(' ');
        html += '<polyline points="' + goldLine + '" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-linejoin="round" opacity="0.9"/>';
        html += '<polyline points="' + btcLine + '" fill="none" stroke="#22d3ee" stroke-width="1.8" stroke-linejoin="round"/>';
        html += '<text x="' + box.padL + '" y="' + (box.padT + 12) + '" fill="#22d3ee" font-size="9" font-weight="700">BTC</text>';
        html += '<text x="' + (box.padL + 38) + '" y="' + (box.padT + 12) + '" fill="#fbbf24" font-size="9" font-weight="700">ORO</text>';
        html += '<text x="' + (box.width - box.padR) + '" y="' + (box.padT + 12) + '" text-anchor="end" fill="#64748b" font-size="8">retornos estandarizados</text>';
        // Panel de correlación móvil.
        html += '<text x="' + box.padL + '" y="' + (corrTop - 11) + '" fill="#94a3b8" font-size="8" font-weight="700">CORRELACIÓN MÓVIL 12 MESES</text>';
        [-1, 0, 1].forEach(function (v) {
            var yy = cY(v);
            html += '<line x1="' + box.padL + '" y1="' + yy.toFixed(1) + '" x2="' + (box.width - box.padR) + '" y2="' + yy.toFixed(1) + '" stroke="' + (v === 0 ? '#64748b' : '#334155') + '" stroke-width="' + (v === 0 ? '1' : '0.6') + '" opacity="0.65"/>';
            html += '<text x="' + (box.padL - 7) + '" y="' + (yy + 3).toFixed(1) + '" text-anchor="end" fill="#64748b" font-size="8">' + (v > 0 ? '+' : '') + v + '</text>';
        });
        var corrLine = [];
        for (var i = 0; i < c.corr.length; i++) {
            if (c.corr[i] == null) continue;
            corrLine.push(x(c.pairs[i].date).toFixed(1) + ',' + cY(c.corr[i]).toFixed(1));
        }
        if (corrLine.length) html += '<polyline points="' + corrLine.join(' ') + '" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linejoin="round"/>';
        html += '<text x="' + box.padL + '" y="' + (corrBottom + 14) + '" fill="#64748b" font-size="8">' + c.pairs[0].date + '</text>';
        html += '<text x="' + (box.width - box.padR) + '" y="' + (corrBottom + 14) + '" text-anchor="end" fill="#64748b" font-size="8">' + c.pairs[c.pairs.length - 1].date + '</text>';
        // Líneas verticales de eventos, solo referencias visuales.
        (state.data.events || []).forEach(function (event) {
            if (event.type === 'fed' || event.type === 'halving') return;
            var ex = x(event.date);
            if (ex < box.padL || ex > box.width - box.padR) return;
            var color = event.type === 'mundial' ? '#22c55e' : event.type === 'eleccion' ? '#a78bfa' : '#f9a8d4';
            html += '<line x1="' + ex.toFixed(1) + '" y1="' + box.padT + '" x2="' + ex.toFixed(1) + '" y2="' + corrBottom + '" stroke="' + color + '" stroke-width="1" opacity="0.18"><title>' + esc(shortDate(event.date) + ' · ' + event.label) + '</title></line>';
        });
        html += '</svg>';
        setHtml('btcCombinedChart', html);
    }

    function renderBitcoinCycle() {
        var stats = getStats();
        if (!stats) return;
        renderSummary(stats);
        renderMainChart(stats);
        renderMonthlyTable(stats);
        renderEvents();
        renderGold(stats);
        renderEtf();
        renderSignal(stats);
        renderCombined(stats);
    }

    window.loadBitcoinCycle = loadBitcoinCycle;
    window.setBtcEventFilter = setBtcEventFilter;
    window.setBtcAsset = setBtcAsset;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            if (document.getElementById('tab-btc')) {
                // La carga real se hace al abrir la pestaña; esto deja el estado inicial listo.
                setText('btcSource', 'sin cargar');
            }
        }, { once: true });
    }
})();

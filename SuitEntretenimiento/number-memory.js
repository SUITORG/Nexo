'use strict';

(function () {
  var card = document.getElementById('numCard');
  var body = document.getElementById('numBody');
  var statEl = document.getElementById('numStat');
  if (!card || !body) return;

  var STORE = 'suitNumMem.v1';
  var SIZE = 10;
  var data = null;
  var tab = 'aprender';
  var level = 'basic';
  var decade = '0';
  var queue = [];
  var current = null;
  var answered = false;
  var built = false;

  var state = load();

  function load() {
    var base = { v: 1, day: '', done: {}, stats: { ok: 0, total: 0 } };
    try {
      var raw = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (raw && typeof raw === 'object') {
        base = Object.assign(base, raw);
        base.done = raw.done || {};
        base.stats = Object.assign({ ok: 0, total: 0 }, raw.stats || {});
      }
    } catch (e) {}
    var t = today();
    if (base.day !== t) { base.day = t; base.done = {}; base.stats = { ok: 0, total: 0 }; }
    return base;
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }
  function pad(n) { return String(n).padStart(2, '0'); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(v) {
    return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(list, seed) {
    var a = list.slice(); var r = rng(seed);
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function peg(n) {
    for (var i = 0; i < data.pegs.length; i++) if (data.pegs[i].n === n) return data.pegs[i];
    return null;
  }
  function rangeList() {
    if (level === 'digits') return ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map(function (d) { return '0' + d; });
    if (level === 'all') return data.pegs.map(function (p) { return p.n; });
    return data.pegs.map(function (p) { return p.n; }).filter(function (n) { return Number(n) < 20; });
  }
  function plan(force) {
    if (!data) return [];
    var day = today();
    var key = 'suitNumPlan.' + level;
    try {
      var saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (!force && saved && saved.date === day && Array.isArray(saved.ids)) return saved.ids;
    } catch (e) {}
    var ids = shuffled(rangeList(), hashSeed(day + '-num-' + level)).slice(0, Math.min(SIZE, rangeList().length));
    try { localStorage.setItem(key, JSON.stringify({ date: day, ids: ids })); } catch (e) {}
    return ids;
  }
  function doneCount() {
    var ids = plan(false);
    var n = 0;
    ids.forEach(function (id) { if (state.done[id]) n++; });
    return { n: n, total: ids.length };
  }  function paintStat() {
    if (!data) { statEl.textContent = '\u2014'; return; }
    var d = doneCount();
    statEl.textContent = d.n + '/' + d.total + ' hoy';
  }

  // ---------- UI ----------
  function render() {
    if (!data) { body.innerHTML = '<div class="empty">No se pudo cargar data/number-pegs.json.</div>'; return; }
    document.querySelectorAll('[data-num-tab]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.getAttribute('data-num-tab') === tab));
    });
    paintStat();
    if (tab === 'tabla') renderTabla();
    else if (tab === 'aprender') renderAprender();
    else renderSerie();
  }

  function tabsHtml() {
    return '<div class="lab-modes">' +
      '<button class="tab" type="button" data-num-tab="aprender" aria-selected="' + (tab === 'aprender') + '">Aprender</button>' +
      '<button class="tab" type="button" data-num-tab="serie" aria-selected="' + (tab === 'serie') + '">Serie</button>' +
      '<button class="tab" type="button" data-num-tab="tabla" aria-selected="' + (tab === 'tabla') + '">Tabla 0–99</button>' +
      '</div>';
  }

  function bindTabs() {
    body.querySelectorAll('[data-num-tab]').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-num-tab'); current = null; answered = false; render(); });
    });
  }

  // ---------- Tabla ----------
  function renderTabla() {
    var decades = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    var items = data.pegs.filter(function (p) { return p.n.charAt(0) === decade; });
    body.innerHTML = tabsHtml() +
      '<div class="lab-modes num-decades">' + decades.map(function (d) {
        return '<button class="tab" type="button" data-decade="' + d + '" aria-selected="' + (decade === d) + '">' + d + '0s</button>';
      }).join('') + '</div>' +
      '<div class="num-grid">' + items.map(function (p) {
        return '<div class="num-tile"><span class="num-emoji">' + p.e + '</span><b>' + p.n + '</b><span class="num-word">' + esc(p.w) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="lab-hint">Consejo: la vocal es libre; solo cuentan las consonantes. 14 = t + c → ta<b>c</b>o.</div>';
    bindTabs();
    body.querySelectorAll('[data-decade]').forEach(function (b) {
      b.addEventListener('click', function () { decade = b.getAttribute('data-decade'); renderTabla(); });
    });
  }

  // ---------- Aprender ----------
  function renderAprender() {
    var levels = [
      { id: 'digits', label: '0–9' },
      { id: 'basic', label: '00–19' },
      { id: 'all', label: '00–99' }
    ];
    var d = doneCount();
    if (d.n >= d.total && !answered) { renderDone(); return; }

    body.innerHTML = tabsHtml() +
      '<div class="lab-modes">' + levels.map(function (l) {
        return '<button class="tab" type="button" data-level="' + l.id + '" aria-selected="' + (level === l.id) + '">' + l.label + '</button>';
      }).join('') + '</div>' +
      '<div id="numPanel"></div>';
    bindTabs();
    body.querySelectorAll('[data-level]').forEach(function (b) {
      b.addEventListener('click', function () {
        level = b.getAttribute('data-level');
        current = null; answered = false; queue = [];
        render();
      });
    });
    if (!current || !current.peg) nextQuestion();
    else renderQuestion();
  }

  function nextQuestion() {
    var ids = plan(false).filter(function (id) { return !state.done[id]; });
    if (!ids.length) { renderDone(); return; }
    var id = ids[0];
    var correct = peg(id);
    var pool = rangeList().filter(function (n) { return n !== id; });
    var opts = shuffled(pool, Math.random() * 1e9).slice(0, 3).map(peg);
    opts.push(correct);
    current = { peg: correct, options: shuffled(opts, Math.random() * 1e9) };
    answered = false;
    renderQuestion();
  }

  function renderQuestion() {
    var panel = document.getElementById('numPanel');
    if (!panel) return;
    panel.innerHTML =
      '<div class="lab-prompt-label">&iquest;Qu&eacute; imagen es este n&uacute;mero?</div>' +
      '<div class="num-number">' + current.peg.n + '</div>' +
      '<div class="num-options">' + current.options.map(function (o, i) {
        return '<button class="num-option" type="button" data-opt="' + i + '"><span>' + o.e + '</span>' + esc(o.w) + '</button>';
      }).join('') + '</div>' +
      '<div class="memory-feedback" id="numFeedback" aria-live="polite" hidden></div>' +
      '<div class="lab-actions"><button class="memory-next" type="button" id="numNext" hidden>Siguiente</button></div>';

    panel.querySelectorAll('[data-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () { checkAnswer(btn); });
    });
    document.getElementById('numNext').addEventListener('click', function () { current = null; renderAprender(); });
  }

  function checkAnswer(btn) {
    if (answered) return;
    answered = true;
    var idx = Number(btn.getAttribute('data-opt'));
    var chosen = current.options[idx];
    var ok = chosen.n === current.peg.n;
    state.stats.total++; if (ok) state.stats.ok++;
    state.done[current.peg.n] = true;
    save(); paintStat();

    document.querySelectorAll('[data-opt]').forEach(function (b, i) {
      var o = current.options[i];
      if (o.n === current.peg.n) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
      b.disabled = true;
    });
    var fb = document.getElementById('numFeedback');
    fb.hidden = false;
    fb.className = 'memory-feedback ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = '<b>' + current.peg.n + ' = ' + current.peg.e + ' ' + esc(current.peg.w) + '</b>' +
      '<span class="memory-hint">' + esc(hintFor(current.peg.n)) + '</span>';
    document.getElementById('numNext').hidden = false;
    document.getElementById('numNext').focus();
  }

  function hintFor(n) {
    var parts = String(n).split('').map(function (d) {
      var l = data.letters.filter(function (x) { return String(x.d) === d; })[0];
      return l ? l.letters : d;
    });
    return parts.join('  +  ');
  }

  function renderDone() {
    body.innerHTML = tabsHtml() +
      '<div class="lab-done"><b>&#10003; Completado por hoy</b>' +
      '<span>' + doneCount().total + ' n&uacute;meros &middot; ma&ntilde;ana toca otro grupo.</span>' +
      '<div class="lab-actions"><button class="memory-secondary" type="button" id="numAgain">Practicar extra</button></div></div>';
    bindTabs();
    document.getElementById('numAgain').addEventListener('click', function () {
      state.done = {};
      save(); current = null; renderAprender();
    });
  }

  // ---------- Serie ----------
  function renderSerie() {
    body.innerHTML = tabsHtml() +
      '<div class="lab-modes">' +
        '<button class="tab" type="button" id="serieNum" aria-selected="true">N&uacute;mero &rarr; palabras</button>' +
        '<button class="tab" type="button" id="serieEmoji" aria-selected="false">Emojis &rarr; n&uacute;mero</button>' +
      '</div>' +
      '<div id="numPanel"></div>';
    bindTabs();
    document.getElementById('serieNum').addEventListener('click', function () { newSerie('num'); });
    document.getElementById('serieEmoji').addEventListener('click', function () { newSerie('emoji'); });
    newSerie('num');
  }

  function newSerie(kind) {
    var picks = shuffled(data.pegs, Math.random() * 1e9).slice(0, 3);
    current = { kind: kind, picks: picks, digits: picks.map(function (p) { return p.n; }).join('') };
    answered = false;
    var panel = document.getElementById('numPanel');
    if (kind === 'num') {
      panel.innerHTML =
        '<div class="lab-prompt-label">Convierte el n&uacute;mero en 3 im&aacute;genes y escr&iacute;belas</div>' +
        '<div class="num-number num-long">' + current.digits + '</div>' +
        '<input class="lab-input" id="serieInput" type="text" autocomplete="off" spellcheck="false" placeholder="palabra, palabra, palabra" aria-label="Tres palabras">' +
        '<div class="lab-actions"><button class="memory-primary" type="button" id="serieCheck">Revisar</button>' +
        '<button class="memory-quiet" type="button" id="serieShow">Ver respuesta</button>' +
        '<button class="memory-next" type="button" id="serieNext" hidden>Otra serie</button></div>' +
        '<div class="memory-feedback" id="numFeedback" aria-live="polite" hidden></div>';
    } else {
      panel.innerHTML =
        '<div class="lab-prompt-label">Mira los emojis y reconstruye el n&uacute;mero</div>' +
        '<div class="num-emojis">' + current.picks.map(function (p) { return '<span>' + p.e + '</span>'; }).join('') + '</div>' +
        '<input class="lab-input" id="serieInput" type="text" inputmode="numeric" autocomplete="off" placeholder="6 d&iacute;gitos" aria-label="Numero de 6 digitos">' +
        '<div class="lab-actions"><button class="memory-primary" type="button" id="serieCheck">Revisar</button>' +
        '<button class="memory-quiet" type="button" id="serieShow">Ver respuesta</button>' +
        '<button class="memory-next" type="button" id="serieNext" hidden>Otra serie</button></div>' +
        '<div class="memory-feedback" id="numFeedback" aria-live="polite" hidden></div>';
    }
    document.getElementById('serieCheck').addEventListener('click', checkSerie);
    document.getElementById('serieShow').addEventListener('click', function () { revealSerie(false); });
    document.getElementById('serieNext').addEventListener('click', function () { newSerie(current.kind); });
    document.getElementById('serieInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); checkSerie(); }
    });
    document.getElementById('serieInput').focus();
  }

  function checkSerie() {
    if (answered) return;
    var val = document.getElementById('serieInput').value;
    if (!norm(val)) return;
    var ok;
    if (current.kind === 'num') {
      var parts = norm(val).split(/[,;]+|\s{2,}/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (parts.length < 3) parts = norm(val).split(' ').filter(Boolean);
      ok = current.picks.every(function (p, i) { return norm(parts[i] || '') === norm(p.w); });
    } else {
      ok = norm(val).replace(/\s/g, '') === current.digits;
    }
    revealSerie(ok);
  }

  function revealSerie(ok) {
    answered = true;
    var fb = document.getElementById('numFeedback');
    fb.hidden = false;
    fb.className = 'memory-feedback ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = '<b>' + (ok ? 'Correcto' : 'As&iacute; queda') + '</b>' +
      '<span class="memory-answer-line">' + current.picks.map(function (p) { return p.n + ' = ' + p.e + ' ' + esc(p.w); }).join(' &middot; ') + '</span>';
    document.getElementById('serieCheck').hidden = true;
    document.getElementById('serieShow').hidden = true;
    document.getElementById('serieNext').hidden = false;
    document.getElementById('serieNext').focus();
  }

  // ---------- init ----------
  function boot() {
    if (built) { if (card.open) render(); return; }
    built = true;
    fetch('data/number-pegs.json?v=20261120a', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('sin datos'); return r.json(); })
      .then(function (json) { data = json; paintStat(); if (card.open) render(); })
      .catch(function () { data = null; paintStat(); if (card.open) render(); });
  }

  card.addEventListener('toggle', function () { if (card.open) boot(); });
  boot();
  paintStat();
})();

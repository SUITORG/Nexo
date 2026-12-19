'use strict';

(function () {
  var card = document.getElementById('labCard');
  var body = document.getElementById('labBody');
  var statEl = document.getElementById('labStat');
  if (!card || !body) return;

  var STORE = 'suitEnglishLab.v1';
  var BOXES = [0, 1, 3, 7, 14, 30];
  var PLAN = { dictation: 6, pairs: 6, chunks: 10 };
  var data = null;
  var tab = 'escucha';
  var mode = 'dictado';
  var cat = 'pedir';
  var queue = { dictation: [], pairs: [] };
  var extra = false;
  var started = false;
  var current = null;
  var answered = false;
  var rate = 0.95;

  var state = load();

  function load() {
    var base = {
      v: 2, day: '', stats: { ok: 0, total: 0 },
      chunks: {}, errors: [], plan: null, done: null
    };
    try {
      var raw = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (raw && typeof raw === 'object') {
        base = Object.assign(base, raw);
        base.stats = Object.assign({ ok: 0, total: 0 }, raw.stats || {});
        base.chunks = raw.chunks || {};
        base.errors = Array.isArray(raw.errors) ? raw.errors : [];
        base.plan = raw.plan && typeof raw.plan === 'object' ? raw.plan : null;
        base.done = raw.done && typeof raw.done === 'object' ? raw.done : null;
      }
    } catch (e) {}
    var t = today();
    if (base.day !== t) { base.day = t; base.stats = { ok: 0, total: 0 }; }
    return base;
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
  }

  function pad(n) { return String(n).padStart(2, '0'); }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function addDays(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(v) {
    return String(v || '')
      .toLowerCase()
      .replace(/[\u2019\u2018]/g, "'")
      .replace(/[.,!?;:"\u201c\u201d()]/g, ' ')
      .replace(/[^a-z0-9'\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function record(ok) {
    state.stats.total++;
    if (ok) state.stats.ok++;
    save();
  }

  // ---------- plan diario ----------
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
  function seededShuffle(list, seed) {
    var a = list.slice();
    var rnd = rng(seed);
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildPlan() {
    var day = today();
    if (state.plan && state.plan.date === day) {
      if (!state.done || state.done.date !== day) { state.done = { date: day, ids: {} }; save(); }
      return state.plan;
    }
    var d = seededShuffle(data.dictation, hashSeed(day + '-dict')).slice(0, PLAN.dictation).map(function (x) { return x.id; });
    var p = seededShuffle(data.pairs, hashSeed(day + '-pairs')).slice(0, PLAN.pairs).map(function (x) { return x.id; });
    var c = seededShuffle(data.chunks, hashSeed(day + '-chunks')).slice(0, PLAN.chunks).map(function (x) { return x.id; });
    state.plan = { date: day, dictation: d, pairs: p, chunks: c };
    state.done = { date: day, ids: {} };
    save();
    return state.plan;
  }

  function planIds(kind) {
    if (!state.plan) return [];
    return state.plan[kind] || [];
  }
  function isDone(id) {
    return !!(state.done && state.done.ids && state.done.ids[id]);
  }
  function markDone(id) {
    if (extra) return;
    if (!state.done) state.done = { date: today(), ids: {} };
    state.done.ids[id] = true;
    save();
    paintStat();
  }
  function doneCount(ids) {
    return ids.filter(isDone).length;
  }

  function paintStat() {
    if (!statEl) return;
    if (tab === 'escucha') {
      var ids = planIds(mode === 'dictado' ? 'dictation' : 'pairs');
      statEl.textContent = doneCount(ids) + '/' + ids.length + ' hoy';
    } else if (tab === 'frases') {
      var cids = planIds('chunks');
      statEl.textContent = doneCount(cids) + '/' + cids.length + ' hoy';
    } else {
      statEl.textContent = state.errors.length + (state.errors.length === 1 ? ' error' : ' errores');
    }
  }

  // ---------- voz ----------
  function voice() {
    if (!('speechSynthesis' in window)) return null;
    var list = window.speechSynthesis.getVoices() || [];
    var wants = ['Google US English', 'Microsoft Aria', 'Microsoft Zira', 'Samantha', 'Alex', 'Karen'];
    for (var i = 0; i < wants.length; i++) {
      for (var j = 0; j < list.length; j++) {
        if (list[j].name && list[j].name.indexOf(wants[i]) !== -1) return list[j];
      }
    }
    for (var k = 0; k < list.length; k++) if (/^en[-_]US/i.test(list[k].lang || '')) return list[k];
    for (var m = 0; m < list.length; m++) if (/^en/i.test(list[m].lang || '')) return list[m];
    return null;
  }
  function speak(text, slow) {
    if (!('speechSynthesis' in window)) {
      var fb = document.getElementById('labVoiceNote');
      if (fb) fb.hidden = false;
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US';
      u.rate = slow ? 0.72 : rate;
      var v = voice();
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = function () {};

  // ---------- diff ----------
  function diffHtml(expected, got) {
    var e = String(expected).split(/\s+/);
    var g = norm(got).split(/\s+/).filter(Boolean);
    var n = e.length, m = g.length;
    var dp = [];
    for (var i = 0; i <= n; i++) { dp[i] = []; for (var j = 0; j <= m; j++) dp[i][j] = 0; }
    for (var x = 1; x <= n; x++) {
      for (var y = 1; y <= m; y++) {
        dp[x][y] = norm(e[x - 1]) === g[y - 1] ? dp[x - 1][y - 1] + 1 : Math.max(dp[x - 1][y], dp[x][y - 1]);
      }
    }
    var keep = {};
    var a = n, b = m;
    while (a > 0 && b > 0) {
      if (norm(e[a - 1]) === g[b - 1]) { keep[a - 1] = true; a--; b--; }
      else if (dp[a - 1][b] >= dp[a][b - 1]) a--;
      else b--;
    }
    return e.map(function (w, idx) {
      return keep[idx] ? esc(w) : '<mark class="lab-miss">' + esc(w) + '</mark>';
    }).join(' ');
  }

  // ---------- vistas ----------
  function render() {
    document.querySelectorAll('[data-lab-tab]').forEach(function (btn) {
      btn.setAttribute('aria-selected', String(btn.getAttribute('data-lab-tab') === tab));
    });
    if (!data) {
      body.innerHTML = '<div class="empty">No se pudo cargar <b>data/english-lab.json</b>. Revisa que el archivo exista.</div>';
      paintStat();
      return;
    }
    buildPlan();
    paintStat();
    if (tab === 'escucha') renderEscucha();
    else if (tab === 'frases') renderFrases();
    else renderErrores();
  }

  function renderDone(kind, total) {
    var label = kind === 'dictado' ? 'dictados' : (kind === 'pares' ? 'pares' : 'frases');
    body.innerHTML =
      '<div class="lab-done">' +
        '<b>&#10003; Completado por hoy</b>' +
        '<span>' + total + '/' + total + ' ' + label + ' &middot; ma&ntilde;ana cambian los ejercicios.</span>' +
        '<div class="lab-actions">' +
          '<button class="memory-secondary" type="button" id="labExtra">Practicar extra</button>' +
        '</div>' +
      '</div>';
    document.getElementById('labExtra').addEventListener('click', function () {
      extra = true;
      queue.dictation = [];
      queue.pairs = [];
      render();
    });
  }

  function renderEscucha() {
    body.innerHTML =
      '<div class="lab-modes">' +
        '<button class="tab" type="button" data-lab-mode="dictado" aria-selected="' + (mode === 'dictado') + '">Dictado</button>' +
        '<button class="tab" type="button" data-lab-mode="pares" aria-selected="' + (mode === 'pares') + '">Pares m&iacute;nimos</button>' +
      '</div>' +
      '<div id="labVoiceNote" class="lab-note" hidden>Tu navegador no tiene voz disponible. Aun as&iacute; puedes escribir y revisar.</div>' +
      '<div id="labPanel"></div>';

    body.querySelectorAll('[data-lab-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mode = btn.getAttribute('data-lab-mode');
        started = false;
        extra = false;
        queue.dictation = [];
        queue.pairs = [];
        render();
      });
    });

    var ids = planIds(mode === 'dictado' ? 'dictation' : 'pairs');
    if (!extra && doneCount(ids) >= ids.length) {
      renderDone(mode === 'dictado' ? 'dictado' : 'pares', ids.length);
      return;
    }
    if (!started) { renderStart(ids); return; }
    if (mode === 'dictado') newDictation(); else newPair();
  }

  function renderDictation() {
    var panel = document.getElementById('labPanel');
    panel.innerHTML =
      '<div class="lab-prompt-label">Escucha y escribe exactamente lo que oyes</div>' +
      '<div class="lab-audio-row">' +
        '<button class="memory-secondary" type="button" id="labPlay">&#9654; O&iacute;r frase</button>' +
        '<button class="memory-quiet" type="button" id="labSlow">M&aacute;s lento</button>' +
        '<span class="lab-hint">Se reproduce sola; puedes repetir.</span>' +
      '</div>' +
      '<input class="lab-input" id="labAnswer" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escribe la frase en ingl&eacute;s" aria-label="Respuesta del dictado">' +
      '<div class="lab-actions">' +
        '<button class="memory-primary" type="button" id="labCheck">Revisar</button>' +
        '<button class="memory-next" type="button" id="labNext" hidden>Siguiente</button>' +
      '</div>' +
      '<div class="memory-feedback" id="labFeedback" aria-live="polite" hidden></div>';

    document.getElementById('labPlay').addEventListener('click', function () { speak(current.en, false); });
    document.getElementById('labSlow').addEventListener('click', function () { speak(current.en, true); });
    var input = document.getElementById('labAnswer');
    document.getElementById('labCheck').addEventListener('click', checkDictation);
    document.getElementById('labNext').addEventListener('click', newDictation);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); if (answered) newDictation(); else checkDictation(); }
    });
    input.focus();
  }

  function poolItems(kind) {
    var all = kind === 'dictation' ? data.dictation : data.pairs;
    if (extra) return shuffle(all);
    var ids = planIds(kind);
    var map = {};
    all.forEach(function (x) { map[x.id] = x; });
    return ids.map(function (id) { return map[id]; }).filter(Boolean);
  }

  function nextFrom(kind) {
    var q = kind === 'dictation' ? queue.dictation : queue.pairs;
    if (!q.length) q = poolItems(kind);
    var item = null;
    while (q.length) {
      var candidate = q.pop();
      if (extra || !isDone(candidate.id)) { item = candidate; break; }
    }
    if (kind === 'dictation') queue.dictation = q; else queue.pairs = q;
    return item;
  }

  function renderStart(ids) {
    var panel = document.getElementById('labPanel');
    if (!panel) return;
    var done = doneCount(ids);
    var label = mode === 'dictado' ? 'dictados' : 'pares';
    var text = mode === 'dictado' ? 'Escucha y escribe lo que oigas.' : 'Escucha la palabra y elige cu\u00e1l fue.';
    panel.innerHTML =
      '<div class="lab-start">' +
        '<b>' + (done ? 'Continuar donde ibas' : 'Empezar') + '</b>' +
        '<span>' + text + ' ' + done + ' de ' + ids.length + ' ' + label + ' hoy. El audio suena solo al tocar el bot\u00f3n.</span>' +
        '<div class="lab-actions"><button class="memory-primary" type="button" id="labStart">' + (done ? 'Continuar' : 'Empezar') + ' &rsaquo;</button></div>' +
      '</div>';
    document.getElementById('labStart').addEventListener('click', function () {
      started = true;
      if (mode === 'dictado') newDictation(); else newPair();
    });
  }

  function newDictation() {
    started = true;
    current = nextFrom('dictation');
    if (!current) { renderDone('dictado', planIds('dictation').length); return; }
    answered = false;
    renderDictation();
    setTimeout(function () { speak(current.en, false); }, 260);
  }

  function checkDictation() {
    if (answered) return;
    var input = document.getElementById('labAnswer');
    var got = input.value;
    if (!norm(got)) { input.focus(); return; }
    answered = true;
    var ok = norm(got) === norm(current.en);
    record(ok);
    markDone(current.id);
    var fb = document.getElementById('labFeedback');
    fb.hidden = false;
    fb.className = 'memory-feedback ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = (ok ? '<b>&iexcl;Exacto!</b>' : '<b>Casi. As&iacute; se dice:</b>') +
      '<span class="memory-answer-line">' + diffHtml(current.en, ok ? current.en : got) + '</span>' +
      '<span class="memory-example">' + esc(current.es) + '</span>';
    document.getElementById('labCheck').hidden = true;
    document.getElementById('labNext').hidden = false;
    document.getElementById('labNext').focus();
    if (!ok) speak(current.en, true);
  }

  // ---------- pares minimos ----------
  function renderPairs() {
    var panel = document.getElementById('labPanel');
    panel.innerHTML =
      '<div class="lab-prompt-label">Escucha la palabra y elige cu&aacute;l fue</div>' +
      '<div class="lab-audio-row">' +
        '<button class="memory-secondary" type="button" id="labPlay">&#9654; O&iacute;r otra vez</button>' +
        '<button class="memory-quiet" type="button" id="labSlow">M&aacute;s lento</button>' +
      '</div>' +
      '<div class="lab-pairs">' +
        '<button class="lab-pair" type="button" data-pair="a" id="labPairA"></button>' +
        '<button class="lab-pair" type="button" data-pair="b" id="labPairB"></button>' +
      '</div>' +
      '<div class="lab-actions">' +
        '<button class="memory-next" type="button" id="labNext" hidden>Siguiente</button>' +
      '</div>' +
      '<div class="memory-feedback" id="labFeedback" aria-live="polite" hidden></div>';

    document.getElementById('labPairA').textContent = current.a;
    document.getElementById('labPairB').textContent = current.b;
    document.getElementById('labPlay').addEventListener('click', function () { speak(current[current.target], false); });
    document.getElementById('labSlow').addEventListener('click', function () { speak(current[current.target], true); });
    document.getElementById('labNext').addEventListener('click', newPair);
    panel.querySelectorAll('[data-pair]').forEach(function (btn) {
      btn.addEventListener('click', function () { checkPair(btn); });
    });
    speak(current[current.target], false);
  }

  function newPair() {
    started = true;
    current = nextFrom('pairs');
    if (!current) { renderDone('pares', planIds('pairs').length); return; }
    current.target = Math.random() < 0.5 ? 'a' : 'b';
    answered = false;
    renderPairs();
  }

  function checkPair(btn) {
    if (answered) return;
    answered = true;
    var pick = btn.getAttribute('data-pair');
    var ok = pick === current.target;
    record(ok);
    markDone(current.id);
    document.querySelectorAll('[data-pair]').forEach(function (b) {
      var isTarget = b.getAttribute('data-pair') === current.target;
      if (isTarget) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
      b.disabled = true;
    });
    var fb = document.getElementById('labFeedback');
    fb.hidden = false;
    fb.className = 'memory-feedback ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = '<b>' + (ok ? 'Correcto: ' : 'Era: ') + esc(current[current.target]) + '</b>' +
      '<span class="memory-hint">' + esc(current.hint) + '</span>';
    document.getElementById('labNext').hidden = false;
    document.getElementById('labNext').focus();
  }

  // ---------- frases ----------
  function chunkStat(id) { return state.chunks[id] || null; }
  function chunkDue(id) {
    var p = chunkStat(id);
    return !p || !p.due || p.due <= today();
  }
  function renderFrases() {
    var cats = [
      { id: 'pedir', label: 'Pedir cosas' },
      { id: 'preguntar', label: 'Preguntar' },
      { id: 'casa', label: 'Casa y trastero' },
      { id: 'carro', label: 'Carro y herramientas' }
    ];
    var ids = planIds('chunks');
    if (!extra && doneCount(ids) >= ids.length) { renderDone('frases', ids.length); return; }

    body.innerHTML =
      '<div class="lab-modes">' + cats.map(function (c) {
        return '<button class="tab" type="button" data-lab-cat="' + c.id + '" aria-selected="' + (cat === c.id) + '">' + c.label + '</button>';
      }).join('') + '</div>' +
      '<div id="labPanel"></div>';
    body.querySelectorAll('[data-lab-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cat = btn.getAttribute('data-lab-cat');
        current = null;
        render();
      });
    });
    newChunk();
  }

  function renderChunk() {
    var panel = document.getElementById('labPanel');
    var p = chunkStat(current.id);
    var box = p ? p.box : 0;
    panel.innerHTML =
      '<div class="lab-prompt-label">Di esto en ingl&eacute;s<span class="lab-box">nivel ' + (box + 1) + '/6</span></div>' +
      '<div class="lab-sentence">' + esc(current.es) + '</div>' +
      '<input class="lab-input" id="labAnswer" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escribe tu respuesta en ingl&eacute;s" aria-label="Tu respuesta en ingles">' +
      '<div class="lab-actions">' +
        '<button class="memory-primary" type="button" id="labCheck">Revisar</button>' +
        '<button class="memory-quiet" type="button" id="labHintBtn">Pista</button>' +
        '<button class="memory-next" type="button" id="labNext" hidden>Siguiente</button>' +
      '</div>' +
      '<div class="memory-feedback" id="labFeedback" aria-live="polite" hidden></div>';

    var input = document.getElementById('labAnswer');
    document.getElementById('labCheck').addEventListener('click', checkChunk);
    document.getElementById('labHintBtn').addEventListener('click', function () {
      var words = current.en.split(' ');
      input.value = words.slice(0, 2).join(' ') + ' ';
      input.focus();
    });
    document.getElementById('labNext').addEventListener('click', newChunk);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); if (answered) newChunk(); else checkChunk(); }
    });
    input.focus();
  }

  function newChunk() {
    answered = false;
    var all = data.chunks;
    var map = {};
    all.forEach(function (c) { map[c.id] = c; });
    var ids = planIds('chunks');
    var pending = extra ? all.slice() : ids.map(function (id) { return map[id]; }).filter(Boolean).filter(function (c) { return !isDone(c.id); });
    if (!pending.length) { renderDone('frases', ids.length); return; }
    if (current && pending.length > 1) {
      var filtered = pending.filter(function (c) { return c.id !== current.id; });
      if (filtered.length) pending = filtered;
    }
    pending.sort(function (a, b) { return (chunkDue(b.id) ? 1 : 0) - (chunkDue(a.id) ? 1 : 0); });
    current = pending[0];
    renderChunk();
  }

  function checkChunk() {
    if (answered) return;
    var input = document.getElementById('labAnswer');
    var got = input.value;
    if (!norm(got)) { input.focus(); return; }
    answered = true;
    var ok = norm(got) === norm(current.en);
    var p = chunkStat(current.id) || { box: 0, ok: 0, bad: 0 };
    if (ok) { p.box = Math.min(BOXES.length - 1, p.box + 1); p.ok++; }
    else { p.box = Math.max(0, p.box - 1); p.bad++; }
    p.due = addDays(BOXES[p.box]);
    state.chunks[current.id] = p;
    record(ok);
    markDone(current.id);
    save();

    var fb = document.getElementById('labFeedback');
    fb.hidden = false;
    fb.className = 'memory-feedback ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = '<b>' + (ok ? 'Bien dicho' : 'As&iacute; se dice') + '</b>' +
      '<span class="memory-answer-line">' + diffHtml(current.en, ok ? current.en : got) + '</span>' +
      '<span class="memory-example">' + esc(current.tip) + '</span>';
    document.getElementById('labCheck').hidden = true;
    document.getElementById('labNext').hidden = false;
    document.getElementById('labNext').focus();
    speak(current.en, !ok);
  }

  // ---------- errores ----------
  function renderErrores() {
    var list = state.errors.slice().sort(function (a, b) {
      return String(a.due || '').localeCompare(String(b.due || ''));
    });
    var pending = state.errors.filter(function (e) { return !e.due || e.due <= today(); }).length;
    body.innerHTML =
      '<p class="memory-intro">Tus errores reales valen m&aacute;s que cualquier lista. Agrega la frase que dijiste mal y c&oacute;mo se dice bien.</p>' +
      '<form class="lab-form" id="labErrForm">' +
        '<input class="lab-input" id="labErrWrong" type="text" placeholder="C&oacute;mo lo dije (mal)" aria-label="Frase incorrecta" required>' +
        '<input class="lab-input" id="labErrRight" type="text" placeholder="C&oacute;mo se dice bien" aria-label="Frase correcta" required>' +
        '<input class="lab-input" id="labErrNote" type="text" placeholder="Nota: por qu&eacute; (opcional)" aria-label="Nota">' +
        '<div class="lab-actions">' +
          '<button class="memory-primary" type="submit">Guardar error</button>' +
          '<button class="memory-secondary" type="button" id="labErrPractice"' + (state.errors.length ? '' : ' disabled') + '>Practicar (' + pending + ')</button>' +
        '</div>' +
      '</form>' +
      '<div id="labErrList" class="lab-list">' + (list.length ? list.map(function (e) {
        return '<div class="lab-item"><div><b>' + esc(e.right) + '</b><span>' + esc(e.wrong) + (e.note ? ' &middot; ' + esc(e.note) : '') + '</span></div>' +
          '<button class="memory-quiet" type="button" data-err-del="' + esc(e.id) + '" aria-label="Borrar error">Borrar</button></div>';
      }).join('') : '<div class="empty">A&uacute;n no hay errores guardados. El primero que cometas hoy, an&oacute;talo aqu&iacute;.</div>') + '</div>';

    document.getElementById('labErrForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var wrong = document.getElementById('labErrWrong').value.trim();
      var right = document.getElementById('labErrRight').value.trim();
      if (!wrong || !right) return;
      state.errors.push({
        id: 'e' + Date.now(), wrong: wrong, right: right,
        note: document.getElementById('labErrNote').value.trim(),
        box: 0, due: today()
      });
      save();
      paintStat();
      renderErrores();
    });
    document.getElementById('labErrPractice').addEventListener('click', startErrorPractice);
    body.querySelectorAll('[data-err-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-err-del');
        state.errors = state.errors.filter(function (e) { return e.id !== id; });
        save();
        paintStat();
        renderErrores();
      });
    });
  }

  function startErrorPractice() {
    var due = state.errors.filter(function (e) { return !e.due || e.due <= today(); });
    var pool = due.length ? due : state.errors;
    if (!pool.length) return;
    var item = pool[Math.floor(Math.random() * pool.length)];
    body.querySelectorAll('.lab-form, .lab-list, #labPanel').forEach(function (el) { el.remove(); });
    var wrap = document.createElement('div');
    wrap.id = 'labPanel';
    body.appendChild(wrap);
    wrap.innerHTML =
      '<div class="lab-prompt-label">Corrige tu error</div>' +
      '<div class="lab-sentence">' + esc(item.wrong) + '</div>' +
      '<input class="lab-input" id="labAnswer" type="text" autocomplete="off" spellcheck="false" placeholder="Escr&iacute;belo bien" aria-label="Correccion">' +
      '<div class="lab-actions">' +
        '<button class="memory-primary" type="button" id="labCheck">Revisar</button>' +
        '<button class="memory-quiet" type="button" id="labBack">Volver</button>' +
        '<button class="memory-next" type="button" id="labNext" hidden>Siguiente</button>' +
      '</div>' +
      '<div class="memory-feedback" id="labFeedback" aria-live="polite" hidden></div>';

    var answeredLocal = false;
    var input = document.getElementById('labAnswer');
    document.getElementById('labBack').addEventListener('click', renderErrores);
    document.getElementById('labCheck').addEventListener('click', function () {
      if (answeredLocal) return;
      var got = input.value;
      if (!norm(got)) { input.focus(); return; }
      answeredLocal = true;
      var ok = norm(got) === norm(item.right);
      var box = item.box || 0;
      if (ok) box = Math.min(BOXES.length - 1, box + 1); else box = Math.max(0, box - 1);
      item.box = box;
      item.due = addDays(BOXES[box]);
      record(ok);
      save();
      var fb = document.getElementById('labFeedback');
      fb.hidden = false;
      fb.className = 'memory-feedback ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = '<b>' + (ok ? 'Correcto' : 'As&iacute; es') + '</b><span class="memory-answer-line">' + diffHtml(item.right, ok ? item.right : got) + '</span>' +
        (item.note ? '<span class="memory-example">' + esc(item.note) + '</span>' : '');
      document.getElementById('labCheck').hidden = true;
      document.getElementById('labNext').hidden = false;
      document.getElementById('labNext').focus();
      speak(item.right, false);
    });
    document.getElementById('labNext').addEventListener('click', startErrorPractice);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); document.getElementById('labCheck').click(); }
    });
    input.focus();
  }

  // ---------- eventos globales ----------
  document.querySelectorAll('[data-lab-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      tab = btn.getAttribute('data-lab-tab');
      current = null;
      started = false;
      extra = false;
      render();
    });
  });

  fetch('data/english-lab.json?v=20261120b', { cache: 'no-store' })
    .then(function (res) { if (!res.ok) throw new Error('sin datos'); return res.json(); })
    .then(function (json) { data = json; buildPlan(); render(); })
    .catch(function () { data = null; render(); });
})();

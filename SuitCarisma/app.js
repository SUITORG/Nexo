/* SuitCarisma · Carisma 28 */
(function () {
  'use strict';

  var DATA = window.CARISMA_DATA;
  if (!DATA || !Array.isArray(DATA.days)) {
    document.body.innerHTML = '<p style="padding:24px;font-family:sans-serif">No se cargó data.js. Abre index.html desde la carpeta SuitCarisma.</p>';
    return;
  }

  var STORAGE_KEY = 'suitCarisma.v1';
  var TOTAL_DAYS = 28;
  var TOTAL_SECONDS = 540;
  var PHASE_SECONDS = 180;
  var WEEK_COLORS = ['#3b82f6', '#8b5cf6', '#f59e0b', '#22c55e'];
  var GENERIC_CHALLENGES = [
    'Entras a una sala de juntas donde no conoces a nadie. Saluda y preséntate en 15 segundos.',
    'Alguien te interrumpe con agresividad. Pide un turno breve y responde con calma.',
    'Te piden un favor que no puedes hacer. Di no y ofrece una alternativa.',
    'Un cliente te acusa de un retraso. Responde con hechos y una propuesta.',
    'Estás en una fiesta y el grupo habla de algo que no dominas. Haz una pregunta honesta.',
    'Tu jefe te pide algo urgente cuando ya tienes todo lleno. Marca un límite claro.',
    'Un amigo te cuenta un problema. Escucha, reformula y no des consejo.'
  ];
  var GENERIC_CHALLENGES_EN = [
    'You walk into a boardroom where you don\'t know anyone. Say hello and introduce yourself in 15 seconds.',
    'Someone interrupts you aggressively. Ask for a brief turn and respond calmly.',
    'Someone asks you for a favor you can\'t do. Say no and offer an alternative.',
    'A client accuses you of a delay. Respond with facts and a proposal.',
    'You\'re at a party and the group is talking about something you don\'t know well. Ask an honest question.',
    'Your boss asks for something urgent when your schedule is already full. Set a clear boundary.',
    'A friend tells you about a problem. Listen, paraphrase, and don\'t give advice.'
  ];
  var PHASE_NAMES = ['', 'Concepto y guion', 'Entrenamiento vocal y espejo', 'Simulador de reto en frío'];

  var state = loadState();
  var currentDay = null;
  var currentPhase = 1;
  var timer = { elapsed: 0, running: false, id: null, started: false };
  var challenge = { text: '', en: '', time: 30, id: null, running: false };
  var media = { recorder: null, stream: null, chunks: [], url: null };
  var lastIcebreaker = '';
  var lastIcebreakerEn = '';
  var lastPresentation = '';
  var lastPresentationEn = '';
  var deferredInstallPrompt = null;

  function $(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function enLine(value) {
    if (!value) return '';
    return '<span class="en-trans" lang="en">' + esc(String(value).replace(/\|\|/g, ' · ')) + '</span>';
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function todayStr(d) {
    var x = d || new Date();
    return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  }
  function yesterdayStr() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return todayStr(d);
  }
  function defaultState() {
    return { completed: {}, notes: {}, streak: { count: 0, lastDate: null }, settings: { theme: 'dark' } };
  }
  function loadState() {
    var base = defaultState();
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return base;
      base.completed = (raw.completed && typeof raw.completed === 'object') ? raw.completed : {};
      base.notes = (raw.notes && typeof raw.notes === 'object') ? raw.notes : {};
      base.streak = (raw.streak && typeof raw.streak === 'object') ? raw.streak : base.streak;
      base.settings = (raw.settings && typeof raw.settings === 'object') ? raw.settings : base.settings;
    } catch (e) { /* localStorage no disponible */ }
    return base;
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* seguimos en memoria */ }
  }
  function dayByNumber(n) {
    for (var i = 0; i < DATA.days.length; i++) if (DATA.days[i].day === n) return DATA.days[i];
    return null;
  }
  function completedCount() {
    var n = 0;
    for (var i = 1; i <= TOTAL_DAYS; i++) if (state.completed[i]) n++;
    return n;
  }
  function nextDay() {
    for (var i = 1; i <= TOTAL_DAYS; i++) if (!state.completed[i]) return i;
    return TOTAL_DAYS;
  }
  function allDone() { return completedCount() >= TOTAL_DAYS; }

  function showToast(message, isError) {
    var el = $('toast');
    el.textContent = message;
    el.classList.toggle('error', !!isError);
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  // ---------- Dashboard ----------
  function renderDashboard() {
    var count = completedCount();
    var pct = Math.round((count / TOTAL_DAYS) * 100);
    var next = nextDay();
    $('topStreak').textContent = state.streak.count || 0;
    $('statStreak').textContent = state.streak.count || 0;
    $('statDone').textContent = count;
    $('statToday').textContent = allDone() ? 'Completado' : 'Día ' + next;
    $('statTodaySub').textContent = allDone() ? 'Repasa cuando quieras' : '9 minutos';
    $('progressPct').textContent = pct + '%';
    $('progressRing').style.strokeDashoffset = String(326.73 * (1 - count / TOTAL_DAYS));
    $('todayPill').textContent = allDone() ? '28/28' : 'Día ' + next;
    $('startTodayBtn').textContent = allDone() ? 'Repasar un día' : 'Iniciar práctica de hoy (9 min)';

    var html = '';
    DATA.weeks.forEach(function (week) {
      var days = DATA.days.filter(function (d) { return d.week === week.week; });
      var done = days.filter(function (d) { return state.completed[d.day]; }).length;
      var color = WEEK_COLORS[(week.week - 1) % WEEK_COLORS.length];
      html += '<section class="week" style="--week-color:' + color + '">' +
        '<div class="week-head"><div><span class="week-num">Semana ' + week.week + '</span><h3>' + esc(week.title) + '</h3><p>' + esc(week.desc) + '</p></div>' +
        '<span class="week-progress">' + done + '/7</span></div><div class="day-grid">';
      days.forEach(function (d) {
        var isDone = !!state.completed[d.day];
        var isCurrent = !allDone() && d.day === next;
        var cls = 'day-card' + (isDone ? ' done' : '') + (isCurrent ? ' current' : '');
        html += '<button type="button" class="' + cls + '" data-day="' + d.day + '" aria-label="Día ' + d.day + ': ' + esc(d.title) + '">' +
          (isDone ? '<span class="check" aria-hidden="true">✓</span>' : (isCurrent ? '<span class="today-dot" aria-hidden="true"></span>' : '')) +
          '<span class="dnum">Día ' + d.day + '</span><span class="dtitle">' + esc(d.title) + '</span>' +
          '<span class="dmeta">' + (isDone ? 'Completado' : (isCurrent ? 'Hoy · 9 min' : '9 min')) + '</span></button>';
      });
      html += '</div></section>';
    });
    $('weekList').innerHTML = html;
    Array.prototype.forEach.call($('weekList').querySelectorAll('[data-day]'), function (btn) {
      btn.addEventListener('click', function () { openLesson(Number(btn.getAttribute('data-day'))); });
    });
  }

  // ---------- Views ----------
  function showView(name) {
    ['dashboardView', 'lessonView', 'toolkitView', 'settingsView'].forEach(function (id) {
      $(id).hidden = id !== name;
    });
    if (name !== 'lessonView') { stopLessonTimers(); stopRecording(true); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Lesson ----------
  function openLesson(dayNumber) {
    var d = dayByNumber(dayNumber);
    if (!d) return;
    stopLessonTimers();
    stopRecording(true);
    currentDay = dayNumber;
    currentPhase = 1;
    timer = { elapsed: 0, running: false, id: null, started: false };
    challenge = { text: '', time: 30, id: null, running: false };
    $('lessonDayLabel').textContent = 'Día ' + d.day + ' · Semana ' + d.week;
    $('lessonTitle').textContent = d.title;
    $('lessonGoal').textContent = d.goal;
    $('dayNotes').value = state.notes[d.day] || '';
    showView('lessonView');
    renderPhase();
    renderTimer();
    renderTabs();
  }
  function stopLessonTimers() {
    timer.running = false;
    if (timer.id) { clearInterval(timer.id); timer.id = null; }
    if (challenge.id) { clearInterval(challenge.id); challenge.id = null; }
    challenge.running = false;
  }
  function renderTimer() {
    var remaining = Math.max(0, TOTAL_SECONDS - timer.elapsed);
    $('timerText').textContent = pad(Math.floor(remaining / 60)) + ':' + pad(remaining % 60);
    $('timerFill').style.width = Math.min(100, (timer.elapsed / TOTAL_SECONDS) * 100) + '%';
    $('timerCaption').textContent = timer.elapsed >= TOTAL_SECONDS ? 'completado' : (timer.running ? 'en curso' : (timer.started ? 'en pausa' : 'tiempo restante'));
    var btn = $('startTimerBtn');
    if (timer.elapsed >= TOTAL_SECONDS) btn.textContent = 'Práctica completada ✓';
    else if (timer.running) btn.textContent = 'Pausar';
    else if (timer.started) btn.textContent = 'Continuar';
    else btn.textContent = 'Iniciar 9 min';
    $('nextPhaseBtn').hidden = currentPhase >= 3;
    $('nextPhaseBtn').textContent = 'Siguiente fase →';
  }
  function startTimer() {
    if (timer.running || timer.elapsed >= TOTAL_SECONDS) return;
    timer.started = true;
    timer.running = true;
    timer.id = setInterval(function () {
      if (!timer.running) return;
      timer.elapsed++;
      var auto = timer.elapsed >= 360 ? 3 : (timer.elapsed >= 180 ? 2 : 1);
      if (auto > currentPhase) { currentPhase = auto; renderPhase(); renderTabs(); }
      if (timer.elapsed >= TOTAL_SECONDS) {
        timer.elapsed = TOTAL_SECONDS;
        timer.running = false;
        clearInterval(timer.id); timer.id = null;
        renderPhase();
        showToast('Práctica de 9 minutos completada');
      }
      renderTimer();
    }, 1000);
    renderTimer();
  }
  function pauseTimer() {
    timer.running = false;
    if (timer.id) { clearInterval(timer.id); timer.id = null; }
    renderTimer();
  }
  function toggleTimer() {
    if (timer.elapsed >= TOTAL_SECONDS) return;
    if (timer.running) pauseTimer(); else startTimer();
  }
  function renderTabs() {
    Array.prototype.forEach.call($('phaseTabs').querySelectorAll('[data-phase]'), function (b) {
      b.setAttribute('aria-selected', Number(b.getAttribute('data-phase')) === currentPhase ? 'true' : 'false');
    });
  }
  function setPhase(n) {
    if (currentPhase === 2 && n !== 2) stopRecording(true);
    currentPhase = n;
    renderTabs();
    renderPhase();
    renderTimer();
  }
  function renderPhase() {
    var d = dayByNumber(currentDay);
    if (!d) return;
    if (currentPhase !== 2) stopRecording(true);
    if (currentPhase !== 3 && challenge.id) { clearInterval(challenge.id); challenge.id = null; challenge.running = false; }
    var el = $('phaseContent');
    if (currentPhase === 1) {
      var no = d.noSay.map(function (x, i) { return '<li>' + esc(x) + enLine(d.noSayEn && d.noSayEn[i]) + '</li>'; }).join('');
      var yes = d.yesSay.map(function (x, i) { return '<li>' + esc(x) + enLine(d.yesSayEn && d.yesSayEn[i]) + '</li>'; }).join('');
      var phrases = d.phrases.map(function (x, i) {
        return '<div class="phrase-line">' + esc(x.replace(/\|\|/g, ' · ')) + enLine(d.phrasesEn && d.phrasesEn[i]) + '</div>';
      }).join('');
      el.innerHTML = '<div class="concept-card"><h3>La idea de hoy</h3><p>' + esc(d.concept) + '</p></div>' +
        '<div class="contrast-grid"><div class="contrast-card no"><h4>Qué NO decir</h4><ul>' + no + '</ul></div>' +
        '<div class="contrast-card yes"><h4>Qué SÍ decir</h4><ul>' + yes + '</ul></div></div>' +
        '<div class="info-card"><h3>Frases modelo</h3><div class="phrase-list">' + phrases + '</div></div>' +
        '<div class="concept-card"><h3>Para llevarte</h3><p>' + esc(d.key) + '</p></div>';
    } else if (currentPhase === 2) {
      var tele = d.phrases.map(function (p, idx) {
        var parts = String(p).split('||').map(function (x) { return x.trim(); }).filter(Boolean);
        var line = parts.map(function (part, i) {
          return esc(part) + (i < parts.length - 1 ? ' <span class="pause-chip">⏸ 2 s</span> ' : '');
        }).join('');
        return '<div class="tele-line">' + line + enLine(d.phrasesEn && d.phrasesEn[idx]) + '</div>';
      }).join('');
      el.innerHTML = '<div class="info-card"><h3>Teleprompter</h3><p class="muted">Lee en voz alta. Cuando veas <strong>⏸ 2 s</strong>, detente dos segundos completos.</p><div class="teleprompter" style="margin-top:12px">' + tele + '</div></div>' +
        '<div class="info-card"><h3>Graba tu voz</h3><p class="muted">Escúchate una vez. No busques perfección: busca ritmo y pausas.</p>' +
        '<div class="recorder-box" style="margin-top:12px"><button type="button" class="rec-btn" id="recBtn">● Grabar mi voz</button><span class="rec-status" id="recStatus">Listo para grabar</span></div>' +
        '<div id="recError"></div><audio id="recAudio" controls hidden></audio></div>';
      bindPhase2();
    } else {
      el.innerHTML = '<div class="challenge-card"><h3>Reto en frío</h3><p class="muted">Responde en voz alta, sin leer. Tienes 30 segundos.</p>' +
        '<div class="challenge-text" id="challengeText">...</div><div class="en-trans" id="challengeEn" lang="en"></div><div class="challenge-timer" id="challengeTimer">00:30</div>' +
        '<div class="challenge-actions"><button type="button" class="ghost-btn small" id="newChallengeBtn">Nuevo reto</button>' +
        '<button type="button" class="ghost-btn small" id="challengeDoneBtn">Ya respondí</button></div></div>';
      startChallenge();
    }
    renderTimer();
  }

  // Phase 2 recorder
  function bindPhase2() {
    var btn = $('recBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (media.recorder && media.recorder.state === 'recording') stopRecording();
      else startRecording();
    });
  }
  function startRecording() {
    var err = $('recError');
    if (err) err.innerHTML = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      showRecorderError('Este navegador no permite grabar audio. Puedes practicar en voz alta sin grabar.');
      return;
    }
    if (media.url) { URL.revokeObjectURL(media.url); media.url = null; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      media.stream = stream;
      media.chunks = [];
      media.recorder = new MediaRecorder(stream);
      media.recorder.ondataavailable = function (e) { if (e.data && e.data.size) media.chunks.push(e.data); };
      media.recorder.onstop = function () {
        var blob = new Blob(media.chunks, { type: media.recorder.mimeType || 'audio/webm' });
        media.url = URL.createObjectURL(blob);
        var audio = $('recAudio');
        if (audio) { audio.src = media.url; audio.hidden = false; }
        var status = $('recStatus');
        if (status) status.textContent = 'Grabación lista';
        if (media.stream) media.stream.getTracks().forEach(function (t) { t.stop(); });
        media.stream = null;
        var btn = $('recBtn');
        if (btn) { btn.textContent = '● Grabar de nuevo'; btn.classList.remove('recording'); }
      };
      media.recorder.start();
      var btn = $('recBtn');
      if (btn) { btn.textContent = '■ Detener grabación'; btn.classList.add('recording'); }
      var status = $('recStatus');
      if (status) status.textContent = 'Grabando...';
    }).catch(function () {
      showRecorderError('No se pudo acceder al micrófono. Revisa el permiso del navegador o practica sin grabar.');
    });
  }
  function showRecorderError(message) {
    var err = $('recError');
    if (err) err.innerHTML = '<p class="rec-error" style="margin-top:10px">' + esc(message) + '</p>';
  }
  function stopRecording(silent) {
    if (media.recorder && media.recorder.state !== 'inactive') {
      try { media.recorder.stop(); } catch (e) {}
    }
    if (media.stream) {
      try { media.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      media.stream = null;
    }
    var btn = $('recBtn');
    if (btn) { btn.classList.remove('recording'); if (!silent) btn.textContent = '● Grabar mi voz'; }
  }

  // Phase 3 challenge
  function pickChallenge() {
    var d = dayByNumber(currentDay);
    var dayCh = d ? d.challenges : [];
    var dayEn = d ? (d.challengesEn || []) : [];
    var all = dayCh.concat(GENERIC_CHALLENGES);
    var allEn = dayCh.map(function (x, i) { return dayEn[i] || ''; }).concat(GENERIC_CHALLENGES_EN);
    var idx = Math.floor(Math.random() * all.length);
    if (all.length > 1) {
      var tries = 0;
      while (all[idx] === challenge.text && tries++ < 8) idx = Math.floor(Math.random() * all.length);
    }
    challenge.text = all[idx];
    challenge.en = allEn[idx] || '';
    challenge.time = 30;
    return challenge.text;
  }
  function startChallenge() {
    if (challenge.id) { clearInterval(challenge.id); challenge.id = null; }
    pickChallenge();
    challenge.running = true;
    renderChallenge();
    challenge.id = setInterval(function () {
      challenge.time--;
      if (challenge.time <= 0) {
        challenge.time = 0;
        challenge.running = false;
        clearInterval(challenge.id); challenge.id = null;
        var t = $('challengeTimer');
        if (t) t.textContent = 'Tiempo';
        var txt = $('challengeText');
        if (txt) txt.textContent = 'Tiempo. Respira y repite tu respuesta en una frase.';
        var en = $('challengeEn');
        if (en) en.textContent = 'Time. Breathe and repeat your answer in one sentence.';
        return;
      }
      var t2 = $('challengeTimer');
      if (t2) t2.textContent = '00:' + pad(challenge.time);
    }, 1000);
  }
  function renderChallenge() {
    var txt = $('challengeText');
    if (txt) txt.textContent = challenge.text;
    var en = $('challengeEn');
    if (en) en.textContent = challenge.en || '';
    var t = $('challengeTimer');
    if (t) t.textContent = '00:' + pad(challenge.time);
    var btn = $('newChallengeBtn');
    if (btn) btn.onclick = startChallenge;
    var done = $('challengeDoneBtn');
    if (done) done.onclick = function () { showToast('Bien. Ahora repítelo en voz alta una vez más.'); };
  }

  // Mark complete
  function markDayComplete(dayNumber) {
    if (state.completed[dayNumber]) { showToast('Ya completaste este día'); return; }
    state.completed[dayNumber] = { at: new Date().toISOString() };
    var today = todayStr();
    if (state.streak.lastDate !== today) {
      if (state.streak.lastDate === yesterdayStr()) state.streak.count = (state.streak.count || 0) + 1;
      else state.streak.count = 1;
      state.streak.lastDate = today;
    }
    saveState();
    showToast('Día ' + dayNumber + ' completado. ¡Buen trabajo!');
    renderDashboard();
    setTimeout(function () { showView('dashboardView'); }, 550);
  }

  // ---------- Toolkit ----------
  function showTool(name) {
    ['presentation', 'icebreaker', 'emergency'].forEach(function (key) {
      $('tool' + key.charAt(0).toUpperCase() + key.slice(1)).hidden = key !== name;
    });
    Array.prototype.forEach.call($('toolTabs').querySelectorAll('[data-tool]'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-tool') === name);
      b.setAttribute('aria-selected', b.getAttribute('data-tool') === name ? 'true' : 'false');
    });
  }
  function copyText(text) {
    if (!text) return;
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); showToast('Copiado'); } catch (e) { showToast('No se pudo copiar', true); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast('Copiado'); }).catch(fallback);
    } else fallback();
  }
  function generatePresentation() {
    var name = $('presName').value.trim();
    var what = $('presWhat').value.trim();
    var passion = $('presPassion').value.trim();
    var whatEn = $('presWhatEn').value.trim();
    var passionEn = $('presPassionEn').value.trim();
    var err = $('presError');
    if (!name || !what || !passion || !whatEn || !passionEn) {
      err.textContent = 'Completa nombre, qué haces, qué te apasiona y sus dos datos en inglés.';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    var templates = DATA.tools.presentationTemplates;
    var templatesEn = DATA.tools.presentationTemplatesEn || [];
    var idx = Math.floor(Math.random() * templates.length);
    var whatCap = what.charAt(0).toUpperCase() + what.slice(1);
    var whatEnCap = whatEn.charAt(0).toUpperCase() + whatEn.slice(1);
    function fillEs(str) {
      return String(str || '').replace('{nombre}', name).replace('{haces}', whatCap).replace('{pasion}', passion);
    }
    function fillEn(str) {
      return String(str || '').replace('{nombre}', name).replace('{haces}', whatEnCap).replace('{pasion}', passionEn);
    }
    lastPresentation = fillEs(templates[idx]);
    lastPresentationEn = templatesEn[idx] ? fillEn(templatesEn[idx]) : '';
    $('presOutputText').textContent = lastPresentation;
    $('presOutputEn').textContent = lastPresentationEn;
    $('presOutput').hidden = false;
  }
  function generateIcebreaker() {
    var context = $('iceContext').value;
    var pool = (DATA.tools.icebreakers && DATA.tools.icebreakers[context]) || [];
    var poolEn = (DATA.tools.icebreakersEn && DATA.tools.icebreakersEn[context]) || [];
    if (!pool.length) return;
    var idx = Math.floor(Math.random() * pool.length);
    var tries = 0;
    while (pool[idx] === lastIcebreaker && pool.length > 1 && tries++ < 8) idx = Math.floor(Math.random() * pool.length);
    lastIcebreaker = pool[idx];
    lastIcebreakerEn = poolEn[idx] || '';
    $('iceOutputText').textContent = lastIcebreaker;
    $('iceOutputEn').textContent = lastIcebreakerEn;
    $('iceOutput').hidden = false;
  }
  function renderEmergency() {
    var wrap = $('emergencyList');
    var html = '';
    DATA.tools.emergency.forEach(function (group) {
      html += '<div class="emergency-card"><h3><span aria-hidden="true">' + esc(group.icon) + '</span> ' + esc(group.title) + enLine(group.titleEn) + '</h3><ul>';
      group.phrases.forEach(function (p, i) {
        html += '<li>' + esc(p) + enLine(group.phrasesEn && group.phrasesEn[i]) + '<br><button type="button" data-emergency="' + group.id + '" data-index="' + i + '">Copiar</button></li>';
      });
      html += '</ul></div>';
    });
    wrap.innerHTML = html;
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-emergency]'), function (btn) {
      btn.addEventListener('click', function () {
        var group = DATA.tools.emergency.filter(function (g) { return g.id === btn.getAttribute('data-emergency'); })[0];
        if (group) {
          var i = Number(btn.getAttribute('data-index'));
          var txt = 'ES:\n' + group.phrases[i];
          if (group.phrasesEn && group.phrasesEn[i]) txt += '\n\nEN:\n' + group.phrasesEn[i];
          copyText(txt);
        }
      });
    });
  }

  // ---------- Settings ----------
  function applyTheme() {
    var theme = state.settings.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    Array.prototype.forEach.call($('themeToggle').querySelectorAll('[data-theme]'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-theme') === theme);
    });
  }
  function exportProgress() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'carisma28-progreso.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('Progreso exportado');
  }
  function resetProgress() {
    state = defaultState();
    saveState();
    applyTheme();
    renderDashboard();
    $('resetConfirm').hidden = true;
    showToast('Progreso borrado');
  }

  // ---------- Init ----------
  function goBackToHub(e) {
    if (e) e.preventDefault();
    if (history.length > 1 && document.referrer) { history.back(); return; }
    window.location.href = '../SuitEntretenimiento/index.html';
  }

  function bindEvents() {
    $('brandBtn').addEventListener('click', function () { showView('dashboardView'); });
    $('backHubBtn').addEventListener('click', goBackToHub);
    $('toolkitBtn').addEventListener('click', function () { showView('toolkitView'); showTool('presentation'); });
    $('settingsBtn').addEventListener('click', function () { showView('settingsView'); });
    $('startTodayBtn').addEventListener('click', function () { openLesson(nextDay()); });
    $('backBtn').addEventListener('click', function () { showView('dashboardView'); });
    $('toolkitBackBtn').addEventListener('click', function () { showView('dashboardView'); });
    $('settingsBackBtn').addEventListener('click', function () { showView('dashboardView'); });
    $('startTimerBtn').addEventListener('click', toggleTimer);
    $('nextPhaseBtn').addEventListener('click', function () {
      if (currentPhase < 3) setPhase(currentPhase + 1);
      else markDayComplete(currentDay);
    });
    $('completeDayBtn').addEventListener('click', function () {
      if (currentDay) markDayComplete(currentDay);
    });
    Array.prototype.forEach.call($('phaseTabs').querySelectorAll('[data-phase]'), function (b) {
      b.addEventListener('click', function () { setPhase(Number(b.getAttribute('data-phase'))); });
    });
    $('dayNotes').addEventListener('input', function () {
      if (!currentDay) return;
      state.notes[currentDay] = $('dayNotes').value;
      saveState();
      $('notesStatus').textContent = 'guardado';
      clearTimeout(bindEvents._notes);
      bindEvents._notes = setTimeout(function () { $('notesStatus').textContent = 'se guardan solo'; }, 1200);
    });
    Array.prototype.forEach.call($('toolTabs').querySelectorAll('[data-tool]'), function (b) {
      b.addEventListener('click', function () { showTool(b.getAttribute('data-tool')); });
    });
    $('presGenerate').addEventListener('click', generatePresentation);
    $('presCopy').addEventListener('click', function () {
      var txt = 'ES:\n' + lastPresentation;
      if (lastPresentationEn) txt += '\n\nEN:\n' + lastPresentationEn;
      copyText(txt);
    });
    $('iceGenerate').addEventListener('click', generateIcebreaker);
    $('iceCopy').addEventListener('click', function () {
      var txt = 'ES:\n' + $('iceOutputText').textContent;
      if ($('iceOutputEn').textContent) txt += '\n\nEN:\n' + $('iceOutputEn').textContent;
      copyText(txt);
    });
    $('themeToggle').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-theme]') : null;
      if (!b) return;
      state.settings.theme = b.getAttribute('data-theme');
      saveState(); applyTheme();
    });
    $('exportBtn').addEventListener('click', exportProgress);
    $('resetBtn').addEventListener('click', function () { $('resetConfirm').hidden = false; });
    $('resetNo').addEventListener('click', function () { $('resetConfirm').hidden = true; });
    $('resetYes').addEventListener('click', resetProgress);
    $('installBtn').addEventListener('click', function () {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function () { deferredInstallPrompt = null; $('installBtn').hidden = true; });
    });
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferredInstallPrompt = e; $('installBtn').hidden = false;
    });
    window.addEventListener('scroll', function () {
      document.querySelector('.topbar').classList.toggle('scrolled', window.scrollY > 4);
    }, { passive: true });
    window.addEventListener('beforeunload', function () { stopRecording(true); });
  }

  function init() {
    applyTheme();
    renderDashboard();
    renderEmergency();
    bindEvents();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* file:// o sin soporte */ });
    }
  }

  init();
})();

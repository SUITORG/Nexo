/* SuitConcentracion · Concentración */
(function () {
  'use strict';

  var DATA = window.CONCENTRACION_DATA;
  if (!DATA) {
    document.body.innerHTML = '<p style="padding:24px;font-family:sans-serif">No se cargó data.js.</p>';
    return;
  }

  var STORAGE_KEY = 'suitConcentracion.v1';
  var audio = new window.ConcentracionAudio();
  var state = loadState();
  var selection = state.selection;
  var session = { active: false, running: false, paused: false, phases: [], cycles: 0, cycle: 0, phase: 0, remaining: 0, elapsed: 0, total: 0, interval: null, preset: null, protocol: null };
  var testOn = false;

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function yesterdayStr() { var d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function defaultState() {
    return {
      sessions: 0, minutes: 0, streak: { count: 0, lastDate: null },
      settings: { theme: 'dark', binaural: 35, cue: 60, noise: 15, cueOn: true },
      selection: { goal: 'focus', protocol: 'box', level: 'beginner', audio: 'focus14' },
      custom: { inhale: 4, hold1: 4, exhale: 4, hold2: 4, cycles: 4 }
    };
  }
  function loadState() {
    var base = defaultState();
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return base;
      if (typeof raw.sessions === 'number') base.sessions = raw.sessions;
      if (typeof raw.minutes === 'number') base.minutes = raw.minutes;
      if (raw.streak && typeof raw.streak === 'object') base.streak = raw.streak;
      if (raw.settings && typeof raw.settings === 'object') base.settings = Object.assign(base.settings, raw.settings);
      if (raw.selection && typeof raw.selection === 'object') base.selection = Object.assign(base.selection, raw.selection);
      if (raw.custom && typeof raw.custom === 'object') base.custom = Object.assign(base.custom, raw.custom);
    } catch (e) {}
    return base;
  }
  function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }
  function findGoal(id) { return DATA.goals.filter(function (g) { return g.id === id; })[0] || DATA.goals[0]; }
  function findProtocol(id) { return DATA.protocols.filter(function (p) { return p.id === id; })[0] || DATA.protocols[0]; }
  function findLevel(id) { return id === 'intermediate' || id === 'advanced' ? id : 'beginner'; }
  function findAudio(id) { return DATA.audioPresets.filter(function (a) { return a.id === id; })[0] || DATA.audioPresets[0]; }
  function audioForGoal(goalId) { return DATA.audioPresets.filter(function (a) { return a.goal === goalId; }); }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }

  function showToast(message) {
    var el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(showToast._t); showToast._t = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  // ---------- Goal / protocol UI ----------
  function applyGoalTheme() {
    var goal = findGoal(selection.goal);
    document.documentElement.style.setProperty('--goal', goal.color);
    document.documentElement.style.setProperty('--goal-2', goal.color);
    document.documentElement.style.setProperty('--goal-soft', goal.color + '24');
    $('goalImage').src = goal.image;
    $('goalImage').alt = 'Imagen del objetivo ' + goal.name;
    $('goalName').textContent = goal.name;
    $('goalDesc').textContent = goal.desc;
  }
  function renderGoalCards() {
    var wrap = $('goalCards');
    var html = '';
    DATA.goals.forEach(function (g) {
      html += '<button type="button" class="goal-card' + (g.id === selection.goal ? ' active' : '') + '" data-goal="' + g.id + '" aria-label="Objetivo ' + esc(g.name) + '">' +
        '<img src="' + esc(g.image) + '" alt=""><span>' + esc(g.name) + '</span></button>';
    });
    wrap.innerHTML = html;
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-goal]'), function (b) {
      b.addEventListener('click', function () { selectGoal(b.getAttribute('data-goal')); });
    });
  }
  function renderProtocolSelect() {
    var sel = $('protocolSelect');
    sel.innerHTML = DATA.protocols.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
    sel.value = selection.protocol;
  }
  function renderLevelSelect() {
    var sel = $('levelSelect');
    sel.innerHTML = '<option value="beginner">Principiante</option><option value="intermediate">Intermedio</option><option value="advanced">Avanzado</option>';
    sel.value = selection.level;
    sel.disabled = !!findProtocol(selection.protocol).custom;
  }
  function renderAudioSelect() {
    var sel = $('audioSelect');
    var presets = audioForGoal(selection.goal);
    if (!presets.length) presets = DATA.audioPresets;
    var current = presets.filter(function (a) { return a.id === selection.audio; })[0];
    if (!current) { selection.audio = presets[0].id; current = presets[0]; }
    sel.innerHTML = presets.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('');
    sel.value = selection.audio;
    $('audioPresetName').textContent = current.name;
    updatePlayerInfo();
  }
  function renderCustomPanel() {
    var p = findProtocol(selection.protocol);
    $('customPanel').hidden = !p.custom;
    $('customInhale').value = state.custom.inhale;
    $('customHold1').value = state.custom.hold1;
    $('customExhale').value = state.custom.exhale;
    $('customHold2').value = state.custom.hold2;
    $('customCycles').value = state.custom.cycles;
  }
  function updatePlayerInfo() {
    var p = findProtocol(selection.protocol);
    var a = findAudio(selection.audio);
    $('playerCategory').textContent = p.category;
    $('playerProtocol').textContent = p.name;
    $('playerExpert').textContent = p.expert;
    $('playerPurpose').textContent = p.purpose;
    $('audioPresetName').textContent = a.name;
    var warning = $('protocolWarning');
    if (p.warning) { warning.textContent = p.warning; warning.hidden = false; } else { warning.hidden = true; }
    renderLevelSelect();
    renderCustomPanel();
  }
  function renderProtocolGrid() {
    var wrap = $('protocolGrid');
    var html = '';
    DATA.protocols.forEach(function (p) {
      var levels = p.custom ? '<span>Tú eliges</span>' : '<span>Principiante</span><span>Intermedio</span><span>Avanzado</span>';
      html += '<button type="button" class="protocol-card' + (p.id === selection.protocol ? ' active' : '') + '" data-protocol="' + p.id + '">' +
        '<div class="p-top"><h3>' + esc(p.name) + '</h3><span class="p-cat">' + esc(p.category) + '</span></div>' +
        '<span class="p-expert">' + esc(p.expert) + '</span>' +
        '<span class="p-purpose">' + esc(p.purpose) + '</span>' +
        '<span class="p-science">' + esc(p.science) + '</span>' +
        (p.warning ? '<span class="p-warning">⚠ ' + esc(p.warning) + '</span>' : '') +
        '<div class="p-levels">' + levels + '</div></button>';
    });
    wrap.innerHTML = html;
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-protocol]'), function (b) {
      b.addEventListener('click', function () {
        selectProtocol(b.getAttribute('data-protocol'));
        $('playerSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }
  function renderEducation() {
    var wrap = $('educationList');
    wrap.innerHTML = DATA.education.map(function (e) {
      return '<div class="education-item"><h3>' + esc(e.title) + '</h3><p>' + esc(e.text) + '</p></div>';
    }).join('');
  }

  function selectGoal(id) {
    if (session.active) stopSession();
    selection.goal = id;
    var presets = audioForGoal(id);
    selection.audio = presets.length ? presets[0].id : selection.audio;
    state.selection = selection; save();
    applyGoalTheme(); renderGoalCards(); renderAudioSelect(); renderProtocolGrid();
  }
  function selectProtocol(id) {
    if (session.active) stopSession();
    selection.protocol = id;
    state.selection = selection; save();
    updatePlayerInfo(); renderProtocolGrid(); renderLevelSelect();
    if (findProtocol(id).custom) { $('customPanel').hidden = false; }
  }
  function selectLevel(level) {
    if (session.active) stopSession();
    selection.level = findLevel(level);
    state.selection = selection; save();
    updatePlayerInfo();
  }
  function selectAudio(id) {
    selection.audio = id;
    state.selection = selection; save();
    var a = findAudio(id);
    $('audioPresetName').textContent = a.name;
    if (session.active && session.running) audio.start(audioOptions());
    if (testOn) { audio.start(audioOptions()); }
  }
  function audioOptions() {
    var a = findAudio(selection.audio);
    return { base: a.base, beat: a.beat, binaural: state.settings.binaural, cue: state.settings.cue, noise: state.settings.noise };
  }

  // ---------- Session ----------
  function buildSession() {
    var p = findProtocol(selection.protocol);
    var phases = [];
    var cycles = 1;
    if (p.custom) {
      var c = state.custom;
      var inhale = Math.max(1, Number(c.inhale) || 4);
      var hold1 = Math.max(0, Number(c.hold1) || 0);
      var exhale = Math.max(1, Number(c.exhale) || 4);
      var hold2 = Math.max(0, Number(c.hold2) || 0);
      var cyc = Math.max(1, Math.min(20, Number(c.cycles) || 4));
      if (inhale) phases.push({ type: 'inhale', label: 'Inhala', seconds: inhale });
      if (hold1) phases.push({ type: 'hold', label: 'Sostén', seconds: hold1 });
      if (exhale) phases.push({ type: 'exhale', label: 'Exhala', seconds: exhale });
      if (hold2) phases.push({ type: 'hold', label: 'Sostén', seconds: hold2 });
      cycles = cyc;
    } else if (p.id === 'wimhof') {
      var lv = p.levels[selection.level];
      for (var i = 0; i < lv.breaths; i++) {
        phases.push({ type: 'inhale', label: 'Inhala profundo', seconds: 2, scale: 0.9 });
        phases.push({ type: 'exhale', label: 'Exhala', seconds: 2, scale: 0.62 });
      }
      phases.push({ type: 'hold', label: 'Retén', seconds: lv.hold });
      phases.push({ type: 'inhale', label: 'Recupera', seconds: lv.recovery, scale: 1 });
      cycles = lv.rounds;
    } else {
      var level = p.levels[selection.level] || p.levels.beginner;
      phases = level.phases.map(function (x) { return Object.assign({}, x); });
      cycles = level.cycles;
    }
    return { phases: phases, cycles: cycles, protocol: p };
  }
  function startSession() {
    if (session.active) return;
    if (testOn) stopTestAudio();
    var built = buildSession();
    if (!built.phases.length) return;
    session.active = true;
    session.running = true;
    session.paused = false;
    session.phases = built.phases;
    session.cycles = built.cycles;
    session.cycle = 0;
    session.phase = 0;
    session.elapsed = 0;
    session.total = built.cycles * built.phases.reduce(function (s, p) { return s + p.seconds; }, 0);
    session.preset = findAudio(selection.audio);
    session.protocol = built.protocol;
    audio.start(audioOptions());
    $('stopBtn').hidden = false;
    $('startBtn').textContent = 'Pausar';
    applyPhase(0, true);
    session.interval = setInterval(tick, 100);
    $('playerSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function applyPhase(index, initial) {
    var ph = session.phases[index];
    if (!ph) return;
    session.remaining = ph.seconds;
    session.phase = index;
    $('phaseLabel').textContent = ph.label;
    $('phaseCountdown').textContent = Math.ceil(session.remaining);
    $('cycleLabel').textContent = 'Ciclo ' + (session.cycle + 1) + '/' + session.cycles;
    var orb = $('breathOrb');
    var isBreath = ph.type === 'inhale' || ph.type === 'exhale';
    var scale = ph.scale || (ph.type === 'inhale' ? 1 : 0.62);
    if (isBreath) {
      var dur = Math.max(0.1, ph.seconds);
      orb.style.transitionDuration = dur + 's';
      orb.style.transform = 'scale(' + scale + ')';
    } else {
      orb.style.transitionDuration = '0s';
    }
    if (!initial && state.settings.cueOn) audio.cue();
    if (initial && state.settings.cueOn) audio.cue();
  }
  function tick() {
    if (!session.running || session.paused) return;
    session.remaining -= 0.1;
    session.elapsed += 0.1;
    $('phaseCountdown').textContent = Math.max(0, Math.ceil(session.remaining));
    $('sessionProgress').style.width = Math.min(100, (session.elapsed / session.total) * 100) + '%';
    $('sessionTimer').textContent = fmtTime(session.elapsed);
    if (session.remaining <= 0) advancePhase();
  }
  function advancePhase() {
    var next = session.phase + 1;
    if (next >= session.phases.length) {
      session.cycle++;
      if (session.cycle >= session.cycles) { finishSession(); return; }
      applyPhase(0, false);
      return;
    }
    applyPhase(next, false);
  }
  function finishSession() {
    clearInterval(session.interval); session.interval = null;
    session.running = false; session.paused = false; session.active = false;
    audio.stop();
    state.sessions++; state.minutes += Math.max(1, Math.round(session.total / 60));
    var today = todayStr();
    if (state.streak.lastDate !== today) {
      if (state.streak.lastDate === yesterdayStr()) state.streak.count = (state.streak.count || 0) + 1;
      else state.streak.count = 1;
      state.streak.lastDate = today;
    }
    save(); updateStats();
    $('phaseLabel').textContent = 'Sesión completada';
    $('phaseCountdown').textContent = '✓';
    $('phaseCountdown').style.color = 'var(--green)';
    $('startBtn').textContent = 'Iniciar sesión';
    $('stopBtn').hidden = true;
    $('breathOrb').style.transitionDuration = '1.2s';
    $('breathOrb').style.transform = 'scale(.68)';
    showToast('Sesión completada. Buen trabajo.');
  }
  function pauseSession() {
    if (!session.active || session.paused) return;
    session.paused = true; session.running = false;
    clearInterval(session.interval); session.interval = null;
    audio.stop();
    $('startBtn').textContent = 'Continuar';
    $('phaseLabel').textContent = 'En pausa';
  }
  function resumeSession() {
    if (!session.active || !session.paused) return;
    session.paused = false; session.running = true;
    audio.start(audioOptions());
    $('startBtn').textContent = 'Pausar';
    applyPhase(session.phase, true);
    session.interval = setInterval(tick, 100);
  }
  function toggleSession() {
    if (!session.active) startSession();
    else if (session.paused) resumeSession();
    else pauseSession();
  }
  function stopSession() {
    clearInterval(session.interval); session.interval = null;
    session.active = false; session.running = false; session.paused = false;
    audio.stop();
    $('phaseLabel').textContent = 'Listo para empezar';
    $('phaseCountdown').textContent = '—';
    $('phaseCountdown').style.color = '';
    $('cycleLabel').textContent = 'Ciclo 0/0';
    $('sessionTimer').textContent = '00:00';
    $('sessionProgress').style.width = '0%';
    $('startBtn').textContent = 'Iniciar sesión';
    $('stopBtn').hidden = true;
    $('breathOrb').style.transitionDuration = '0.6s';
    $('breathOrb').style.transform = 'scale(.62)';
  }
  function updateStats() {
    $('topStreak').textContent = state.streak.count || 0;
    $('topStreak2').textContent = state.streak.count || 0;
    $('statSessions').textContent = state.sessions || 0;
    $('statMinutes').textContent = state.minutes || 0;
  }

  // ---------- Audio controls / settings ----------
  function syncAudioControls() {
    $('binauralRange').value = state.settings.binaural;
    $('cueRange').value = state.settings.cue;
    $('noiseRange').value = state.settings.noise;
    $('binauralVal').textContent = state.settings.binaural;
    $('cueVal').textContent = state.settings.cue;
    $('noiseVal').textContent = state.settings.noise;
    $('cueToggle').checked = !!state.settings.cueOn;
  }
  function stopTestAudio() {
    testOn = false;
    audio.stop();
    $('testAudioBtn').textContent = 'Probar audio';
  }
  function toggleTestAudio() {
    if (testOn) { stopTestAudio(); return; }
    if (session.active) { showToast('Detén la sesión para probar el audio.'); return; }
    var ok = audio.start(audioOptions());
    if (!ok) { showToast('Este navegador no soporta audio Web Audio.'); return; }
    testOn = true;
    $('testAudioBtn').textContent = 'Detener prueba';
  }
  function applyTheme() {
    var theme = state.settings.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    Array.prototype.forEach.call($('themeToggle').querySelectorAll('[data-theme]'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-theme') === theme);
    });
  }
  function resetProgress() {
    state = defaultState();
    selection = state.selection;
    save(); applyTheme(); syncAudioControls(); updateStats(); renderGoalCards(); renderProtocolSelect(); renderLevelSelect(); renderAudioSelect(); renderProtocolGrid();
    $('resetConfirm').hidden = true; showToast('Progreso borrado');
  }

  // ---------- Init ----------
  function goBackToHub(e) {
    if (e) e.preventDefault();
    if (history.length > 1 && document.referrer) { history.back(); return; }
    window.location.href = '../SuitEntretenimiento/index.html';
  }

  function bindEvents() {
    $('goalCards').addEventListener('click', function () {});
    $('backHubBtn').addEventListener('click', goBackToHub);
    $('protocolSelect').addEventListener('change', function () { selectProtocol($('protocolSelect').value); });
    $('levelSelect').addEventListener('change', function () { selectLevel($('levelSelect').value); });
    $('audioSelect').addEventListener('change', function () { selectAudio($('audioSelect').value); });
    $('startBtn').addEventListener('click', toggleSession);
    $('stopBtn').addEventListener('click', stopSession);
    $('heroStartBtn').addEventListener('click', function () { if (session.active) { $('playerSection').scrollIntoView({ behavior: 'smooth' }); return; } startSession(); });
    $('setupStartBtn').addEventListener('click', function () { if (session.active) { $('playerSection').scrollIntoView({ behavior: 'smooth' }); return; } startSession(); });
    ['customInhale', 'customHold1', 'customExhale', 'customHold2', 'customCycles'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        state.custom.inhale = Math.max(1, Number($('customInhale').value) || 4);
        state.custom.hold1 = Math.max(0, Number($('customHold1').value) || 0);
        state.custom.exhale = Math.max(1, Number($('customExhale').value) || 4);
        state.custom.hold2 = Math.max(0, Number($('customHold2').value) || 0);
        state.custom.cycles = Math.max(1, Math.min(20, Number($('customCycles').value) || 4));
        save();
        if (session.active) stopSession();
      });
    });
    $('binauralRange').addEventListener('input', function () {
      state.settings.binaural = Number(this.value); $('binauralVal').textContent = this.value; audio.setBinauralVolume(this.value); save();
    });
    $('cueRange').addEventListener('input', function () {
      state.settings.cue = Number(this.value); $('cueVal').textContent = this.value; audio.setCueVolume(this.value); save();
    });
    $('noiseRange').addEventListener('input', function () {
      state.settings.noise = Number(this.value); $('noiseVal').textContent = this.value; audio.setNoiseVolume(this.value); save();
    });
    $('cueToggle').addEventListener('change', function () { state.settings.cueOn = this.checked; save(); });
    $('testAudioBtn').addEventListener('click', toggleTestAudio);
    $('expertBtn').addEventListener('click', function () { $('expertModal').hidden = false; });
    $('closeExpert').addEventListener('click', function () { $('expertModal').hidden = true; });
    $('expertModal').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
    $('settingsBtn').addEventListener('click', function () { $('settingsModal').hidden = false; });
    $('closeSettings').addEventListener('click', function () { $('settingsModal').hidden = true; });
    $('settingsModal').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
    $('themeToggle').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-theme]') : null;
      if (!b) return;
      state.settings.theme = b.getAttribute('data-theme'); save(); applyTheme();
    });
    $('resetBtn').addEventListener('click', function () { $('resetConfirm').hidden = false; });
    $('resetNo').addEventListener('click', function () { $('resetConfirm').hidden = true; });
    $('resetYes').addEventListener('click', resetProgress);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { $('expertModal').hidden = true; $('settingsModal').hidden = true; }
    });
    window.addEventListener('beforeunload', function () { clearInterval(session.interval); });
  }

  function init() {
    applyTheme();
    applyGoalTheme();
    renderGoalCards();
    renderProtocolSelect();
    renderLevelSelect();
    renderAudioSelect();
    renderProtocolGrid();
    renderEducation();
    syncAudioControls();
    updateStats();
    bindEvents();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  init();
})();

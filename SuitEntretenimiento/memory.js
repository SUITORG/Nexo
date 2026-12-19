'use strict';

(function () {
  var DATA_URL = 'data/english-memory.json';
  var STORAGE_KEY = 'suitEnglishMemory.v1';
  var SESSION_SIZE = 8;
  var NEW_LIMIT = 2;
  var INTERVALS = [0, 1, 3, 7, 14, 30];
  var TYPE_ORDER = ['en2es', 'es2en', 'gap'];

  var state = {
    deck: [],
    progress: {},
    session: null,
    lastWrong: [],
    loadError: false
  };

  var el = {};

  function $(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function dayKey(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addDays(base, days) {
    var d = new Date(base + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return dayKey(d);
  }

  function shuffle(items) {
    var copy = (items || []).slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy;
  }

  function loadProgress() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress)); } catch (e) {}
  }

  function progressFor(id) { return state.progress[id] || null; }

  function isDue(card) {
    var p = progressFor(card.id);
    return !!(p && p.seen && p.due && p.due <= dayKey());
  }

  function isNew(card) {
    var p = progressFor(card.id);
    return !p || !p.seen;
  }

  function sortByReview(a, b) {
    var pa = progressFor(a.id) || {};
    var pb = progressFor(b.id) || {};
    return String(pa.due || '').localeCompare(String(pb.due || '')) || (pa.box || 0) - (pb.box || 0);
  }

  function pickSession() {
    var due = [];
    var fresh = [];
    var seen = [];
    state.deck.forEach(function (card) {
      if (isDue(card)) due.push(card);
      else if (isNew(card)) fresh.push(card);
      else seen.push(card);
    });
    due.sort(sortByReview);
    seen.sort(sortByReview);

    var picks = due.slice(0, SESSION_SIZE - NEW_LIMIT).concat(fresh.slice(0, NEW_LIMIT));
    if (!picks.length) picks = fresh.slice(0, SESSION_SIZE);
    var pool = due.slice(SESSION_SIZE - NEW_LIMIT)
      .concat(fresh.slice(NEW_LIMIT))
      .concat(seen);

    pool.forEach(function (card) {
      if (picks.length < SESSION_SIZE && !picks.some(function (x) { return x.id === card.id; })) picks.push(card);
    });

    return shuffle(picks).slice(0, SESSION_SIZE);
  }

  function distinctOptions(card, field) {
    var used = {};
    used[String(card[field])] = true;
    var sameLevel = [];
    var otherLevel = [];
    state.deck.forEach(function (item) {
      if (item.id === card.id) return;
      var value = String(item[field]);
      if (used[value]) return;
      used[value] = true;
      if (item.level === card.level) sameLevel.push(value);
      else otherLevel.push(value);
    });
    return shuffle(sameLevel).concat(shuffle(otherLevel));
  }

  function buildQuestion(card, index) {
    var type = TYPE_ORDER[index % TYPE_ORDER.length];
    if (type === 'gap' && !card.gap) type = 'en2es';
    var field = type === 'en2es' ? 'es' : 'en';
    var answer = type === 'en2es' ? card.es : card.en;
    var options = [answer].concat(distinctOptions(card, field).slice(0, 3));
    options = shuffle(options);

    var label = type === 'en2es'
      ? '¿Qué significa en español?'
      : (type === 'es2en' ? '¿Cuál es la palabra en inglés?' : 'Completa la frase');

    return {
      card: card,
      type: type,
      label: label,
      prompt: type === 'gap' ? card.gap : (type === 'en2es' ? card.en : card.es),
      options: options,
      correct: options.indexOf(answer)
    };
  }

  function startSession(cards, retry) {
    if (!cards || !cards.length) return;
    if (!retry) state.lastWrong = [];
    state.session = {
      questions: cards.map(function (card, index) { return buildQuestion(card, index); }),
      index: 0,
      answers: [],
      retry: !!retry,
      answered: false
    };
    renderSession();
  }

  function markOptions(correctIndex, chosenIndex) {
    Array.prototype.forEach.call(el.options.querySelectorAll('.memory-option'), function (button, index) {
      button.disabled = true;
      if (index === correctIndex) button.classList.add('correct');
      if (index === chosenIndex && chosenIndex !== correctIndex) button.classList.add('wrong');
    });
  }

  function answer(chosenIndex) {
    if (!state.session || state.session.answered) return;
    state.session.answered = true;
    var question = state.session.questions[state.session.index];
    var correct = chosenIndex === question.correct;
    updateProgress(question.card, correct);
    state.session.answers.push({ card: question.card, correct: correct, question: question });
    markOptions(question.correct, chosenIndex);

    el.feedback.hidden = false;
    el.feedback.className = 'memory-feedback ' + (correct ? 'ok' : 'bad');
    var title = correct ? '✓ Correcto' : '✕ Casi';
    var answerText = correct
      ? '<span class="memory-answer-line">' + esc(question.card.en) + ' · ' + esc(question.card.es) + '</span>'
      : '<span class="memory-answer-line">Correcto: <b>' + esc(question.card.en) + ' · ' + esc(question.card.es) + '</b></span>';
    var hint = question.card.hint ? '<span class="memory-hint">Pista: ' + esc(question.card.hint) + '</span>' : '';
    el.feedback.innerHTML = '<b>' + title + '</b>' + answerText + '<span class="memory-example">' + esc(question.card.example) + '</span>' + hint;
    el.next.hidden = false;
    el.next.textContent = state.session.index + 1 < state.session.questions.length ? 'Siguiente' : 'Ver resultado';
    el.next.focus();
  }

  function updateProgress(card, correct) {
    var today = dayKey();
    var p = progressFor(card.id) || { box: 0, seen: false, correct: 0, wrong: 0 };
    p.seen = true;
    p.last = today;
    if (correct) {
      p.box = Math.min((p.box || 0) + 1, 5);
      p.correct = (p.correct || 0) + 1;
      p.due = addDays(today, INTERVALS[p.box]);
    } else {
      p.box = 0;
      p.wrong = (p.wrong || 0) + 1;
      p.due = today;
    }
    state.progress[card.id] = p;
    saveProgress();
  }

  function next() {
    if (!state.session) return;
    if (state.session.index + 1 < state.session.questions.length) {
      state.session.index += 1;
      state.session.answered = false;
      renderSession();
    } else {
      finishSession();
    }
  }

  function finishSession() {
    var answers = state.session.answers || [];
    var correct = answers.filter(function (item) { return item.correct; }).length;
    var wrongCards = [];
    answers.forEach(function (item) {
      if (!item.correct && !wrongCards.some(function (c) { return c.id === item.card.id; })) wrongCards.push(item.card);
    });
    state.lastWrong = wrongCards;
    el.session.hidden = true;
    el.summary.hidden = false;
    el.badge.textContent = 'Sesión terminada';
    el.score.textContent = correct + '/' + answers.length;
    el.summaryText.textContent = correct === answers.length
      ? 'Sesión completa. Ya puedes descansar.'
      : 'Las falladas vuelven a tu repaso. No pasa nada: así se aprende.';
    el.wrong.innerHTML = wrongCards.length
      ? '<div class="memory-wrong-title">Para repasar</div>' + wrongCards.map(function (card) {
          return '<div class="memory-wrong-item"><b>' + esc(card.en) + '</b><span>' + esc(card.es) + '</span></div>';
        }).join('')
      : '';
    el.retry.hidden = wrongCards.length === 0;
    el.retry.textContent = 'Repetir ' + wrongCards.length + (wrongCards.length === 1 ? ' fallada' : ' falladas');
    el.summary.focus();
  }

  function renderHome() {
    var due = state.deck.filter(isDue).length;
    var fresh = state.deck.filter(isNew).length;
    el.home.hidden = false;
    el.session.hidden = true;
    el.summary.hidden = true;
    el.due.textContent = due;
    el.fresh.textContent = fresh;
    el.total.textContent = state.deck.length;
    el.badge.textContent = due ? due + ' para hoy' : (fresh ? fresh + ' nuevas' : 'Al día');
    el.start.disabled = !state.deck.length;
    el.start.textContent = due ? 'Repasar tarjetas' : 'Empezar 8 tarjetas';
    el.homeNote.textContent = state.deck.length
      ? 'Primero intenta recordar. La respuesta aparece después.'
      : 'No hay tarjetas disponibles.';
  }

  function renderSession() {
    var session = state.session;
    if (!session) return;
    var question = session.questions[session.index];
    el.home.hidden = true;
    el.summary.hidden = true;
    el.session.hidden = false;
    el.badge.textContent = 'En sesión';
    el.feedback.hidden = true;
    el.feedback.className = 'memory-feedback';
    el.next.hidden = true;
    el.step.textContent = 'Tarjeta ' + (session.index + 1) + ' de ' + session.questions.length;
    el.bar.style.width = Math.round((session.index / session.questions.length) * 100) + '%';
    el.label.textContent = question.label;
    el.prompt.textContent = question.prompt;
    el.options.innerHTML = '';

    question.options.forEach(function (value, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'memory-option';
      button.textContent = value;
      button.addEventListener('click', function () { answer(index); });
      el.options.appendChild(button);
    });

    el.prompt.focus({ preventScroll: true });
  }

  function bind() {
    el.home = $('memoryHome');
    el.session = $('memorySession');
    el.summary = $('memorySummary');
    el.due = $('memoryDue');
    el.fresh = $('memoryNew');
    el.total = $('memoryTotal');
    el.badge = $('memoryDueBadge');
    el.start = $('memoryStart');
    el.homeNote = $('memoryHomeNote');
    el.step = $('memoryStep');
    el.bar = $('memoryBar');
    el.label = $('memoryQuestionLabel');
    el.prompt = $('memoryPrompt');
    el.options = $('memoryOptions');
    el.feedback = $('memoryFeedback');
    el.next = $('memoryNext');
    el.quit = $('memoryQuit');
    el.score = $('memoryScore');
    el.summaryText = $('memorySummaryText');
    el.wrong = $('memoryWrong');
    el.retry = $('memoryRetry');
    el.again = $('memoryAgain');
    el.done = $('memoryDone');
    el.error = $('memoryError');

    if (!el.home) return;

    el.start.addEventListener('click', function () { startSession(pickSession(), false); });
    el.next.addEventListener('click', next);
    el.quit.addEventListener('click', renderHome);
    el.retry.addEventListener('click', function () { startSession(state.lastWrong, true); });
    el.again.addEventListener('click', function () { startSession(pickSession(), false); });
    el.done.addEventListener('click', renderHome);
  }

  function init() {
    bind();
    if (!el.home) return;
    state.progress = loadProgress();
    fetch(DATA_URL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('No se pudo cargar la memoria');
        return res.json();
      })
      .then(function (payload) {
        state.deck = Array.isArray(payload.cards) ? payload.cards : [];
        state.loadError = false;
        renderHome();
      })
      .catch(function () {
        state.loadError = true;
        state.deck = [];
        renderHome();
        el.error.hidden = false;
        el.start.disabled = true;
        el.homeNote.textContent = 'No se pudo cargar el archivo de tarjetas.';
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

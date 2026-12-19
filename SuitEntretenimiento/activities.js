'use strict';

(function () {
  var ACTIVITIES = [
  {
    "id": "sleep",
    "icon": "🌙",
    "name": "Dormir"
  },
  {
    "id": "nap",
    "icon": "😴",
    "name": "Siesta"
  },
  {
    "id": "meditation",
    "icon": "🙏",
    "name": "Meditación / Oración"
  },
  {
    "id": "english",
    "icon": "🗣️",
    "name": "Inglés"
  },
  {
    "id": "breakfast",
    "icon": "🍳",
    "name": "Desayuno"
  },
  {
    "id": "work",
    "icon": "💼",
    "name": "Trabajo"
  },
  {
    "id": "news",
    "icon": "📰",
    "name": "Leer noticias"
  },
  {
    "id": "gym",
    "icon": "🏋️",
    "name": "Gimnasio / Stretch"
  },
  {
    "id": "dog",
    "icon": "🐕",
    "name": "Paseo del perro"
  },
  {
    "id": "car",
    "icon": "🚗",
    "name": "Salida en carro"
  },
  {
    "id": "podcast",
    "icon": "🎧",
    "name": "Podcasts"
  },
  {
    "id": "code",
    "icon": "💻",
    "name": "Código"
  },
  {
    "id": "accounts",
    "icon": "🧾",
    "name": "Cuentas"
  },
  {
    "id": "errands",
    "icon": "🛒",
    "name": "Mandados / Diligencias"
  },
  {
    "id": "lunch",
    "icon": "🍽️",
    "name": "Comida"
  },
  {
    "id": "goals",
    "icon": "🎯",
    "name": "Objetivos"
  },
  {
    "id": "fun",
    "icon": "🎮",
    "name": "Diversión / Relax"
  },
  {
    "id": "socialmedia",
    "icon": "📱",
    "name": "Redes sociales"
  },
  {
    "id": "social",
    "icon": "🤝",
    "name": "Socializar"
  },
  {
    "id": "tv",
    "icon": "📺",
    "name": "TV"
  },
  {
    "id": "dinner",
    "icon": "🍲",
    "name": "Cena"
  },
  {
    "id": "personal",
    "icon": "🪥",
    "name": "Cosas personales"
  }
];
  var HIDDEN_IDS = new Set(['sleep']);
  var VISIBLE_ACTIVITIES = ACTIVITIES.filter(function (a) { return !HIDDEN_IDS.has(a.id); });
  var PRODUCTIVE_HOURS = 16;
  var DURATIONS = [
    { value: 0.25, label: '¼ h', short: '¼h' },
    { value: 0.5, label: '½ h', short: '½h' },
    { value: 0.6667, label: '⅔ h', short: '⅔h' },
    { value: 1, label: '1 h', short: '1h' },
    { value: 2, label: '2 h', short: '2h' },
    { value: 4, label: '4 h', short: '4h' },
    { value: 7, label: '6–8 h', short: '6–8h' }
  ];
  var ACT_IDS = new Set(ACTIVITIES.map(function (a) { return a.id; }));
  var KEY = 'suitEn…s:v1';
  var root = document.getElementById('actGrid');
  var pctEl = document.getElementById('actPct');
  var countEl = document.getElementById('actCount');
  var hoursEl = document.getElementById('actHours');
  var barEl = document.getElementById('actBar');
  var pop = document.getElementById('actPop');
  var popTitle = document.getElementById('actPopTitle');
  var popOpts = document.getElementById('actPopOpts');
  var popClear = document.getElementById('actPopClear');
  var popClose = document.getElementById('actPopClose');
  if (!root) return;
  var statsToggle = document.getElementById('actStatsToggle');
  var statsPanel = document.getElementById('actStats');
  var statsRange = document.getElementById('actStatsRange');
  var actStatsTotal = document.getElementById('actStatsTotal');
  var actStatsAvg = document.getElementById('actStatsAvg');
  var actStatsPct = document.getElementById('actStatsPct');
  var actStatsCells = document.getElementById('actStatsCells');
  var actStatsActivities = document.getElementById('actStatsActivities');
  var actStatsDays = document.getElementById('actStatsDays');
  var actStatsHistory = document.getElementById('actStatsHistory');


  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function weekStart(date) {
    var d = new Date(date);
    d.setHours(12, 0, 0, 0);
    var offset = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - offset);
    return d;
  }
  function daysOfWeek(start) {
    var out = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(start);
      d.setDate(start.getDate() + i);
      out.push(d);
    }
    return out;
  }
  function sanitizeEntries(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (key) {
      var parts = String(key).split('|');
      if (parts.length !== 2 || !ACT_IDS.has(parts[1])) return;
      var value = Number(raw[key]);
      if (!isFinite(value) || value <= 0) return;
      out[key] = value;
    });
    return out;
  }

  function normalizeHistory(saved) {
    var weeks = {};
    if (saved && saved.weeks && typeof saved.weeks === 'object') {
      Object.keys(saved.weeks).forEach(function (weekKey) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(weekKey)) return;
        weeks[weekKey] = sanitizeEntries(saved.weeks[weekKey]);
      });
    }
    if (saved && saved.weekStart && saved.entries && typeof saved.entries === 'object') {
      var legacy = sanitizeEntries(saved.entries);
      if (saved.done) {
        Object.keys(saved.done).forEach(function (key) {
          if (saved.done[key] && legacy[key] == null) legacy[key] = 1;
        });
      }
      weeks[saved.weekStart] = Object.assign({}, weeks[saved.weekStart] || {}, legacy);
    }
    return weeks;
  }

  function load() {
    var current = iso(weekStart(new Date()));
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      var weeks = normalizeHistory(saved);
      if (!weeks[current]) weeks[current] = {};
      return { weekStart: current, entries: weeks[current], weeks: weeks };
    } catch (e) {}
    return { weekStart: current, entries: {}, weeks: {} };
  }

  function save(state) {
    try {
      if (!state.weeks) state.weeks = {};
      state.weeks[state.weekStart] = state.entries || {};
      localStorage.setItem(KEY, JSON.stringify({
        version: 2,
        weekStart: state.weekStart,
        entries: state.entries || {},
        weeks: state.weeks
      }));
    } catch (e) {}
  }

  function duration(value) {
    return DURATIONS.find(function (d) { return Math.abs(d.value - Number(value)) < 0.001; }) || null;
  }
  function formatDayTotal(hours) {
    var totalMinutes = Math.round(Number(hours || 0) * 60);
    if (totalMinutes <= 0) return '0h';
    var h = Math.floor(totalMinutes / 60);
    var m = totalMinutes % 60;
    if (!m) return h + 'h';
    if (!h) return m + 'm';
    return h + 'h ' + m + 'm';
  }
  function formatTotal(hours) {
    var totalMinutes = Math.round(Number(hours || 0) * 60);
    var d = Math.floor(totalMinutes / 1440);
    var h = Math.floor((totalMinutes % 1440) / 60);
    var m = totalMinutes % 60;
    return pad(d) + ':' + pad(h) + ':' + pad(m);
  }

  function dayHours(dayIso) {
    var sum = 0;
    Object.keys(state.entries).forEach(function (k) {
      var parts = String(k).split('|');
      if (parts[0] !== dayIso) return;
      if (!ACT_IDS.has(parts[1]) || HIDDEN_IDS.has(parts[1])) return;
      sum += Number(state.entries[k]) || 0;
    });
    return sum;
  }

  var state = load();
  var days = daysOfWeek(weekStart(new Date()));
  var today = iso(new Date());
  var dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  var popKey = null;
  var popActivity = null;
  var popDay = null;

  var head = '<div class="act-row act-head"><span class="act-label act-label-h" title="Horas totales por d\u00eda">h</span>' +
    days.map(function (d, i) {
      return '<span class="act-day' + (iso(d) === today ? ' today' : '') + '"><b>' + dayNames[i] + '</b><small>' + d.getDate() + '</small><em class="act-day-total" data-daytotal="' + iso(d) + '">0h</em></span>';
    }).join('') + '</div>';

  function cellHtml(activity, day) {
    var key = iso(day) + '|' + activity.id;
    var value = state.entries[key];
    var d = value ? duration(value) : null;
    var label = d ? d.short : '';
    return '<button type="button" class="act-cell' + (value ? ' done' : '') + (iso(day) === today ? ' today' : '') + '" data-key="' + key + '" data-act="' + activity.id + '" data-day="' + iso(day) + '" aria-label="' + activity.name + ' · ' + iso(day) + (d ? ' · ' + d.label : '') + '" aria-pressed="' + (value ? 'true' : 'false') + '"><span class="act-time">' + label + '</span><span class="act-check">✓</span></button>';
  }

  function renderGrid() {
    var body = VISIBLE_ACTIVITIES.map(function (a) {
      return '<div class="act-row"><span class="act-label" title="' + a.name + '" aria-label="' + a.name + '">' + a.icon + '</span>' +
        days.map(function (d) { return cellHtml(a, d); }).join('') + '</div>';
    }).join('');
    root.innerHTML = head + body;
  }

  function update() {
    var total = VISIBLE_ACTIVITIES.length * 7;
    var completed = 0;
    var hours = 0;
    Object.keys(state.entries).forEach(function (k) {
      var id = String(k).split('|').pop();
      if (!ACT_IDS.has(id) || HIDDEN_IDS.has(id)) return;
      var v = Number(state.entries[k]) || 0;
      if (v > 0) { completed++; hours += v; }
    });
    var pct = Math.round((completed / total) * 100);
    if (pctEl) pctEl.textContent = pct + '%';
    if (countEl) countEl.textContent = completed + '/' + total;
    days.forEach(function (d) {
      var el = root.querySelector('[data-daytotal="' + iso(d) + '"]');
      if (!el) return;
      var dayTotal = dayHours(iso(d));
      el.textContent = formatDayTotal(dayTotal);
      el.classList.toggle('over', dayTotal > PRODUCTIVE_HOURS);
    });
    if (barEl) barEl.style.width = pct + '%';
    if (statsPanel && !statsPanel.hidden) renderActStats();
  }

  function escStats(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function weekdayIndex(dateIso) {
    var d = new Date(dateIso + 'T12:00:00');
    if (isNaN(d.getTime())) return -1;
    return (d.getDay() + 6) % 7;
  }

  function weekLabel(weekKey) {
    var start = new Date(weekKey + 'T12:00:00');
    var end = new Date(start);
    end.setDate(start.getDate() + 6);
    var fmt = function (d) { return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }); };
    return fmt(start) + ' – ' + fmt(end);
  }

  function summarizeWeek(weekKey) {
    var entries = state.weeks[weekKey] || {};
    var total = 0;
    var completed = 0;
    var byActivity = {};
    var byWeekday = [0, 0, 0, 0, 0, 0, 0];
    Object.keys(entries).forEach(function (key) {
      var parts = String(key).split('|');
      var id = parts[1];
      var value = Number(entries[key]);
      if (!ACT_IDS.has(id) || HIDDEN_IDS.has(id) || !isFinite(value) || value <= 0) return;
      total += value;
      completed += 1;
      byActivity[id] = (byActivity[id] || 0) + value;
      var day = weekdayIndex(parts[0]);
      if (day >= 0) byWeekday[day] += value;
    });
    return {
      weekStart: weekKey,
      total: total,
      completed: completed,
      pct: Math.round((completed / (VISIBLE_ACTIVITIES.length * 7)) * 100),
      byActivity: byActivity,
      byWeekday: byWeekday
    };
  }

  function renderActStats() {
    if (!statsPanel || statsPanel.hidden || !statsRange) return;
    var allWeeks = Object.keys(state.weeks || {}).filter(function (key) {
      return /^\d{4}-\d{2}-\d{2}$/.test(key);
    }).sort().reverse();
    if (allWeeks.indexOf(state.weekStart) < 0) allWeeks.unshift(state.weekStart);
    var range = statsRange.value || '4';
    var count = range === 'all' ? allWeeks.length : Math.max(1, parseInt(range, 10) || 4);
    var selected = allWeeks.slice(0, count);
    var summaries = selected.map(summarizeWeek);
    var denomWeeks = Math.max(1, summaries.length);
    var total = summaries.reduce(function (sum, item) { return sum + item.total; }, 0);
    var completed = summaries.reduce(function (sum, item) { return sum + item.completed; }, 0);
    var pct = Math.round((completed / (denomWeeks * VISIBLE_ACTIVITIES.length * 7)) * 100);
    var avg = total / (denomWeeks * 7);

    if (actStatsTotal) actStatsTotal.textContent = formatTotal(total);
    if (actStatsAvg) actStatsAvg.textContent = formatDayTotal(avg);
    if (actStatsPct) actStatsPct.textContent = pct + '%';
    if (actStatsCells) actStatsCells.textContent = completed + '/' + (denomWeeks * VISIBLE_ACTIVITIES.length * 7);

    var byActivity = {};
    var byWeekday = [0, 0, 0, 0, 0, 0, 0];
    summaries.forEach(function (item) {
      Object.keys(item.byActivity).forEach(function (id) {
        byActivity[id] = (byActivity[id] || 0) + item.byActivity[id];
      });
      item.byWeekday.forEach(function (value, index) { byWeekday[index] += value; });
    });

    var activities = VISIBLE_ACTIVITIES.map(function (activity) {
      return { activity: activity, hours: byActivity[activity.id] || 0 };
    }).filter(function (item) { return item.hours > 0; })
      .sort(function (a, b) { return b.hours - a.hours; });
    var maxActivity = activities.length ? activities[0].hours : 0;
    var activityRows = activities.slice(0, 10).map(function (item) {
      var width = maxActivity ? Math.max(4, Math.round((item.hours / maxActivity) * 100)) : 0;
      return '<div class="act-stat-row"><div class="act-stat-label"><span class="act-stat-ico">' + item.activity.icon + '</span>' + escStats(item.activity.name) + '</div><b>' + formatDayTotal(item.hours) + '</b><i><span style="width:' + width + '%"></span></i></div>';
    }).join('');
    if (!activityRows) activityRows = '<div class="act-stat-empty">Sin actividad registrada en este periodo.</div>';
    if (activities.length > 10) activityRows += '<div class="act-stat-more">' + (activities.length - 10) + ' actividades más con registro.</div>';
    if (actStatsActivities) actStatsActivities.innerHTML = activityRows;

    var labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    var maxDay = Math.max.apply(null, byWeekday) || 0;
    if (actStatsDays) {
      actStatsDays.innerHTML = labels.map(function (label, index) {
        var avgDay = byWeekday[index] / denomWeeks;
        var width = maxDay ? Math.max(2, Math.round((avgDay / (maxDay / denomWeeks)) * 100)) : 0;
        return '<div class="act-stat-day"><span>' + label + '</span><b>' + formatDayTotal(avgDay) + '</b><i><span style="width:' + width + '%"></span></i></div>';
      }).join('');
    }

    if (actStatsHistory) {
      actStatsHistory.innerHTML = '<div class="act-stats-table-wrap"><table><thead><tr><th>Semana</th><th class="num-r">Tiempo</th><th class="num-r">Cobertura</th><th>Top actividad</th></tr></thead><tbody>' + summaries.map(function (item) {
        var top = Object.keys(item.byActivity).sort(function (a, b) { return item.byActivity[b] - item.byActivity[a]; })[0];
        var topActivity = ACTIVITIES.find(function (activity) { return activity.id === top; });
        var current = item.weekStart === state.weekStart ? ' <span class="act-stat-current">actual</span>' : '';
        return '<tr><td>' + weekLabel(item.weekStart) + current + '</td><td class="num-r">' + formatTotal(item.total) + '</td><td class="num-r">' + item.pct + '%</td><td>' + (topActivity ? escStats(topActivity.name) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    }
  }

  function setStatsOpen(open) {
    if (!statsPanel || !statsToggle) return;
    statsPanel.hidden = !open;
    statsToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    statsToggle.textContent = open ? 'Ocultar estadísticas' : 'Ver estadísticas';
    if (open) renderActStats();
  }

  function paintCell(key) {
    var btn = root.querySelector('.act-cell[data-key="' + key + '"]');
    if (!btn) return;
    var value = state.entries[key];
    var d = value ? duration(value) : null;
    btn.classList.toggle('done', !!value);
    btn.setAttribute('aria-pressed', value ? 'true' : 'false');
    btn.setAttribute('aria-label', (ACTIVITIES.find(function (a) { return a.id === btn.getAttribute('data-act'); }) || {}).name + ' · ' + btn.getAttribute('data-day') + (d ? ' · ' + d.label : ''));
    var time = btn.querySelector('.act-time');
    if (time) time.textContent = d ? d.short : '';
  }

  function closePop() {
    if (!pop) return;
    pop.hidden = true;
    popKey = null; popActivity = null; popDay = null;
  }

  function openPop(btn) {
    if (!pop) return;
    popKey = btn.getAttribute('data-key');
    popActivity = ACTIVITIES.find(function (a) { return a.id === btn.getAttribute('data-act'); });
    popDay = btn.getAttribute('data-day');
    if (!popActivity) return;
    var date = new Date(popDay + 'T12:00:00');
    popTitle.textContent = popActivity.name + ' · ' + date.toLocaleDateString('es-MX', { weekday: 'short', day: '2-digit', month: 'short' });
    var current = state.entries[popKey];
    var options = popActivity.id === 'nap'
      ? DURATIONS.filter(function (d) { return d.value <= 2; })
      : DURATIONS;
    popOpts.innerHTML = options.map(function (d) {
      return '<button type="button" class="act-opt' + (Math.abs((Number(current) || 0) - d.value) < 0.001 ? ' on' : '') + '" data-hours="' + d.value + '">' + d.label + '</button>';
    }).join('');
    popClear.disabled = !current;
    pop.hidden = false;
    var rect = btn.getBoundingClientRect();
    var width = Math.min(224, window.innerWidth - 16);
    var height = pop.offsetHeight || 190;
    var left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    var top = rect.bottom + 6;
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 6);
    pop.style.width = width + 'px';
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  root.addEventListener('click', function (e) {
    var btn = e.target.closest('.act-cell');
    if (!btn) return;
    e.stopPropagation();
    if (!pop.hidden && popKey === btn.getAttribute('data-key')) { closePop(); return; }
    openPop(btn);
  });

  if (pop) {
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    popOpts.addEventListener('click', function (e) {
      var b = e.target.closest('.act-opt');
      if (!b || !popKey) return;
      state.entries[popKey] = Number(b.getAttribute('data-hours')) || 0;
      save(state);
      paintCell(popKey);
      update();
      closePop();
    });
    popClear.addEventListener('click', function () {
      if (!popKey) return;
      delete state.entries[popKey];
      save(state);
      paintCell(popKey);
      update();
      closePop();
    });
    popClose.addEventListener('click', closePop);
    document.addEventListener('click', function (e) {
      if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.act-cell')) closePop();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !pop.hidden) closePop();
    });
  }

  if (statsToggle) statsToggle.addEventListener('click', function () {
    setStatsOpen(statsPanel.hidden);
  });
  if (statsRange) statsRange.addEventListener('change', renderActStats);

  renderGrid();
  update();
})();

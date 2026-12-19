/* Días en EE.UU. — registro local de entradas y salidas
   Sin servidor: todo se guarda en localStorage de este navegador. */
(function () {
  'use strict';

  var KEY = 'suit_us_days_v1';
  var DAY = 86400000;
  var MAX_YEARS = 40;

  function $(id) { return document.getElementById(id); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function todayUTC() {
    var n = new Date();
    return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function parseISO(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    var parts = value.split('-');
    var y = Number(parts[0]), m = Number(parts[1]), d = Number(parts[2]);
    var t = Date.UTC(y, m - 1, d);
    var check = new Date(t);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
    return t;
  }

  function iso(t) {
    var d = new Date(t);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  function addDays(t, n) { return t + n * DAY; }

  function addYears(t, n) {
    var d = new Date(t);
    return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate());
  }

  function fmtDate(t, short) {
    if (t == null || isNaN(t)) return '—';
    return new Date(t).toLocaleDateString('es-MX', {
      timeZone: 'UTC',
      day: 'numeric',
      month: short ? 'short' : 'long',
      year: 'numeric'
    });
  }

  function fmtNum(n) {
    try { return new Intl.NumberFormat('es-MX').format(n); }
    catch (e) { return String(n); }
  }

  function clampInt(value, min, max) {
    var n = parseInt(value, 10);
    if (!Number.isFinite(n)) n = min;
    return Math.min(max, Math.max(min, n));
  }

  function load() {
    var out = { startDate: '', goalYears: 5, trips: [] };
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); }
    catch (e) { raw = null; }
    if (!raw || typeof raw !== 'object') return out;

    if (parseISO(raw.startDate) != null) out.startDate = raw.startDate;
    out.goalYears = clampInt(raw.goalYears, 1, MAX_YEARS);

    if (Array.isArray(raw.trips)) {
      var seen = Object.create(null);
      raw.trips.forEach(function (trip) {
        if (!trip || typeof trip !== 'object') return;
        var from = parseISO(trip.from);
        if (from == null) return;
        var to = parseISO(trip.to) != null ? trip.to : null;
        if (to != null && parseISO(to) < from) return;
        var id = typeof trip.id === 'string' && trip.id ? trip.id : 't' + Math.random().toString(36).slice(2, 9);
        while (seen[id]) id += 'x';
        seen[id] = true;
        out.trips.push({
          id: id,
          from: trip.from,
          to: to,
          place: String(trip.place == null ? '' : trip.place).slice(0, 40)
        });
      });
    }
    return out;
  }

  var state = load();
  var editingId = null;
  var pendingDelete = null;
  var now = new Date();
  var viewYear = now.getFullYear();
  var viewMonth = now.getMonth();
  var pickYear = now.getFullYear();
  var pickMonth = now.getMonth();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { /* navegador sin almacenamiento: la sesión sigue en memoria */ }
  }

  function newId() {
    return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function sortedTrips() {
    return state.trips.slice().sort(function (a, b) {
      return a.from < b.from ? 1 : (a.from > b.from ? -1 : 0);
    });
  }

  function tripEnd(trip) {
    var to = parseISO(trip.to);
    return to != null ? to : addDays(todayUTC(), 1);
  }

  function tripDays(trip) {
    var from = parseISO(trip.from);
    if (from == null) return 0;
    var end = tripEnd(trip);
    if (end < from) end = from;
    return Math.max(0, Math.round((end - from) / DAY));
  }

  function overlaps(aFrom, aTo, bFrom, bTo) {
    var aEnd = aTo == null ? Infinity : aTo;
    var bEnd = bTo == null ? Infinity : bTo;
    return aFrom < bEnd && bFrom < aEnd;
  }

  function outsideDays(start, end) {
    if (end <= start) return 0;
    var intervals = [];
    state.trips.forEach(function (trip) {
      var from = parseISO(trip.from);
      if (from == null) return;
      var to = tripEnd(trip);
      var a = Math.max(from, start);
      var b = Math.min(to, end);
      if (b > a) intervals.push([a, b]);
    });
    intervals.sort(function (x, y) { return x[0] - y[0]; });
    var total = 0, curStart = null, curEnd = null;
    intervals.forEach(function (pair) {
      if (curStart == null) { curStart = pair[0]; curEnd = pair[1]; return; }
      if (pair[0] <= curEnd) {
        if (pair[1] > curEnd) curEnd = pair[1];
      } else {
        total += curEnd - curStart;
        curStart = pair[0];
        curEnd = pair[1];
      }
    });
    if (curStart != null) total += curEnd - curStart;
    return Math.round(total / DAY);
  }

  function compute() {
    var start = parseISO(state.startDate);
    if (start == null) return { ready: false };

    var today = todayUTC();
    var years = clampInt(state.goalYears, 1, MAX_YEARS);
    var target = addYears(start, years);
    var required = Math.max(1, Math.round((target - start) / DAY));
    var cutoff = Math.min(addDays(today, 1), target);
    var elapsed = Math.max(0, Math.round((cutoff - start) / DAY));
    var outside = outsideDays(start, cutoff);
    var inside = Math.max(0, elapsed - outside);
    var remaining = Math.max(0, required - inside);
    var pct = Math.min(100, (inside / required) * 100);

    return {
      ready: true,
      start: start,
      today: today,
      target: target,
      required: required,
      elapsed: elapsed,
      outside: outside,
      inside: inside,
      remaining: remaining,
      pct: pct,
      eta: remaining > 0 ? addDays(today, remaining) : null
    };
  }

  function showError(message) {
    var box = $('usError');
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
  }

  function hideError() {
    var box = $('usError');
    if (!box) return;
    box.hidden = true;
    box.textContent = '';
  }

  function renderStats() {
    var c = compute();
    var badge = $('usBadge');
    var bar = $('usBar');

    if (!c.ready) {
      badge.textContent = 'Configura';
      $('usInside').textContent = '—';
      $('usOutside').textContent = '—';
      $('usLeft').textContent = '—';
      $('usGoal').textContent = '—';
      $('usEta').textContent = '—';
      $('usPct').textContent = '0%';
      $('usSince').textContent = 'Define tu fecha de inicio para empezar a contar.';
      bar.style.width = '0%';
      $('usConfig').open = true;
      return;
    }

    badge.textContent = Math.round(c.pct) + '%';
    $('usInside').textContent = fmtNum(c.inside);
    $('usOutside').textContent = fmtNum(c.outside);
    $('usLeft').textContent = fmtNum(c.remaining);
    $('usGoal').textContent = fmtDate(c.target, true);
    $('usEta').textContent = c.remaining === 0 ? 'Cumplido' : fmtDate(c.eta, true);
    $('usPct').textContent = c.pct.toFixed(1) + '%';
    $('usSince').textContent = 'Desde ' + fmtDate(c.start, true) + ' · meta ' + clampInt(state.goalYears, 1, MAX_YEARS) + ' años';
    bar.style.width = Math.max(0, Math.min(100, c.pct)) + '%';

    $('usInside').title = fmtNum(c.inside) + ' días dentro desde ' + fmtDate(c.start, true);
    $('usOutside').title = fmtNum(c.outside) + ' días fuera del país';
    $('usLeft').title = fmtNum(c.remaining) + ' días por cubrir';
    $('usGoal').title = 'Meta: ' + fmtNum(c.required) + ' días (' + state.goalYears + ' años)';
    $('usEta').title = c.remaining === 0
      ? 'Meta cubierta'
      : 'Si no agregas más viajes, se cumpliría alrededor de ' + fmtDate(c.eta);
  }

  function renderTrips() {
    var list = $('usList');
    if (!list) return;
    list.textContent = '';
    var trips = sortedTrips();

    if (!trips.length) {
      var empty = document.createElement('div');
      empty.className = 'us-empty';
      empty.textContent = 'Sin viajes registrados. Agrega una salida y, si ya regresaste, la fecha de regreso.';
      list.appendChild(empty);
      return;
    }

    trips.forEach(function (trip) {
      var row = document.createElement('div');
      row.className = 'us-trip';

      var main = document.createElement('div');
      main.className = 'us-trip-main';

      var title = document.createElement('b');
      title.textContent = trip.place || 'Sin destino';
      main.appendChild(title);

      var meta = document.createElement('span');
      var days = tripDays(trip);
      var fromT = parseISO(trip.from);
      var future = fromT != null && fromT > todayUTC();
      var text = fmtDate(parseISO(trip.from), true) + ' → ';
      if (trip.to) text += fmtDate(parseISO(trip.to), true);
      else text += future ? 'sin regreso' : 'sigo fuera';
      if (future) {
        text += ' · planeado';
        if (trip.to) text += ' · ' + days + (days === 1 ? ' día' : ' días');
      }
      else text += ' · ' + days + (days === 1 ? ' día' : ' días') + ' fuera';
      meta.textContent = text;
      if (!trip.to && !future) meta.className = 'us-ongoing';
      main.appendChild(meta);
      row.appendChild(main);

      var actions = document.createElement('div');
      actions.className = 'us-trip-actions';

      if (pendingDelete === trip.id) {
        var confirm = document.createElement('span');
        confirm.className = 'us-confirm';
        confirm.appendChild(document.createTextNode('¿Borrar?'));

        var yes = document.createElement('button');
        yes.type = 'button';
        yes.className = 'yes';
        yes.textContent = 'Sí';
        yes.setAttribute('data-act', 'confirm');
        yes.setAttribute('data-id', trip.id);
        confirm.appendChild(yes);

        var no = document.createElement('button');
        no.type = 'button';
        no.textContent = 'No';
        no.setAttribute('data-act', 'cancel-delete');
        no.setAttribute('data-id', trip.id);
        confirm.appendChild(no);

        actions.appendChild(confirm);
      } else {
        var edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'us-icon';
        edit.textContent = '✎';
        edit.title = 'Editar viaje';
        edit.setAttribute('aria-label', 'Editar viaje a ' + (trip.place || 'destino'));
        edit.setAttribute('data-act', 'edit');
        edit.setAttribute('data-id', trip.id);
        actions.appendChild(edit);

        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'us-icon danger';
        del.textContent = '✕';
        del.title = 'Borrar viaje';
        del.setAttribute('aria-label', 'Borrar viaje a ' + (trip.place || 'destino'));
        del.setAttribute('data-act', 'delete');
        del.setAttribute('data-id', trip.id);
        actions.appendChild(del);
      }

      row.appendChild(actions);
      list.appendChild(row);
    });
  }

  function tripAt(day) {
    for (var i = 0; i < state.trips.length; i++) {
      var trip = state.trips[i];
      var from = parseISO(trip.from);
      if (from == null) continue;
      var end = tripEnd(trip);
      if (end < from) continue;
      if (day >= from && day < end) return trip;
    }
    return null;
  }

  function renderCalendar() {
    var grid = $('usCal');
    var label = $('usMonth');
    if (!grid || !label) return;

    var first = Date.UTC(viewYear, viewMonth, 1);
    label.textContent = new Date(first).toLocaleDateString('es-MX', {
      timeZone: 'UTC', month: 'long', year: 'numeric'
    });

    grid.textContent = '';
    ['D', 'L', 'M', 'M', 'J', 'V', 'S'].forEach(function (name) {
      var dow = document.createElement('span');
      dow.className = 'us-dow';
      dow.textContent = name;
      grid.appendChild(dow);
    });

    var offset = new Date(first).getUTCDay();
    var total = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    var today = todayUTC();
    var start = parseISO(state.startDate);
    var i;

    for (i = 0; i < offset; i++) {
      var blank = document.createElement('span');
      blank.className = 'us-day empty';
      grid.appendChild(blank);
    }

    for (var d = 1; d <= total; d++) {
      var t = Date.UTC(viewYear, viewMonth, d);
      var cell = document.createElement('span');
      cell.className = 'us-day';
      cell.textContent = d;

      var trip = tripAt(t);
      if (trip) {
        cell.classList.add('out');
        cell.title = d + ' · Fuera' + (trip.place ? ' · ' + trip.place : '');
      } else if (t > today) {
        cell.classList.add('future');
        cell.title = d + ' · Futuro';
      } else if (start == null || t < start) {
        cell.classList.add('pre');
        cell.title = d + ' · Fuera del periodo';
      } else {
        cell.classList.add('in');
        cell.title = d + ' · En EE.UU.';
      }

      if (t === today) cell.classList.add('today');
      grid.appendChild(cell);
    }
  }

  function render() {
    renderStats();
    renderTrips();
    renderCalendar();
  }

  function resetForm() {
    $('usForm').reset();
    $('usPlace').value = '';
    $('usFormTitle').textContent = 'Registrar viaje';
    editingId = null;
    $('usAdd').textContent = 'Agregar';
    var cancel = $('usCancel');
    if (cancel) cancel.hidden = true;
    hideError();
  }

  function fillForm(trip) {
    editingId = trip.id;
    $('usFrom').value = trip.from;
    $('usTo').value = trip.to || '';
    $('usPlace').value = trip.place || '';
    $('usFormTitle').textContent = 'Editar viaje';
    $('usAdd').textContent = 'Guardar';
    var cancel = $('usCancel');
    if (cancel) cancel.hidden = false;
    hideError();
    $('usForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('usFrom').focus();
  }

  function handleSubmit(event) {
    event.preventDefault();
    hideError();

    var fromValue = $('usFrom').value;
    var toValue = $('usTo').value;
    var place = $('usPlace').value.trim().slice(0, 40);
    var from = parseISO(fromValue);
    var to = toValue ? parseISO(toValue) : null;

    if (from == null) { showError('Pon una fecha de salida válida.'); return; }
    if (toValue && to == null) { showError('La fecha de regreso no es válida.'); return; }
    if (to != null && to < from) { showError('El regreso no puede ser antes de la salida.'); return; }

    var other = null;
    for (var i = 0; i < state.trips.length; i++) {
      var trip = state.trips[i];
      if (trip.id === editingId) continue;
      var tFrom = parseISO(trip.from);
      if (tFrom == null) continue;
      var tTo = parseISO(trip.to);
      if (overlaps(from, to, tFrom, tTo)) { other = trip; break; }
    }
    if (other) {
      showError('Se cruza con otro viaje (' + fmtDate(parseISO(other.from), true) + '). Ajusta las fechas.');
      return;
    }

    if (editingId) {
      var found = false;
      state.trips.forEach(function (trip) {
        if (trip.id === editingId) {
          trip.from = fromValue;
          trip.to = toValue || null;
          trip.place = place;
          found = true;
        }
      });
      if (!found) state.trips.push({ id: editingId, from: fromValue, to: toValue || null, place: place });
    } else {
      state.trips.push({ id: newId(), from: fromValue, to: toValue || null, place: place });
    }

    save();
    resetForm();
    render();
  }

  function normalizeDateInput(raw) {
    var d = String(raw || '').replace(/\D/g, '').slice(0, 8);
    if (!d) return '';
    var out = d.slice(0, 4);
    if (d.length > 4) out += '-' + d.slice(4, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    return out;
  }

  function closePicker() {
    var box = $('usStartCal');
    var btn = $('usStartBtn');
    if (box) box.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function renderPicker() {
    var grid = $('usCalGrid');
    var monthSel = $('usCalMonth');
    var yearSel = $('usCalYear');
    if (!grid || !monthSel || !yearSel) return;
    monthSel.value = String(pickMonth);
    yearSel.value = String(pickYear);
    grid.textContent = '';
    ['D', 'L', 'M', 'M', 'J', 'V', 'S'].forEach(function (name) {
      var dow = document.createElement('span');
      dow.className = 'us-mini-dow';
      dow.textContent = name;
      grid.appendChild(dow);
    });
    var first = Date.UTC(pickYear, pickMonth, 1);
    var offset = new Date(first).getUTCDay();
    var total = new Date(Date.UTC(pickYear, pickMonth + 1, 0)).getUTCDate();
    var today = todayUTC();
    var selected = parseISO($('usStart') ? $('usStart').value : '');
    var i;
    for (i = 0; i < offset; i++) {
      var blank = document.createElement('span');
      blank.className = 'us-mini-day empty';
      grid.appendChild(blank);
    }
    for (var d = 1; d <= total; d++) {
      var t = Date.UTC(pickYear, pickMonth, d);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'us-mini-day';
      b.textContent = d;
      if (t === today) b.classList.add('today');
      if (selected != null && t === selected) b.classList.add('sel');
      b.setAttribute('aria-label', iso(t));
      b.addEventListener('click', (function (dayT) {
        return function () {
          var startEl = $('usStart');
          if (startEl) startEl.value = iso(dayT);
          hideError();
          state.startDate = iso(dayT);
          save();
          closePicker();
          render();
          if ($('usConfig')) $('usConfig').open = false;
        };
      })(t));
      grid.appendChild(b);
    }
  }

  function openPicker() {
    var box = $('usStartCal');
    var btn = $('usStartBtn');
    if (!box) return;
    var current = parseISO($('usStart') ? $('usStart').value : '');
    var d = current != null ? new Date(current) : new Date();
    pickYear = d.getUTCFullYear();
    pickMonth = d.getUTCMonth();
    renderPicker();
    box.hidden = false;
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  function initPicker() {
    var monthSel = $('usCalMonth');
    var yearSel = $('usCalYear');
    if (monthSel) {
      monthSel.innerHTML = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
        .map(function (n, i) { return '<option value="' + i + '">' + n + '</option>'; }).join('');
    }
    if (yearSel) {
      var yNow = new Date().getFullYear();
      var yHtml = '';
      for (var y = 1900; y <= yNow + 10; y++) yHtml += '<option value="' + y + '">' + y + '</option>';
      yearSel.innerHTML = yHtml;
    }
    var btn = $('usStartBtn');
    if (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var box = $('usStartCal');
        if (box && !box.hidden) closePicker(); else openPicker();
      });
    }
    var prev = $('usCalPrev');
    if (prev) prev.addEventListener('click', function () {
      pickMonth -= 1;
      if (pickMonth < 0) { pickMonth = 11; pickYear -= 1; }
      renderPicker();
    });
    var next = $('usCalNext');
    if (next) next.addEventListener('click', function () {
      pickMonth += 1;
      if (pickMonth > 11) { pickMonth = 0; pickYear += 1; }
      renderPicker();
    });
    if (monthSel) monthSel.addEventListener('change', function () {
      pickMonth = Number(monthSel.value);
      renderPicker();
    });
    if (yearSel) yearSel.addEventListener('change', function () {
      pickYear = Number(yearSel.value);
      renderPicker();
    });
    var input = $('usStart');
    if (input) input.addEventListener('input', function () {
      var nextVal = normalizeDateInput(input.value);
      if (nextVal !== input.value) input.value = nextVal;
    });
    document.addEventListener('click', function (e) {
      var box = $('usStartCal');
      if (!box || box.hidden) return;
      var field = e.target && e.target.closest ? e.target.closest('.us-date-field') : null;
      if (!box.contains(e.target) && !field) closePicker();
    });
    var cfg = $('usConfig');
    if (cfg) cfg.addEventListener('toggle', function () {
      if (!cfg.open) closePicker();
    });
  }

  function exportBackup() {
    var payload = {
      app: 'SuitEntretenimiento · Días en EE.UU.',
      exportedAt: new Date().toISOString(),
      startDate: state.startDate,
      goalYears: state.goalYears,
      trips: state.trips
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'dias-eeuu-' + iso(todayUTC()) + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function init() {
    initPicker();
    $('usStart').value = state.startDate || '';
    $('usYears').value = state.goalYears;

    $('usStart').addEventListener('change', function () {
      var value = normalizeDateInput($('usStart').value);
      $('usStart').value = value;
      if (value && parseISO(value) == null) {
        showError('La fecha de inicio no es válida. Usa AAAA-MM-DD o el calendario.');
        return;
      }
      hideError();
      state.startDate = value;
      save();
      closePicker();
      render();
      $('usConfig').open = false;
    });

    $('usYears').addEventListener('change', function () {
      var years = clampInt($('usYears').value, 1, MAX_YEARS);
      $('usYears').value = years;
      state.goalYears = years;
      save();
      render();
    });

    $('usForm').addEventListener('submit', handleSubmit);

    ['usFrom', 'usTo', 'usPlace'].forEach(function (id) {
      $(id).addEventListener('input', hideError);
    });

    $('usCancel').addEventListener('click', function () {
      resetForm();
    });

    $('usList').addEventListener('click', function (event) {
      var button = event.target.closest ? event.target.closest('button') : null;
      if (!button) return;
      var action = button.getAttribute('data-act');
      var id = button.getAttribute('data-id');
      if (!action || !id) return;

      if (action === 'edit') {
        var trip = state.trips.filter(function (item) { return item.id === id; })[0];
        if (trip) fillForm(trip);
      } else if (action === 'delete') {
        pendingDelete = id;
        renderTrips();
      } else if (action === 'cancel-delete') {
        pendingDelete = null;
        renderTrips();
      } else if (action === 'confirm') {
        state.trips = state.trips.filter(function (item) { return item.id !== id; });
        if (editingId === id) resetForm();
        pendingDelete = null;
        save();
        render();
      }
    });

    $('usPrev').addEventListener('click', function () {
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      if (viewYear < 2000) { viewYear = 2000; viewMonth = 0; }
      renderCalendar();
    });

    $('usNext').addEventListener('click', function () {
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      if (viewYear > 2100) { viewYear = 2100; viewMonth = 11; }
      renderCalendar();
    });

    $('usExport').addEventListener('click', exportBackup);

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

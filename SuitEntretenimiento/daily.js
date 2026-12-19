'use strict';

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var daily = { data: null, irregular: null, mode: null };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtBold(value) {
    return esc(value).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }

  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function dateSeed() {
    return Number(dayKey().replace(/-/g, ''));
  }

  function random(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(items, seed) {
    var copy = (items || []).slice();
    var rnd = random(seed);
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy;
  }

  function pickCiudadania(seed) {
    var cats = (daily.data.ciudadania && daily.data.ciudadania.categories) || [];
    return cats.map(function (cat, index) {
      var item = shuffled(cat.items, seed + index * 101 + 17)[0];
      if (!item) return null;
      item.category = cat.label;
      return item;
    }).filter(Boolean);
  }

  function todayLabel() {
    var text = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
    return 'Hoy · ' + text.replace('.', '');
  }

  function pickQuotes(items, n, seed) {
    var cats = shuffled(['Ventas', 'Psicología', 'Mentalidad', 'Liderazgo', 'Disciplina', 'Comunicación', 'Abundancia'], seed + 7);
    var out = [];
    var seen = {};
    cats.forEach(function (cat, idx) {
      if (out.length >= n) return;
      var pool = (items || []).filter(function (q) { return q && q.cat === cat && !seen[q.author]; });
      var q = shuffled(pool, seed + idx * 97)[0];
      if (q && !seen[q.author]) {
        seen[q.author] = true;
        out.push(q);
      }
    });
    if (out.length < n) {
      var rest = shuffled((items || []).filter(function (q) { return q && !seen[q.author]; }), seed + 31);
      for (var i = 0; i < rest.length && out.length < n; i++) {
        if (!seen[rest[i].author]) {
          seen[rest[i].author] = true;
          out.push(rest[i]);
        }
      }
    }
    return out;
  }

  function speakEnglish(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'en-US';
      u.rate = 0.9;
      var list = window.speechSynthesis.getVoices() || [];
      var wants = ['Google US English', 'Microsoft Aria', 'Microsoft Zira', 'Samantha', 'Alex', 'Karen'];
      var chosen = null;
      for (var i = 0; i < wants.length && !chosen; i++) {
        for (var j = 0; j < list.length; j++) {
          if (list[j].name && list[j].name.indexOf(wants[i]) !== -1) { chosen = list[j]; break; }
        }
      }
      if (!chosen) {
        for (var k = 0; k < list.length; k++) {
          if (list[k].lang === 'en-US') { chosen = list[k]; break; }
        }
      }
      if (!chosen) {
        for (var m = 0; m < list.length; m++) {
          if (list[m].lang && list[m].lang.indexOf('en') === 0) { chosen = list[m]; break; }
        }
      }
      if (chosen) u.voice = chosen;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function speakBtn(text) {
    return '<button class="quote-speak" type="button" data-say="' + esc(text) + '" title="Escuchar en inglés" aria-label="Escuchar en inglés">🔊</button>';
  }

  function irregularToday() {
    var patterns = (daily.irregular && daily.irregular.patterns) || [];
    var now = new Date();
    var dayIndex = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return patterns.map(function (pattern, index) {
      var verbs = pattern.verbs || [];
      if (!verbs.length) return null;
      var verb = verbs[((dayIndex + index * 3) % verbs.length + verbs.length) % verbs.length];
      return { pattern: pattern, verb: verb };
    }).filter(Boolean);
  }

  function render() {
    if (!daily.data) return;
    var seed = dateSeed();
    if (!daily.mode) daily.mode = (seed % 2 === 0) ? 'c1' : 'phrasal';

    var quotes = pickQuotes(daily.data.quotes, 4, seed);
    var study;
    if (daily.mode === 'ciudadania') study = pickCiudadania(seed);
    else if (daily.mode === 'irregular') study = irregularToday();
    else study = shuffled(daily.data[daily.mode], seed + 17).slice(0, 10);
    var label = todayLabel();

    if ($('moodDate')) $('moodDate').textContent = label;
    if ($('studyDate')) $('studyDate').textContent = label;
    if ($('moodCount')) $('moodCount').textContent = quotes.length || '-';
    if ($('studyCount')) $('studyCount').textContent = study.length || '-';

    document.querySelectorAll('[data-study-mode]').forEach(function (btn) {
      btn.setAttribute('aria-selected', String(btn.getAttribute('data-study-mode') === daily.mode));
    });

    if ($('moodList')) {
      $('moodList').innerHTML = quotes.map(function (q) {
        var daily = q.dailyEn ? '<div class="quote-daily">' +
            '<div class="quote-daily-label">Uso cotidiano</div>' +
            '<div class="quote-line"><span class="quote-daily-en">' + esc(q.dailyEn) + '</span>' + speakBtn(q.dailyEn) + '</div>' +
            (q.dailyIpa ? '<div class="quote-ipa">' + esc(q.dailyIpa) + '</div>' : '') +
            (q.dailyEs ? '<div class="quote-daily-es">' + esc(q.dailyEs) + '</div>' : '') +
          '</div>' : '';
        return '<div class="quote">' +
          (q.cat ? '<div class="quote-cat">' + esc(q.cat) + '</div>' : '') +
          '<div class="quote-es">' + esc(q.es) + '</div>' +
          '<div class="quote-line"><span class="quote-en">' + esc(q.en) + '</span>' + speakBtn(q.en) + '</div>' +
          (q.ipa ? '<div class="quote-ipa">' + esc(q.ipa) + '</div>' : '') +
          daily +
          '<div class="quote-author">— ' + esc(q.author) + '</div>' +
          '</div>';
      }).join('') || '<div class="empty">Sin frases para hoy.</div>';
    }

    if ($('studyList')) {
      if (daily.mode === 'irregular') {
        $('studyList').innerHTML = study.map(function (row) {
          var p = row.pattern, v = row.verb;
          return '<div class="study-item irr-item">' +
            '<div class="irr-head"><span class="irr-scheme">' + esc(p.icon + ' ' + p.scheme) + '</span><span class="irr-name">' + esc(p.name) + '</span></div>' +
            '<div class="irr-rule">' + esc(p.rule) + ' · ' + esc(p.explain) + '</div>' +
            '<div class="study-term">' + (v.icon ? esc(v.icon) + ' ' : '') + esc(v.v1) + ' <span class="irr-arrow">→</span> ' + esc(v.v2) + ' <span class="irr-arrow">→</span> ' + esc(v.v3) + '</div>' +
            '<div class="irr-ipa">V1 ' + esc(v.ipa1) + ' · V2 ' + esc(v.ipa2) + ' · V3 ' + esc(v.ipa3) + '</div>' +
            '<div class="study-es">' + esc(v.es) + '</div>' +
            '<div class="study-ex">' + esc(v.example) + (v.exampleEs ? ' — ' + esc(v.exampleEs) : '') + '</div>' +
            (v.note ? '<div class="irr-note">' + esc(v.note) + '</div>' : '') +
            '</div>';
        }).join('') || '<div class="empty">Sin verbos para hoy.</div>';
      } else if (daily.mode === 'ciudadania') {
        $('studyList').innerHTML = study.map(function (item) {
          var label = String(item.category || 'Ciudadanía');
          label = label.indexOf('Entrevista N-400') === 0 ? 'N-400' : label.replace(/\s*\([^)]*\)$/, '');
          var answerLabel = item.source === 'Entrevista N-400' ? 'Respuesta modelo' : 'Respuesta oficial';
          return '<div class="study-item city-item">' +
            '<div class="study-term">' + fmtBold(item.question) + '<span class="study-badge">' + esc(label) + '</span></div>' +
            '<div class="study-es">' + fmtBold(item.questionEs) + '</div>' +
            '<div class="study-answer"><b>' + answerLabel + ':</b> ' + fmtBold(item.answer) + '</div>' +
            (item.answerEs ? '<div class="study-answer-es">' + fmtBold(item.answerEs) + '</div>' : '') +
            '</div>';
        }).join('') || '<div class="empty">Sin preguntas para hoy.</div>';
      } else {
        $('studyList').innerHTML = study.map(function (item) {
          var labels = { phrasal: 'Phrasal verb', b2: 'B2', c1: 'C1', c2: 'C2', pp_td: 'PP -t/-d', pp_id: 'PP -id', pp_kt: 'PP -kt' };
          var type = labels[daily.mode] || 'C1';
          return '<div class="study-item">' +
            '<div class="study-term">' + esc(item.term) + '<span class="study-badge">' + type + '</span></div>' +
            '<div class="study-es">' + esc(item.es) + '</div>' +
            '<div class="study-ex">"' + esc(item.example) + '"</div>' +
            '</div>';
        }).join('') || '<div class="empty">Sin contenido para hoy.</div>';
      }
    }
  }

  async function loadDaily() {
    try {
      var stamp = Date.now();
      var results = await Promise.all([
        fetch('data/daily-content.json?t=' + stamp, { cache: 'no-store' }),
        fetch('data/irregular-verbs.json?t=' + stamp, { cache: 'no-store' }).catch(function () { return null; })
      ]);
      var res = results[0], irr = results[1];
      if (!res.ok) throw new Error('Sin contenido diario');
      daily.data = await res.json();
      if (irr && irr.ok) {
        try { daily.irregular = await irr.json(); } catch (e) { daily.irregular = null; }
      }
      render();
    } catch (e) {
      if ($('moodList')) $('moodList').innerHTML = '<div class="empty">No se pudieron cargar las frases.</div>';
      if ($('studyList')) $('studyList').innerHTML = '<div class="empty">No se pudo cargar el contenido de inglés.</div>';
    }
  }

  async function refreshEntertainment() {
    var btn = $('reloadBtn');
    var notice = $('notice');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'Actualizando...';
    if (notice) notice.style.display = 'none';
    try {
      var res = await fetch('http://127.0.0.1:8140/api/entretenimiento/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      });
      var data = {};
      try { data = await res.json(); } catch (e) {}
      if (!res.ok || !data.ok) throw new Error(data.error || ('HTTP ' + res.status));
      btn.textContent = 'Actualizado';
      location.href = location.pathname + '?t=' + Date.now();
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'Recargar';
      if (notice) {
        notice.style.display = 'block';
        notice.textContent = 'No se pudo actualizar: ' + e.message + '. Revisa que el control local esté arriba.';
      }
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.quote-speak') : null;
    if (btn) speakEnglish(btn.getAttribute('data-say'));
  });

  document.querySelectorAll('[data-study-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      daily.mode = btn.getAttribute('data-study-mode');
      render();
    });
  });

  var reloadBtn = $('reloadBtn');
  if (reloadBtn) reloadBtn.addEventListener('click', refreshEntertainment);

  var lastDay = dayKey();
  setInterval(function () {
    if (dayKey() !== lastDay) {
      lastDay = dayKey();
      render();
    }
  }, 30000);

  loadDaily();
})();

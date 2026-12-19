'use strict';

(function () {
  var CITIES = [
    { id: 'oakland', name: 'Oakland, CA', lat: 37.8044, lon: -122.2712 },
    { id: 'monterrey', name: 'Monterrey, N.L.', lat: 25.6866, lon: -100.3161 },
    { id: 'reynosa', name: 'Reynosa, Tamps.', lat: 26.0806, lon: -98.2884 },
    { id: 'dallas', name: 'Dallas, TX', lat: 32.7767, lon: -96.7970 }
  ];
  var CACHE_PREFIX = 'suitEnt:weather:v1:';
  var CITY_KEY = 'suitEnt:weather:city';
  var strip = document.getElementById('weatherStrip');
  var cityTitle = document.getElementById('weatherCity');
  var note = document.getElementById('weatherNote');
  var tabs = document.getElementById('weatherTabs');
  var retry = document.getElementById('weatherRetry');
  var current = null;

  if (!strip || !tabs) return;

  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function daySeed() {
    return Number(dayKey().replace(/-/g, ''));
  }

  function cityForToday() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(CITY_KEY) || 'null'); } catch (e) {}
    if (saved && saved.date === dayKey()) {
      var match = CITIES.find(function (c) { return c.id === saved.id; });
      if (match) return match;
    }
    return CITIES[daySeed() % CITIES.length];
  }

  function cacheKey(id) { return CACHE_PREFIX + id; }

  function readCache(city) {
    try {
      var raw = localStorage.getItem(cacheKey(city.id));
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (data.date !== dayKey() || !Array.isArray(data.days) || data.days.length !== 7) return null;
      return data.days;
    } catch (e) { return null; }
  }

  function unitF(c) { return Math.round(c * 9 / 5 + 32); }

  function weatherInfo(code) {
    if (code === 0) return { icon: '☀️', label: 'Despejado' };
    if (code === 1) return { icon: '🌤️', label: 'Mayormente despejado' };
    if (code === 2) return { icon: '⛅', label: 'Parcialmente nublado' };
    if (code === 3) return { icon: '☁️', label: 'Nublado' };
    if (code === 45 || code === 48) return { icon: '🌫️', label: 'Niebla' };
    if ([51, 53, 55].indexOf(code) >= 0) return { icon: '🌦️', label: 'Llovizna' };
    if ([56, 57, 66, 67].indexOf(code) >= 0) return { icon: '🌧️', label: 'Lluvia helada' };
    if ([61, 63, 65].indexOf(code) >= 0) return { icon: '🌧️', label: 'Lluvia' };
    if ([71, 73, 75, 77, 85, 86].indexOf(code) >= 0) return { icon: '❄️', label: 'Nieve' };
    if ([80, 81, 82].indexOf(code) >= 0) return { icon: '🌦️', label: 'Chubascos' };
    if ([95, 96, 99].indexOf(code) >= 0) return { icon: '⛈️', label: 'Tormenta' };
    return { icon: '🌡️', label: 'Variable' };
  }

  function dayLabel(dateText) {
    var d = new Date(dateText + 'T12:00:00');
    return {
      dow: d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', ''),
      date: d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }).replace('.', '').replace('-', ' ')
    };
  }

  function renderTabs() {
    tabs.innerHTML = CITIES.map(function (c) {
      return '<button type="button" class="wtab' + (current && c.id === current.id ? ' on' : '') + '" role="tab" aria-selected="' + (current && c.id === current.id ? 'true' : 'false') + '" data-city="' + c.id + '">' + c.name + '</button>';
    }).join('');
    tabs.querySelectorAll('.wtab').forEach(function (b) {
      b.addEventListener('click', function () {
        var city = CITIES.find(function (c) { return c.id === b.getAttribute('data-city'); });
        if (!city) return;
        current = city;
        try { localStorage.setItem(CITY_KEY, JSON.stringify({ date: dayKey(), id: city.id })); } catch (e) {}
        renderTabs();
        load(city, false);
      });
    });
  }

  function renderSkeleton() {
    strip.innerHTML = '<div class="wday loading"></div><div class="wday loading"></div><div class="wday loading"></div><div class="wday loading"></div><div class="wday loading"></div><div class="wday loading"></div><div class="wday loading"></div>';
  }

  function render(days) {
    if (!current) return;
    cityTitle.textContent = current.name;
    note.textContent = 'Actualizado hoy · ' + new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) + ' · °C y °F';
    var today = dayKey();
    strip.innerHTML = days.map(function (d) {
      var info = weatherInfo(d.code);
      var labels = dayLabel(d.date);
      var isToday = d.date === today;
      return '<div class="wday' + (isToday ? ' today' : '') + '">' +
        '<div class="wdow">' + (isToday ? labels.dow + ' ? hoy' : labels.dow) + '</div>' +
        '<div class="wdate">' + labels.date + '</div>' +
        '<div class="wicon" title="' + info.label + '">' + info.icon + '</div>' +
        '<div class="wlabel">' + info.label + '</div>' +
        '<div class="wmax">' + Math.round(d.max) + '°C<span class="wmin">' + Math.round(d.min) + '°C</span></div>' +
        '<div class="wunits">' + unitF(d.max) + '°F / ' + unitF(d.min) + '°F' +
        '</div></div>';
    }).join('');
  }

  function error(message) {
    cityTitle.textContent = current ? current.name : 'Pronóstico';
    note.textContent = 'No se pudo actualizar el pronóstico';
    strip.innerHTML = '<div class="weather-error"><b>Pronóstico no disponible</b><span>' + message + '</span></div>';
  }

  async function load(city, force) {
    current = city;
    cityTitle.textContent = city.name;
    note.textContent = 'Consultando pronóstico…';
    if (!force) {
      var cached = readCache(city);
      if (cached) { render(cached); return; }
    }
    renderSkeleton();
    try {
      var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=celsius&timezone=auto&forecast_days=7';
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 15000);
      var res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      if (!data.daily || !data.daily.time || data.daily.time.length < 7) throw new Error('Respuesta incompleta');
      var days = data.daily.time.slice(0, 7).map(function (date, i) {
        return {
          date: date,
          code: data.daily.weather_code[i],
          max: data.daily.temperature_2m_max[i],
          min: data.daily.temperature_2m_min[i]
        };
      });
      try { localStorage.setItem(cacheKey(city.id), JSON.stringify({ date: dayKey(), days: days })); } catch (e) {}
      render(days);
    } catch (e) {
      error(e.message || 'Sin conexión');
    }
  }

  current = cityForToday();
  renderTabs();
  load(current, false);

  retry.addEventListener('click', function () { if (current) load(current, true); });
  var lastDay = dayKey();
  setInterval(function () {
    if (!current) return;
    if (dayKey() !== lastDay) {
      lastDay = dayKey();
      current = cityForToday();
      renderTabs();
      load(current, true);
      return;
    }
    var expected = cityForToday();
    if (expected.id !== current.id) {
      current = expected;
      renderTabs();
      load(current, false);
    }
  }, 60000);
})();

(function () {
  var rail = document.getElementById('pageRail');
  if (!rail) return;
  var targets = Array.prototype.slice.call(document.querySelectorAll('.weather, .card'))
    .filter(function (el) { return el && el.offsetHeight > 80; });
  if (targets.length < 2) { rail.style.display = 'none'; return; }

  var buttons = [];
  var ticking = false;

  function labelFor(el) {
    var title = el.querySelector('.card-title');
    var text = '';
    if (title) {
      var copy = title.cloneNode(true);
      copy.querySelectorAll('.ico').forEach(function (node) { node.remove(); });
      text = copy.textContent;
    }
    text = text || el.getAttribute('aria-label') || 'Sección';
    return text.replace(/\s+/g, ' ').trim();
  }

  targets.forEach(function (el, index) {
    if (!el.id) el.id = 'page-section-' + index;
    var label = labelFor(el);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'page-rail-btn';
    b.setAttribute('aria-label', 'Ir a ' + label);
    b.title = label;
    var tip = document.createElement('span');
    tip.textContent = label;
    b.appendChild(tip);
    b.addEventListener('click', function () {
      var y = el.getBoundingClientRect().top + window.scrollY - 12;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    });
    rail.appendChild(b);
    buttons.push(b);
  });

  function update() {
    ticking = false;
    var marker = window.scrollY + window.innerHeight * 0.28;
    var active = 0;
    targets.forEach(function (el, i) {
      var top = el.getBoundingClientRect().top + window.scrollY;
      if (top <= marker) active = i;
    });
    buttons.forEach(function (b, i) {
      b.classList.toggle('active', i === active);
      if (i === active) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

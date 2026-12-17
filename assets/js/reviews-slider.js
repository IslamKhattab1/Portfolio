/* Client-review slider: one review in view at a time, advancing on its own
   until someone takes over. Each slide carries a light and a dark picture and
   only the matching one is fetched, so 65 reviews never arrive at once. */
(function () {
  'use strict';
  var slider = document.getElementById('rslider');
  if (!slider) return;
  var track = document.getElementById('rtrack');
  var slides = [].slice.call(track.querySelectorAll('.rslide'));
  var n = slides.length;
  if (!n) return;
  var cur = document.getElementById('rcur');
  var pauseBtn = slider.querySelector('[data-r="pause"]');
  var interval = parseInt(slider.getAttribute('data-interval'), 10) || 4000;
  var idx = 0, stopped = false, paused = false, hovering = false, focused = false,
      touching = false, visible = false, timer = null;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function theme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function img(i) { return slides[i] ? slides[i].querySelector('img') : null; }

  function load(i, force) {
    if (i < 0 || i >= n) return;
    var el = img(i);
    if (!el) return;
    var want = el.getAttribute('data-' + theme());
    if (!want) return;
    if (el.getAttribute('src') !== want || force) el.src = want;
  }

  function label() { if (cur) cur.textContent = String(idx + 1); }

  function go(i, smooth) {
    idx = Math.max(0, Math.min(n - 1, i));
    load(idx); load(idx + 1); load(idx - 1);
    var behavior = (smooth === false || reduced.matches) ? 'auto' : 'smooth';
    slides[idx].scrollIntoView({ inline: 'start', block: 'nearest', behavior: behavior });
    label();
  }

  function running() {
    return !stopped && !paused && !hovering && !focused && !touching && visible &&
           !document.hidden && !reduced.matches;
  }

  function tick() {
    if (!running()) return;
    if (idx >= n - 1) go(0, false);
    else go(idx + 1, true);
  }

  function restart() {
    if (timer) clearInterval(timer);
    timer = setInterval(tick, interval);
  }

  function current() {
    var mid = track.getBoundingClientRect().left + track.clientWidth / 2;
    var best = 0, bd = Infinity;
    for (var i = 0; i < n; i++) {
      var r = slides[i].getBoundingClientRect();
      var d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  var scrollTimer;
  track.addEventListener('scroll', function () {
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () {
      idx = current();
      load(idx); load(idx + 1); load(idx - 1);
      label();
    }, 140);
  }, { passive: true });

  /* taking over: a press or drag on the strip ends the automatic advance */
  track.addEventListener('pointerdown', function () { stopped = true; });
  track.addEventListener('touchstart', function () { touching = true; }, { passive: true });
  track.addEventListener('touchend', function () { touching = false; }, { passive: true });
  track.addEventListener('touchcancel', function () { touching = false; }, { passive: true });
  slider.addEventListener('mouseenter', function () { hovering = true; });
  slider.addEventListener('mouseleave', function () { hovering = false; });
  slider.addEventListener('focusin', function () { focused = true; });
  slider.addEventListener('focusout', function () { focused = false; });

  track.addEventListener('keydown', function (e) {
    var rtl = (document.documentElement.getAttribute('dir') || '') === 'rtl';
    var back = rtl ? 'ArrowRight' : 'ArrowLeft';
    var fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === back) { e.preventDefault(); stopped = true; go(idx - 1, true); }
    else if (e.key === fwd) { e.preventDefault(); stopped = true; go(idx + 1, true); }
  });

  slider.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-r]') : null;
    if (!b) return;
    var r = b.getAttribute('data-r');
    if (r === 'prev') { stopped = true; go(idx - 1, true); }
    else if (r === 'next') { stopped = true; go(idx + 1, true); }
    else if (r === 'pause') {
      paused = !paused;
      b.setAttribute('aria-pressed', paused ? 'true' : 'false');
      b.textContent = paused ? '\u25B6' : '\u275A\u275A';
      b.setAttribute('aria-label', b.getAttribute(paused ? 'data-lbl-play' : 'data-lbl-pause') || '');
    }
  });

  /* the theme can be switched at any time: every picture already on the page
     follows it, and the one in view is fetched again straight away */
  function onTheme() {
    for (var i = 0; i < n; i++) {
      var el = img(i);
      if (el && el.getAttribute('src')) load(i, true);
    }
    load(idx); load(idx + 1);
  }
  if (window.MutationObserver) {
    new MutationObserver(onTheme).observe(document.documentElement,
      { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible = en.isIntersecting; });
    }, { threshold: 0.15 }).observe(slider);
  } else { visible = true; }

  if (reduced.matches && pauseBtn) pauseBtn.hidden = true;
  load(0); load(1); label();
  restart();
  go(0, false);

  /* the other theme's copy of the two pictures already in play, so switching
     themes does not leave a blank card while it fetches */
  setTimeout(function () {
    [idx, idx + 1].forEach(function (i) {
      var el = img(i);
      if (!el) return;
      var other = el.getAttribute('data-' + (theme() === 'dark' ? 'light' : 'dark'));
      if (other) { var pre = new Image(); pre.src = other; }
    });
  }, 1500);
})();

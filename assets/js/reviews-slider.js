/* Client-review slider: one review in view at a time, advancing on its own
   until someone takes over. Only the slide in view and its neighbours are
   fetched, so 65 screenshots never arrive at once. */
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
  var interval = parseInt(slider.getAttribute('data-interval'), 10) || 6000;
  var idx = 0, stopped = false, paused = false, hovering = false, focused = false,
      touching = false, visible = false, timer = null;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function load(i) {
    if (i < 0 || i >= n) return;
    var img = slides[i].querySelector('img');
    if (img && img.getAttribute('data-src')) {
      img.src = img.getAttribute('data-src');
      img.removeAttribute('data-src');
    }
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

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible = en.isIntersecting; });
    }, { threshold: 0.15 }).observe(slider);
  } else { visible = true; }

  if (reduced.matches && pauseBtn) pauseBtn.hidden = true;
  load(0); load(1); label();
  restart();
  go(0, false);
})();

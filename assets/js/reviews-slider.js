/* Client-review slider: one review in view on a phone, up to three on a wide
   screen, advancing on its own until someone takes over. Each slide carries a
   light and a dark picture and only the matching one is fetched, so 65 reviews
   never arrive at once. Every .rslider on the page gets its own instance. */
(function () {
  'use strict';

  var LINES = 6;

  function init(slider) {
    var track = slider.querySelector('.rtrack');
    if (!track) return;
    var slides = [].slice.call(track.querySelectorAll('.rslide'));
    var n = slides.length;
    if (!n) return;
    var cur = slider.querySelector('[data-r="cur"]') || document.getElementById('rcur');
    var pauseBtn = slider.querySelector('[data-r="pause"]');
    var interval = parseInt(slider.getAttribute('data-interval'), 10) || 4000;
    /* the reviews page shows the whole strip without any automatic advance */
    var autoplay = slider.getAttribute('data-autoplay') !== 'off';
    var idx = 0, paused = false, hovering = false, focused = false,
        touching = false, visible = false, expanded = false, timer = null;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    var moreLbl = slider.getAttribute('data-more') || 'اقرأ المزيد';
    var lessLbl = slider.getAttribute('data-less') || 'اقرأ أقل';

    function isRtl() { return getComputedStyle(track).direction === 'rtl'; }

    /* how many cards stand in view at once: one on a phone, three on a wide screen */
    function perView() {
      var base = track.getBoundingClientRect();
      var k = 0;
      for (var i = 0; i < n; i++) {
        var r = slides[i].getBoundingClientRect();
        if (r.width && r.right > base.left + 1 && r.left < base.right - 1) k++;
      }
      return Math.max(1, Math.min(n, k));
    }

    function lastIdx() { return Math.max(0, n - perView()); }

    /* a long review is shown as the first lines with a soft fade, plus a button
       that opens the whole text in place. While one is open the slider waits. */
    function lineHeight(el) {
      return parseFloat(getComputedStyle(el).lineHeight) || 26;
    }

    function isLong(t) {
      return t.scrollHeight > Math.round(lineHeight(t) * LINES) + 2;
    }

    function setExpanded() {
      expanded = !!slider.querySelector('.rtxt.is-open');
    }

    function toggle(card, t, b) {
      var open = !t.classList.contains('is-open');
      t.classList.toggle('is-open', open);
      t.classList.add('is-long');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? lessLbl : moreLbl;
      setExpanded();
      if (!expanded) restart();
      sizeTrack();
    }

    function setup(card) {
      var t = card.querySelector('.rtxt');
      if (!t) return;
      var b = card.querySelector('.rmore');
      var open = t.classList.contains('is-open');
      if (!open) t.classList.remove('is-long');          /* measure the whole text */
      var long = open ? card.getAttribute('data-long') === '1' : isLong(t);
      card.setAttribute('data-long', long ? '1' : '0');
      t.classList.toggle('is-long', long && !open);
      if (!long) {
        if (open) { t.classList.remove('is-open'); }
        if (b) b.hidden = true;
        return;
      }
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'rmore';
        b.setAttribute('aria-expanded', 'false');
        b.textContent = moreLbl;
        b.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          toggle(card, t, b);
        });
        t.parentNode.insertBefore(b, t.nextSibling);
      }
      b.hidden = false;
      if (open) { b.textContent = lessLbl; b.setAttribute('aria-expanded', 'true'); }
    }

    function collapseAll() {
      [].forEach.call(slider.querySelectorAll('.rtxt.is-open'), function (t) {
        t.classList.remove('is-open');
        var b = t.parentNode.querySelector('.rmore');
        if (b) { b.textContent = moreLbl; b.setAttribute('aria-expanded', 'false'); }
      });
      setExpanded();
    }

    /* the strip keeps the height of the tallest card in view, so the page never
       jumps as it advances and the controls stay where they are */
    function sizeTrack() {
      var base = track.getBoundingClientRect();
      var tallest = 0;
      for (var i = 0; i < n; i++) {
        var r = slides[i].getBoundingClientRect();
        if (r.width && r.right > base.left + 1 && r.left < base.right - 1) {
          tallest = Math.max(tallest, r.height);
        }
      }
      track.style.minHeight = tallest ? Math.round(tallest) + 'px' : '';
    }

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
      idx = Math.max(0, Math.min(lastIdx(), i));
      load(idx); load(idx + 1); load(idx - 1);
      var behavior = (smooth === false || reduced.matches) ? 'auto' : 'smooth';
      /* move the strip sideways only. scrollIntoView also pulls the page down to
         the slider when it sits below the fold, which opened pages on the reviews. */
      var base = track.getBoundingClientRect();
      var box = slides[idx].getBoundingClientRect();
      /* line the card up with the edge the page starts from: the left in
         English, the right in Arabic, so the strip moves the way it reads */
      var delta = isRtl() ? (box.right - base.right) : (box.left - base.left);
      var left = track.scrollLeft + delta;
      if (track.scrollTo) track.scrollTo({ left: left, behavior: behavior });
      else track.scrollLeft = left;
      label();
    }

    function running() {
      return autoplay && !paused && !hovering && !focused && !touching && visible &&
             !expanded && !document.hidden && !reduced.matches;
    }

    function tick() {
      if (!running()) return;
      if (idx >= lastIdx()) go(0, false);
      else go(idx + 1, true);
    }

    function restart() {
      if (timer) clearInterval(timer);
      if (!autoplay) return;
      timer = setInterval(tick, interval);
    }

    /* the card nearest the edge the page starts from: the left in English, the
       right in Arabic */
    function current() {
      var base = track.getBoundingClientRect();
      var rtl = isRtl();
      var best = 0, bd = Infinity;
      for (var i = 0; i < n; i++) {
        var r = slides[i].getBoundingClientRect();
        var d = rtl ? Math.abs(base.right - r.right) : Math.abs(r.left - base.left);
        if (d < bd) { bd = d; best = i; }
      }
      return Math.min(best, lastIdx());
    }

    var scrollTimer;
    track.addEventListener('scroll', function () {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        idx = current();
        load(idx); load(idx + 1); load(idx - 1);
        label();
        sizeTrack();
      }, 140);
    }, { passive: true });

    /* a press or drag on the strip holds the advance while it lasts; the timer
       starts again once the reader lets go */
    track.addEventListener('pointerup', function () { if (!hovering && !touching) restart(); });
    track.addEventListener('touchstart', function () { touching = true; }, { passive: true });
    track.addEventListener('touchend', function () { touching = false; }, { passive: true });
    track.addEventListener('touchcancel', function () { touching = false; }, { passive: true });
    /* the pointer resting anywhere on the strip holds the advance, and letting
       go of it starts the timer again */
    slider.addEventListener('pointerenter', function () { hovering = true; restart(); });
    slider.addEventListener('pointerleave', function () { hovering = false; });
    slider.addEventListener('mouseover', function () { hovering = true; });
    slider.addEventListener('mouseout', function (e) {
      if (!e.relatedTarget || !slider.contains(e.relatedTarget)) hovering = false;
    });
    /* the read-more button keeps focus after a click; that must not stop the
       automatic advance once the review is closed again */
    /* a press on the arrows or on a read-more button is a choice, not the reader
       settling on the strip: it must not hold the advance for good */
    function holdsFocus(e) {
      if (!e.target.closest) return false;
      return !!(e.target.closest('.rmore') || e.target.closest('[data-r]'));
    }
    slider.addEventListener('focusin', function (e) {
      if (holdsFocus(e)) return;
      focused = true;
    });
    slider.addEventListener('focusout', function (e) {
      if (holdsFocus(e)) return;
      focused = false;
    });

    track.addEventListener('keydown', function (e) {
      var back = isRtl() ? 'ArrowRight' : 'ArrowLeft';
      var fwd = isRtl() ? 'ArrowLeft' : 'ArrowRight';
      if (e.key === back) { e.preventDefault(); collapseAll(); go(idx - 1, true); restart(); }
      else if (e.key === fwd) { e.preventDefault(); collapseAll(); go(idx + 1, true); restart(); }
    });

    slider.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-r]') : null;
      if (!b) return;
      var r = b.getAttribute('data-r');
      if (r === 'prev') { collapseAll(); go(idx - 1, true); restart(); }
      else if (r === 'next') { collapseAll(); go(idx + 1, true); restart(); }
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

    if ((reduced.matches || !autoplay) && pauseBtn) pauseBtn.hidden = true;
    [].forEach.call(slider.querySelectorAll('.rcard'), setup);
    sizeTrack();
    load(0); load(1); label();
    restart();
    go(0, false);

    var resizeTimer;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        [].forEach.call(slider.querySelectorAll('.rcard'), setup);
        sizeTrack();
        if (idx > lastIdx()) go(lastIdx(), false);
      }, 160);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        [].forEach.call(slider.querySelectorAll('.rcard'), setup);
        sizeTrack();
      });
    }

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
  }

  [].forEach.call(document.querySelectorAll('.rslider'), init);
})();

/* the fixed review cards outside the slider use the same read-more behaviour:
   six lines with a soft fade, then the whole text */
(function () {
  'use strict';
  var host = document.querySelector('.rfeatured');
  if (!host) return;
  var more = host.getAttribute('data-more') || '\u0627\u0642\u0631\u0623 \u0627\u0644\u0645\u0632\u064a\u062f';
  var less = host.getAttribute('data-less') || '\u0627\u0642\u0631\u0623 \u0623\u0642\u0644';
  var LINES = 6;

  function lineHeight(el) {
    return parseFloat(getComputedStyle(el).lineHeight) || 26;
  }

  function setup(card) {
    var t = card.querySelector('.rtxt');
    if (!t) return;
    if (!t.classList.contains('is-open')) t.classList.remove('is-long');
    var long = t.scrollHeight > Math.round(lineHeight(t) * LINES) + 2;
    t.classList.toggle('is-long', long);
    var b = card.querySelector('.rmore');
    if (!long) {
      if (b) b.hidden = true;
      return;
    }
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'rmore';
      b.setAttribute('aria-expanded', 'false');
      b.textContent = more;
      b.addEventListener('click', function () {
        var open = !t.classList.contains('is-open');
        t.classList.toggle('is-open', open);
        b.textContent = open ? less : more;
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      t.parentNode.insertBefore(b, t.nextSibling);
    }
    b.hidden = false;
  }

  var cards = host.querySelectorAll('.rcard-static');
  [].forEach.call(cards, setup);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { [].forEach.call(cards, setup); });
  }
  var t;
  window.addEventListener('resize', function () {
    if (t) clearTimeout(t);
    t = setTimeout(function () { [].forEach.call(cards, setup); }, 160);
  });
})();

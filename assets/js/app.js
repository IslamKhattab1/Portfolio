/* Language, theme, and the motion layer. No dependencies. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var params = new URLSearchParams(location.search);

  var TITLES = {
    home: { ar: 'إسلام خطاب — تقارير ولوحات معلومات لبيانات شركتك', en: 'Islam Khattab — dashboards and reports for your business data' },
    services: { ar: 'الخدمات — لوحات وتقارير بيانات | إسلام خطاب', en: 'Services — dashboards and reports | Islam Khattab' },
    projects: { ar: 'الأعمال — دراسات حالة لوحات بيانات | إسلام خطاب', en: 'Projects — dashboard case studies | Islam Khattab' },
    about: { ar: 'نبذة — إسلام خطاب، محلل بيانات ومستشار ذكاء أعمال في القاهرة', en: 'About — Islam Khattab, Data Analyst & Business Intelligence Consultant in Cairo' },
    contact: { ar: 'تواصل — إسلام خطاب', en: 'Contact — Islam Khattab' },
    request: { ar: 'طلب خدمة — الباقات والأسعار | إسلام خطاب', en: 'Request a service — packages and prices | Islam Khattab' }
  };

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }

  /* The page's own URL decides the language. Nothing stored or passed in the
     query string is allowed to flip a page into the other language. */
  var lang = root.getAttribute('data-lang');
  if (lang !== 'ar' && lang !== 'en') lang = 'ar';
  var theme = params.get('theme') || lsGet('pf-theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');


  /* every WhatsApp message ends with the page it came from, so he can see which
     page turns visitors into requests */
  var PAGE_SOURCE = {
    home: { ar: 'الصفحة الرئيسية', en: 'home' },
    projects: { ar: 'صفحة الأعمال', en: 'works' },
    project: { ar: 'صفحة مشروع', en: 'project page' },
    services: { ar: 'صفحة الخدمات', en: 'services' },
    about: { ar: 'صفحة عني', en: 'about' },
    contact: { ar: 'صفحة التواصل', en: 'contact' },
    start: { ar: 'صفحة ابدأ مشروعك', en: 'start page' },
  };
  function sourceLabel() {
    var ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) {
      var clean = ref.replace(/[^a-zA-Z0-9\u0600-\u06FF _-]/g, '').slice(0, 40).trim();
      if (clean) return clean;
    }
    var page = (document.body && document.body.getAttribute('data-page')) || '';
    var entry = PAGE_SOURCE[page];
    if (entry) return entry[lang] || entry.ar;
    var slug = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
    if (slug.indexOf('project-') === 0) return PAGE_SOURCE.project[lang] || PAGE_SOURCE.project.ar;
    return slug || PAGE_SOURCE.home[lang];
  }
  function withSource(msg) {
    var label = sourceLabel();
    if (!label) return msg;
    return msg + ' (' + label + ')';
  }

  function t(key) {
    var e = window.SITE_I18N[key];
    return e ? e[lang] : key;
  }

  /* ---------- theme + language ---------- */
  function applyTheme(next) {
    theme = next;
    if (next === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#070c16' : '#f5f7fb');
  }
  /* A string may mark a Latin run with U+2068/U+2069 so it never mixes with the
     surrounding Arabic. Each marked run becomes a real <bdi> element. */
  function setText(el, value) {
    value = value || '';
    if (value.indexOf('\u2068') === -1) { el.textContent = value; return; }
    el.textContent = '';
    function text(txt) {
      var bits = txt.split('\u060C');
      for (var j = 0; j < bits.length; j++) {
        if (j) {
          var sep = document.createElement('span');
          sep.className = 'sep';
          sep.textContent = '\u060C';
          el.appendChild(sep);
        }
        if (bits[j]) el.appendChild(document.createTextNode(bits[j]));
      }
    }
    var parts = value.split('\u2068');
    text(parts[0]);
    for (var i = 1; i < parts.length; i++) {
      var seg = parts[i].split('\u2069');
      var bdi = document.createElement('bdi');
      bdi.textContent = seg[0];
      el.appendChild(bdi);
      if (seg[1]) text(seg[1]);
    }
  }

  function applyLang(next) {
    lang = next;
    root.setAttribute('lang', lang === 'ar' ? 'ar' : 'en');
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var entry = window.SITE_I18N[key];
      if (entry) setText(el, entry[lang]);
      else { var v = t(key); if (v) setText(el, v); }
    });
    if (window.pfSyncCaseFields) window.pfSyncCaseFields();
    if (window.pfQuote) window.pfQuote();
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
      el.setAttribute('alt', t(el.getAttribute('data-i18n-alt')));
    });
    var page = document.body.getAttribute('data-page') || 'home';
    if (TITLES[page]) document.title = TITLES[page][lang];
    renderCountries();
    renderReviews();
    renderProjects();
    renderContact();
    applyWaLink();
  }

  applyTheme(theme);
  if (theme === 'dark') lsSet('pf-theme', 'dark');

  /* ---------- stars ---------- */
  function starRow(rating) {
    var pct = Math.max(0, Math.min(100, (rating / 5) * 100));
    var star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.5 6.2 20.6l1.1-6.5-4.7-4.6 6.5-.95z"/></svg>';
    var row = '';
    for (var i = 0; i < 5; i++) row += star;
    return '<span class="stars" role="img" aria-label="' + rating + ' / 5">' +
      '<span style="display:inline-flex;gap:3px;color:var(--line)">' + row + '</span>' +
      '<span style="position:absolute;inset-inline-start:0;top:0;display:inline-flex;gap:3px;overflow:hidden;width:' + pct + '%;color:var(--accent)">' + row + '</span>' +
      '</span>';
  }

  /* ---------- render: country chips (top five, names only) ---------- */
  function renderCountries() {
    var host = document.getElementById('countries');
    if (!host || !window.SITE_COUNTRIES) return;
    var top = window.SITE_COUNTRIES.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    var html = '';
    top.forEach(function (c, i) {
      html += '<span class="chip-country reveal" data-delay="' + (i + 1) + '" tabindex="0">' +
        '<span class="cc-dot" aria-hidden="true"></span>' +
        '<span class="cc-name">' + escapeHtml(c[lang]) + '</span>' +
        '</span>';
    });
    host.innerHTML = html;
    observeReveals(host);
    chipPointer();
  }

  /* ---------- render: reviews ---------- */
  function renderReviews() {
    var host = document.getElementById('review-host');
    if (!host || !window.SITE_REVIEWS) return;
    var html = '';
    (window.SITE_REVIEWS.filter(function (r) { return r.featured; }).length === 3
      ? window.SITE_REVIEWS.filter(function (r) { return r.featured; })
      : window.SITE_REVIEWS.slice(0, 3)).forEach(function (r, i) {
      var initial = r.name.trim().charAt(0).toUpperCase();
      html += '<article class="tcard reveal" data-delay="' + (i % 3) + '">' +
        '<span class="qm" aria-hidden="true">”</span>' +
        '<div style="position:relative;width:max-content">' + starRow(r.rating) + '</div>' +
        '<blockquote dir="auto">' + escapeHtml(r.text[lang]) + '</blockquote>' +
        '<button class="tmore-btn" type="button" aria-expanded="false" data-i18n="testi.more">' + ((window.SITE_I18N && window.SITE_I18N['testi.more'][lang]) || 'اقرأ المزيد') + '</button>' +
        '<div class="tfoot">' +
        '<span class="avatar" aria-hidden="true">' + escapeHtml(initial) + '</span>' +
        '<span class="tmeta"><b dir="auto">' + escapeHtml(r.name) + '</b><span dir="auto">' + escapeHtml(r.service[lang]) + '</span></span>' +
        '<span class="trating">' + r.rating.toFixed(1) + '</span>' +
        '</div></article>';
    });
    host.innerHTML = html;
    observeReveals(host);
  }

  /* ---------- render: projects ---------- */
  function renderProjects() {
    var host = document.getElementById('project-host');
    if (!host || !window.SITE_PROJECTS) return;
    var html = '';
    window.SITE_PROJECTS.forEach(function (p, i) {
      var tags = (p.tags[lang] || []).map(function (tg) { return '<span>' + escapeHtml(tg) + '</span>'; }).join('');
      html += '<article class="pcard reveal" data-tilt data-delay="' + (i % 2) + '">' +
        '<div class="pshot"><img src="assets/img/projects/' + p.img + '" width="' + p.w + '" height="' + p.h +
        '" alt="' + escapeHtml(p.alt[lang]) + '" loading="' + (i === 0 ? 'eager' : 'lazy') + '"></div>' +
        '<div class="pbody"><div class="ptags">' + tags + '</div>' +
        '<h3>' + escapeHtml(p.title[lang]) + '</h3>' +
        '<p>' + escapeHtml(p.body[lang]) + '</p></div></article>';
    });
    host.innerHTML = html;
    observeReveals(host);
    tilt();
  }

  /* ---------- contact slot ---------- */
  function renderContact() {
    var slot = document.getElementById('contact-slot');
    if (!slot || !window.SITE_CONTACT) return;
    var email = (window.SITE_CONTACT.email || '').trim();
    if (!email) return;
    var label = t('c.emailBtn');
    slot.className = 'contact-cta';
    slot.innerHTML = '<a class="btn btn-primary" href="mailto:' + escapeHtml(email) + '">' +
      '<span class="shine" aria-hidden="true"></span><span>' + escapeHtml(label) + '</span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/></svg></a>' +
      '<span class="muted" style="font-size:.86rem">' + escapeHtml(email) + '</span>';
  }

  /* ---------- contact: whatsapp prefilled message ---------- */
  function applyWaLink() {
    document.querySelectorAll('[data-wa]').forEach(function (a) {
      var num = a.getAttribute('data-wa');
      var msg = t(a.getAttribute('data-wa-msg') || 'c.waMsg');
      a.setAttribute('href', 'https://wa.me/' + num + (msg ? '?text=' + encodeURIComponent(withSource(msg)) : ''));
    });
  }

  /* ---------- contact: copy to clipboard ---------- */
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var sel = document.getSelection ? document.getSelection() : null;
    var saved = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
    ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (saved && sel) { sel.removeAllRanges(); sel.addRange(saved); }
    return ok;
  }

  function flashCopied(btn) {
    var label = btn.querySelector('[data-copy-label]');
    btn.classList.add('is-done');
    if (label) label.textContent = t('c.copied');
    clearTimeout(btn.copyTimer);
    btn.copyTimer = setTimeout(function () {
      btn.classList.remove('is-done');
      if (label) label.textContent = t('c.copy');
    }, 1800);
  }

  function copyText(text, btn) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { flashCopied(btn); }, function () {
        if (legacyCopy(text)) flashCopied(btn);
      });
    } else if (legacyCopy(text)) {
      flashCopied(btn);
    }
  }

  function contactTools() {
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        copyText(btn.getAttribute('data-copy') || '', btn);
      });
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealIO = null;
  function observeReveals(scope) {
    var nodes = (scope || document).querySelectorAll('.reveal:not(.in)');
    if (reduce || !('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('in'); });
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }
    nodes.forEach(function (n) { revealIO.observe(n); });
  }

  /* ---------- counters ---------- */
  function animateNumber(el, to, decimals) {
    if (reduce) { el.textContent = format(to, decimals); return; }
    var start = performance.now(), dur = 1100;
    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(to * eased, decimals);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = format(to, decimals);
    }
    requestAnimationFrame(tick);
  }
  function format(v, d) {
    return d ? v.toFixed(d) : String(Math.round(v));
  }
  var counterIO = null;
  function startCounters(scope) {
    var nodes = (scope || document).querySelectorAll('[data-count]');
    if (reduce || !('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { animateNumber(n, parseFloat(n.getAttribute('data-count')), parseInt(n.getAttribute('data-decimals') || '0', 10)); });
      return;
    }
    if (!counterIO) {
      counterIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          counterIO.unobserve(el);
          animateNumber(el, parseFloat(el.getAttribute('data-count')), parseInt(el.getAttribute('data-decimals') || '0', 10));
        });
      }, { threshold: 0.4 });
    }
    nodes.forEach(function (n) { if (!n.dataset.done) { n.dataset.done = '1'; counterIO.observe(n); } });
  }
  /* ---------- country chips: pointer motion ---------- */
  function chipPointer() {
    if (reduce) return;
    document.querySelectorAll('.chip-country').forEach(function (el) {
      var raf = null;
      el.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          var r = el.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5;
          el.style.transform = 'translateY(-3px) rotate(' + (px * 5).toFixed(2) + 'deg) scale(1.03)';
          raf = null;
        });
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
      el.addEventListener('blur', function () { el.style.transform = ''; });
    });
  }

  /* ---------- stat cards: pointer spotlight ---------- */
  function cardPointer() {
    if (reduce) return;
    document.querySelectorAll('.stat-card').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    });
  }

  /* ---------- particles ---------- */
  function particles() {
    var canvas = document.getElementById('particles');
    if (!canvas || reduce) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, dots = [], raf = null, visible = true;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.min(34, Math.max(14, Math.round(w / 42)));
      dots = [];
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.13,
          vy: (Math.random() - 0.5) * 0.13,
          r: Math.random() * 1.7 + 0.8,
          a: Math.random() * 0.26 + 0.1,
          ph: Math.random() * Math.PI * 2
        });
      }
    }
    function color() {
      var dark = root.getAttribute('data-theme') === 'dark';
      return dark ? '96,165,250' : '13,148,136';
    }
    function frame(now) {
      ctx.clearRect(0, 0, w, h);
      var c = color();
      var t = now || 0;
      var k = root.getAttribute('data-theme') === 'dark' ? 1 : 0.62;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += d.vx; d.y += d.vy;
        if (d.x < -10) d.x = w + 10; if (d.x > w + 10) d.x = -10;
        if (d.y < -10) d.y = h + 10; if (d.y > h + 10) d.y = -10;
        // each dot is a soft glow rather than a hard disc, and it breathes
        var a = k * d.a * (0.72 + 0.28 * Math.sin(t * 0.00042 + d.ph));
        var g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 7);
        g.addColorStop(0, 'rgba(' + c + ',' + (a * 1.15).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(' + c + ',' + Math.min(0.85, a * 1.8).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible) frame(); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    resize();
    start();
    window.addEventListener('resize', function () { resize(); }, { passive: true });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    var hero = canvas.closest('.hero');
    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        visible ? start() : stop();
      }, { threshold: 0 }).observe(hero);
    }
  }

  /* ---------- tilt ---------- */
  function tilt() {
    if (reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var raf = null;
      el.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          var r = el.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5;
          var py = (e.clientY - r.top) / r.height - 0.5;
          var dir = lang === 'ar' ? -1 : 1;
          el.style.transform = 'perspective(1000px) rotateX(' + (-py * 3.2).toFixed(2) + 'deg) rotateY(' + (px * 3.6 * dir).toFixed(2) + 'deg) translateY(-4px)';
          raf = null;
        });
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- header, menu ---------- */
  function chrome() {
    var head = document.querySelector('.site-head');
    if (head) {
      var onScroll = function () { head.classList.toggle('is-stuck', window.scrollY > 6); };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    var btn = document.querySelector('[data-menu-toggle]');
    var nav = document.getElementById('site-nav');
    if (btn && nav) {
      btn.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }
      });
    }
    var themeBtn = document.querySelector('[data-theme-toggle]');
    if (themeBtn) themeBtn.addEventListener('click', function () {
      applyTheme(theme === 'dark' ? 'light' : 'dark');
      lsSet('pf-theme', theme);
    });
    // mark current page
    var here = (location.pathname.split('/').pop() || 'index.html');
    document.querySelectorAll('.nav a').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href === here || (here === 'index.html' && href === 'index.html')) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- reading progress bar ---------- */
  function readBar() {
    var bar = document.createElement('div');
    bar.className = 'read-bar';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var tick = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 8 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    };
    tick();
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
  }

  /* ---------- hero eyebrow roller ---------- */
  function heroRoll() {
    var view = document.querySelector('.hero-roll .roll-view');
    var list = view && view.querySelector('.roll-list');
    if (!list || !list.children.length) return;
    var items = Array.prototype.slice.call(list.children);
    if (items.length < 2) return;
    if (reduce) { items.slice(1).forEach(function (n) { n.style.display = 'none'; }); return; }

    // a copy of the first line goes at the end so the loop reads as a
    // continuous upward slide instead of a jump back to the top
    var clone = items[0].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    list.appendChild(clone);

    var idx = 0, timer = null, rowH = 0;
    function measure() { rowH = items[0].getBoundingClientRect().height; }
    function go(n, animate) {
      measure();
      list.style.transition = animate === false ? 'none' : '';
      list.style.transform = 'translateY(' + (-n * rowH).toFixed(1) + 'px)';
    }
    function next() {
      idx++;
      go(idx);
      if (idx === items.length) {
        setTimeout(function () { go(0, false); void list.offsetHeight; idx = 0; }, 640);
      }
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() { stop(); timer = setInterval(next, 3200); }
    measure(); go(0, false); start();
    window.addEventListener('resize', function () { go(idx, false); });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    view.addEventListener('pointerenter', stop);
    view.addEventListener('pointerleave', start);
  }

  /* ---------- soft scroll cue in the hero ---------- */
  function scrollCue() {
    var hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.scroll-cue')) return;
    var cue = document.createElement('span');
    cue.className = 'scroll-cue';
    cue.setAttribute('aria-hidden', 'true');
    hero.appendChild(cue);
    var sync = function () {
      var y = window.scrollY;
      cue.classList.toggle('is-on', y < 40);
      cue.classList.toggle('is-gone', y >= 40);
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
  }

  /* ---------- soft halo behind each portrait ---------- */
  function portraitHalo() {
    document.querySelectorAll('.portrait').forEach(function (p) {
      if (p.querySelector('.halo')) return;
      var h = document.createElement('span');
      h.className = 'halo';
      h.setAttribute('aria-hidden', 'true');
      p.insertBefore(h, p.firstChild);
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    applyLang(lang);
    observeReveals(document);
    startCounters(document);
    chrome();
    contactTools();
    tilt();
    readBar();
    heroRoll();
    scrollCue();
    portraitHalo();
    particles();
    cardPointer();
    chipPointer();
    var yr = document.getElementById('year');
    if (yr) yr.textContent = new Date().getFullYear();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* Lightbox for dashboard screenshots, the reviews toggle, and a reveal safety net. */
(function () {
  'use strict';

  /* ---- lightbox ----
     This script can load before the lightbox element is parsed, so the wiring
     waits for the DOM instead of giving up when the element is not there yet. */
  function initLightbox() {
    var lb = document.getElementById('lightbox');
    if (!lb || lb.dataset.wired) return;
    lb.dataset.wired = '1';
    var lbImg = lb.querySelector('img');
    var lbClose = lb.querySelector('.lb-close');
    var lastFocus = null;

    function open(src, alt) {
      lbImg.src = src;
      lbImg.alt = alt || '';
      lb.hidden = false;
      document.body.classList.add('lb-open');
      lastFocus = document.activeElement;
      if (lbClose) lbClose.focus();
    }
    function close() {
      if (lb.hidden) return;
      lb.hidden = true;
      lbImg.removeAttribute('src');
      document.body.classList.remove('lb-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    /* On phones the image is wider than the screen and is panned by dragging,
       so a drag that ends over the backdrop must not count as a close tap. */
    var downX = 0, downY = 0, dragged = false;
    document.addEventListener('pointerdown', function (e) {
      downX = e.clientX; downY = e.clientY; dragged = false;
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (Math.abs(e.clientX - downX) > 8 || Math.abs(e.clientY - downY) > 8) dragged = true;
    }, true);
    document.addEventListener('click', function (e) {
      var img = e.target.closest ? e.target.closest('.case-shot img, .case-hero-shot img, .fshot img') : null;
      /* On the projects list a card image is the way into the case study, so it
         navigates instead of opening the lightbox. */
      if (img && img.closest('[data-nozoom]')) img = null;
      if (img && !e.target.closest('.lightbox')) {
        e.preventDefault();
        var full = img.currentSrc || img.src;
        var file = full.split('/').pop().split('?')[0];
        var base = file.replace(/-(600|1200)\.webp$/i, '').replace(/\.(webp|jpe?g)$/i, '');
        var dir = full.replace(/[^/]*$/, '');
        if (dir.indexOf('/projects/webp/') === -1) dir += 'webp/';
        open(dir + base + '-1200.webp', img.alt);
        return;
      }
      if (e.target.closest && e.target.closest('.lb-close')) { close(); return; }
      if (e.target === lb && !dragged) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
    /* Mouse drag pans the enlarged phone view (touch pans natively). */
    var panning = false, lastX = 0, lastY = 0;
    lb.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || !e.target.closest || !e.target.closest('img')) return;
      panning = true; lastX = e.clientX; lastY = e.clientY; e.preventDefault();
    });
    lb.addEventListener('pointermove', function (e) {
      if (!panning) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      lb.scrollLeft -= dx;
      lb.scrollTop -= dy;
      e.preventDefault();
    });
    lb.addEventListener('pointerup', function () { panning = false; });
    lb.addEventListener('pointercancel', function () { panning = false; });

    lbImg.addEventListener('error', function () {
      if (lbImg.dataset.fallback) return;
      lbImg.dataset.fallback = '1';
      lbImg.src = lbImg.src.replace('/projects/webp/', '/projects/').replace(/-1200\.webp$/, '.jpg');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLightbox);
  else initLightbox();

  /* ---- reviews: read more per card ---- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.tmore-btn');
    if (!btn) return;
    var card = btn.closest('.tcard, .rcard');
    if (!card) return;
    var open = card.classList.toggle('is-expanded');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    var lang = document.documentElement.getAttribute('lang') || 'ar';
    var key = open ? 'testi.less' : 'testi.more';
    var entry = window.SITE_I18N && window.SITE_I18N[key];
    if (entry) btn.textContent = entry[lang] || entry.ar;
  });

  /* ---- request page: preselect a package from ?pkg= ---- */
  (function () {
    if (document.body.getAttribute('data-page') !== 'request') return;
    var m = /[?&]pkg=([123])\b/.exec(window.location.search);
    if (!m) return;
    var radio = document.getElementById('pkg-' + m[1]);
    if (!radio) return;
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
    if (window.pfQuote) window.pfQuote();
  })();

  /* ---- reviews: three on phones, then "show all" ---- */
  var grid = document.getElementById('review-host');
  var toggle = document.getElementById('reviews-toggle');
  if (grid && toggle) {
    toggle.addEventListener('click', function () {
      var open = grid.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      var key = open ? 'testi.less' : 'testi.more';
      var entry = window.SITE_I18N && window.SITE_I18N[key];
      var label = toggle.querySelector('[data-i18n]');
      if (entry && label) {
        var lang = document.documentElement.getAttribute('lang') || 'ar';
        label.textContent = entry[lang] || entry.ar;
      }
      if (!open) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ---- if the observer never fires, show everything ---- */
  setTimeout(function () {
    var hidden = document.querySelectorAll('.reveal:not(.in)');
    for (var i = 0; i < hidden.length; i++) hidden[i].classList.add('in');
  }, 2600);
})();

/* Case-study slots: an empty translation hides the whole field, heading included. */
(function () {
  'use strict';
  window.pfSyncCaseFields = function () {
    var fields = document.querySelectorAll('[data-case-field]');
    for (var i = 0; i < fields.length; i++) {
      var text = fields[i].querySelector('p[data-i18n], li[data-i18n], span[data-i18n]');
      var value = text ? (text.textContent || '').trim() : '';
      fields[i].hidden = value === '';
    }
  };
  window.pfSyncCaseFields();
})();

/* Package and add-ons selector: one package, any add-ons, a live total, and the
   WhatsApp message rebuilt from whatever is chosen right now. */
(function () {
  'use strict';
  var box = document.getElementById('quote');
  if (!box) return;

  var radios = document.querySelectorAll('input[name="pkg"]');
  var checks = document.querySelectorAll('input[name="addon"]');
  var outPkg = document.getElementById('q-pkg');
  var outAdd = document.getElementById('q-addons');
  var outTotal = document.getElementById('q-total');
  var outSave = document.getElementById('q-save');
  var wa = document.getElementById('q-wa');
  if (!radios.length || !outPkg || !outTotal) return;

  function lang() {
    return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ar';
  }
  function s(key) {
    var e = window.SITE_I18N && window.SITE_I18N[key];
    if (!e) return '';
    return String(e[lang()] || e.ar).replace(/[\u2068\u2069]/g, '');
  }
  function money(n) { return '$' + n; }
  function fill(tpl, map) {
    return tpl.replace(/\{(\w+)\}/g, function (m, k) {
      return map[k] !== undefined ? map[k] : m;
    });
  }
  function text(el) {
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function update() {
    var pkg = document.querySelector('input[name="pkg"]:checked');
    if (!pkg) return;
    var card = pkg.closest('.tier');
    var name = pkg.getAttribute('data-name') || text(card && card.querySelector('h2'));
    var price = parseInt(pkg.getAttribute('data-price'), 10) || 0;
    var was = parseInt(pkg.getAttribute('data-was'), 10) || 0;

    var chosen = [];
    var total = price;
    Array.prototype.forEach.call(checks, function (c) {
      if (!c.checked) return;
      var row = c.closest('.addon');
      var p = parseInt(c.getAttribute('data-price'), 10) || 0;
      chosen.push({ name: text(row && row.querySelector('.addon-body b')), price: p });
      total += p;
    });

    outPkg.textContent = name;
    outAdd.textContent = chosen.length
      ? chosen.map(function (a) { return a.name + ' (' + money(a.price) + ')'; }).join(s('q.sep'))
      : s('q.none');
    outTotal.textContent = money(total);
    if (outSave) {
      outSave.textContent = was > price ? fill(s('q.save'), { amount: money(was - price) }) : '';
    }

    if (wa) {
      var list = chosen.length
        ? fill(s('q.msgAddons'), {
            list: chosen.map(function (a) { return a.name + ' (+' + money(a.price) + ')'; }).join(s('q.sep'))
          })
        : s('q.msgNone');
      var msg = [
        fill(s('q.msgIntro'), { pkg: name, price: money(price) }),
        list,
        fill(s('q.msgTotal'), { total: money(total) }),
        s('q.msgFields')
      ].join('\n');
      wa.setAttribute('href', 'https://wa.me/' + wa.getAttribute('data-wa-quote') +
        '?text=' + encodeURIComponent(msg));
    }
  }

  /* The language switch is a link to the other page, so the choice is kept in
     localStorage and restored there; without it, tapping EN would quietly reset
     the total to the default package. */
  var KEY = 'pf-quote';
  function remember() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({
        pkg: (document.querySelector('input[name="pkg"]:checked') || {}).value || '',
        addons: Array.prototype.filter.call(checks, function (c) { return c.checked; })
          .map(function (c) { return c.value; })
      }));
    } catch (e) { /* storage blocked */ }
  }
  function restore() {
    var saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    if (!saved) return;
    Array.prototype.forEach.call(radios, function (r) { if (r.value === saved.pkg) r.checked = true; });
    Array.prototype.forEach.call(checks, function (c) {
      c.checked = (saved.addons || []).indexOf(c.value) > -1;
    });
  }
  function change() { update(); remember(); }

  /* choosing on the card itself: the radio inside the card is the choice, and
     the page then takes the reader to the add-ons right under the cards */
  var addonSec = document.getElementById('addons');
  Array.prototype.forEach.call(document.querySelectorAll('[data-choose]'), function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.pkg');
      var radio = card && card.querySelector('input[name="pkg"]');
      if (!radio) return;
      radio.checked = true;
      change();
      Array.prototype.forEach.call(document.querySelectorAll('.pkg'), function (c) {
        c.classList.toggle('is-chosen', c === card);
      });
      if (addonSec) {
        var y = addonSec.getBoundingClientRect().top + window.pageYOffset - 12;
        window.scrollTo({ top: y, behavior: 'smooth' });
        addonSec.classList.add('is-called');
        setTimeout(function () { addonSec.classList.remove('is-called'); }, 2200);
      }
    });
  });

  Array.prototype.forEach.call(radios, function (r) { r.addEventListener('change', change); });
  Array.prototype.forEach.call(checks, function (c) { c.addEventListener('change', change); });
  window.pfQuote = update;
  restore();
  update();
})();

/* Analytics: which contact route people actually use (cookieless, GoatCounter events). */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var name = '';
    if (href.indexOf('wa.me') > -1) name = 'whatsapp-click';
    else if (href.indexOf('mailto:') === 0) name = 'email-click';
    else if (href.indexOf('linkedin.com') > -1) name = 'linkedin-click';
    if (!name) return;
    try {
      if (window.goatcounter && window.goatcounter.count) {
        window.goatcounter.count({ path: name, title: name, event: true });
      }
    } catch (err) { /* analytics must never break a click */ }
  }, true);
})();

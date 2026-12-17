/* the «ابدأ مشروعك» page: print button, the phone bar, and the two things a
   shared link can carry: ?pkg= to point at a package and ?ref= to say where
   the message came from. */
(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);

  /* 1. a shared link can preselect a package */
  var pkg = (params.get('pkg') || '').toLowerCase();
  if (pkg) {
    var card = document.querySelector('.pkg[data-pkg="' + pkg.replace(/[^a-z0-9-]/g, '') + '"]');
    if (card) {
      card.classList.add('is-picked');
      var go = card.querySelector('[data-pick]');
      if (go) go.textContent = go.getAttribute('data-picked') || go.textContent;
    }
  }

  /* 2. and it can say which page sent the visitor */
  var ref = params.get('ref');
  if (ref) {
    var clean = ref.replace(/[^a-zA-Z0-9\u0600-\u06FF _-]/g, '').slice(0, 40).trim();
    if (clean) {
      document.querySelectorAll('a[href*="wa.me"]').forEach(function (a) {
        var url = new URL(a.getAttribute('href'));
        var text = url.searchParams.get('text') || '';
        url.searchParams.set('text', (text ? text + ' ' : '') + '(' + clean + ')');
        a.setAttribute('href', url.toString());
      });
    }
  }

  /* 3. print */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-print]') : null;
    if (b) { window.print(); }
  });

  /* 4. the phone bar appears after a little scrolling */
  var bar = document.getElementById('mobar');
  if (bar) {
    var on = false;
    var check = function () {
      var want = window.scrollY > 400;
      if (want !== on) { on = want; bar.classList.toggle('is-on', want); }
    };
    window.addEventListener('scroll', check, { passive: true });
    check();
  }
})();

/* the works page: show the cards that match the chosen tool and sector, and keep
   the choice in the address so a filtered list can be sent to a client */
(function () {
  'use strict';
  var bar = document.getElementById('works-filter');
  var grid = document.querySelector('.fgrid');
  if (!bar || !grid) return;

  var cards = [].slice.call(grid.querySelectorAll('.fcard'));
  var state = { tool: 'all', sector: 'all' };
  var params = new URLSearchParams(window.location.search);

  function readURL() {
    var t = (params.get('tool') || 'all').toLowerCase();
    var s = (params.get('sector') || 'all').toLowerCase();
    state.tool = t;
    state.sector = s;
  }

  function apply() {
    var shown = 0;
    cards.forEach(function (card) {
      var okTool = state.tool === 'all' || card.getAttribute('data-tool') === state.tool;
      var okSector = state.sector === 'all' || card.getAttribute('data-sector') === state.sector;
      var ok = okTool && okSector;
      card.hidden = !ok;
      if (ok) shown++;
    });
    bar.querySelectorAll('button').forEach(function (b) {
      var kind = b.getAttribute('data-filter');
      var value = b.getAttribute('data-value');
      b.setAttribute('aria-pressed', state[kind] === value ? 'true' : 'false');
    });
    var empty = document.getElementById('works-empty');
    if (empty) empty.hidden = shown !== 0;
  }

  function writeURL() {
    var p = new URLSearchParams(window.location.search);
    ['tool', 'sector'].forEach(function (k) {
      if (state[k] && state[k] !== 'all') p.set(k, state[k]);
      else p.delete(k);
    });
    var q = p.toString();
    history.replaceState(null, '', q ? '?' + q : window.location.pathname);
  }

  bar.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-filter]') : null;
    if (!b) return;
    var kind = b.getAttribute('data-filter');
    var value = b.getAttribute('data-value');
    /* a second press on the chosen filter clears it */
    state[kind] = state[kind] === value && value !== 'all' ? 'all' : value;
    apply();
    writeURL();
  });

  readURL();
  apply();
})();

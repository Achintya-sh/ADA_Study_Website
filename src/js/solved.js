/* ===== Solved questions: "Got it" ticks (localStorage ada-solved) =====
   A tick that carries data-lad="<Ladder key>" has no copy of its own: it reads and writes the Ladder's
   own store (ada-ladder-v2), so ticking a question here ticks the same or nearest problem on the Ladder
   and the other way round. Ticks without data-lad (families, questions with no Ladder problem) stay in ada-solved. */
(function () {
  var K = 'ada-solved', LK = 'ada-ladder-v2';
  function load() { try { var a = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }
  function loadLad() { try { var o = JSON.parse(localStorage.getItem(LK) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function saveLad(o) {
    try { localStorage.setItem(LK, JSON.stringify(o)); } catch (e) {}
    try { window.dispatchEvent(new Event('ada-ladder-change')); } catch (e) {}
  }
  function progress() {
    document.querySelectorAll('.sq-prog').forEach(function (p) {
      var sec = p.closest('section');
      if (!sec) return;
      var boxes = sec.querySelectorAll('input[data-sq]:not([data-lc])'), c = 0;
      boxes.forEach(function (b) { if (b.checked) c++; });
      p.textContent = c + ' of ' + boxes.length + ' marked "Got it"';
    });
  }
  function syncLad() {
    var l = loadLad();
    document.querySelectorAll('input[data-lad]').forEach(function (b) { b.checked = !!l[b.getAttribute('data-lad')]; });
    progress();
  }
  function init(root) {
    root = root || document;
    var done = new Set(load()), lad = loadLad(), moved = false;
    root.querySelectorAll('input[data-sq]').forEach(function (cb) {
      var id = cb.getAttribute('data-sq'), key = cb.getAttribute('data-lad'), head = cb.closest('.sq-head'), art = head ? head.closest('.sq') : null;
      if (key) {
        /* a tick saved before the link existed moves over to the Ladder */
        if (done.has(id)) { if (!lad[key]) lad[key] = Date.now(); done.delete(id); moved = true; }
        cb.checked = !!lad[key];
      } else {
        cb.checked = done.has(id);
      }
      if (art) art.classList.toggle('done', cb.checked);
      cb.addEventListener('change', function () {
        if (key) {
          var l = loadLad();
          if (cb.checked) { if (!l[key]) l[key] = Date.now(); } else delete l[key];
          saveLad(l);
          syncLad();
        } else {
          var s = new Set(load());
          if (cb.checked) s.add(id); else s.delete(id);
          save(Array.from(s));
        }
        if (art) art.classList.toggle('done', cb.checked);
        progress();
      });
    });
    if (moved) { save(Array.from(done)); saveLad(lad); }
    progress();
  }
  window.__sqInit = init;

  /* ===== Infinite scroll through stops 19-23: when the bottom of a stop nears the viewport, the next stop is fetched and appended ===== */
  var ORDER = ['ch19', 'ch20', 'ch21', 'ch22', 'ch23', 'ch24', 'ch25', 'ch26'];
  var NAMES = { ch20: ['20', 'Solved: sorting, trees and heaps'], ch21: ['21', 'Solved: backtracking'], ch22: ['22', 'Solved: graphs'], ch23: ['23', 'Solved: dynamic programming and leftovers'], ch24: ['24', 'Solved: greedy'], ch25: ['25', 'Solved: 1D DP, knapsack and the rest'], ch26: ['26', 'Must-do: questions you should be able to solve'] };
  function scrollInit() {
    var m = location.pathname.match(/\/(ch(?:19|2[0-6]))\.html$/);
    var stage = document.getElementById('activeStopStage');
    if (!m || !stage || !('IntersectionObserver' in window)) return;
    var pager = stage.querySelector('.stop-pager');
    var last = m[1], loading = false, titles = {};
    var sentinel = document.createElement('div');
    sentinel.id = 'sqSentinel'; sentinel.setAttribute('aria-hidden', 'true'); sentinel.style.height = '1px';
    if (pager) stage.insertBefore(sentinel, pager); else stage.appendChild(sentinel);
    function sidebarActive(id) {
      var nav = document.getElementById('navLines');
      if (!nav) return;
      var cur = nav.querySelector('a.active');
      var nxt = Array.prototype.find.call(nav.querySelectorAll('a'), function (a) { return (a.getAttribute('href') || '').endsWith(id + '.html'); });
      if (cur && nxt && cur !== nxt) { cur.classList.remove('active'); nxt.classList.add('active'); }
    }
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        if (titles[id]) document.title = titles[id];
        try { history.replaceState(null, '', id + '.html'); } catch (_) {}
        sidebarActive(id);
      });
    }, { rootMargin: '0px 0px -75% 0px' });
    var first = stage.querySelector('section.topic[id="' + last + '"]');
    if (first) { titles[last] = document.title; seen.observe(first); }
    function setPager() {
      if (!pager) return;
      var nextLink = pager.querySelectorAll('a')[1];
      var i = ORDER.indexOf(last);
      if (!nextLink) return;
      if (i >= ORDER.length - 1) { nextLink.style.display = 'none'; return; }
      nextLink.setAttribute('href', ORDER[i + 1] + '.html');
      var nm = NAMES[ORDER[i + 1]];
      var dir = nextLink.querySelector('.sp-dir'), name = nextLink.querySelector('.sp-name');
      if (dir) dir.textContent = 'Next Stop [' + nm[0] + '] \u2192';
      if (name) name.textContent = nm[1];
    }
    function loadNext() {
      var i = ORDER.indexOf(last);
      if (loading || i < 0 || i >= ORDER.length - 1) return;
      loading = true;
      var id = ORDER[i + 1];
      fetch(id + '.html').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
        var doc = new DOMParser().parseFromString(t, 'text/html');
        var sec = doc.querySelector('#activeStopStage section.topic[id="' + id + '"]');
        if (!sec || sec.textContent.length < 200) throw new Error('empty');
        var node = document.importNode(sec, true);
        node.classList.add('sq-appended');
        stage.insertBefore(node, sentinel);
        titles[id] = doc.title;
        if (typeof mountCode === 'function') mountCode();
        init(node);
        progress();
        seen.observe(node);
        last = id; setPager(); loading = false;
        if (last === ORDER[ORDER.length - 1]) io.disconnect();
      }).catch(function () { loading = false; });
    }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) loadNext(); }, { rootMargin: '900px 0px' });
    io.observe(sentinel);
    setPager();
  }
  function openTarget() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (!id) return;
    var el = document.getElementById(id);
    var d = el && el.querySelector && el.querySelector('details');
    if (d) d.open = true;
  }
  window.addEventListener('hashchange', openTarget);
  function boot() {
    init(); scrollInit(); openTarget();
    window.addEventListener('ada-ladder-change', syncLad);
    window.addEventListener('ada-store-imported', syncLad);
    window.addEventListener('storage', function (e) { if (e.key === LK || e.key === null) syncLad(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

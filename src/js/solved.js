/* ===== Solved questions: "Got it" ticks (localStorage ada-solved) ===== */
(function () {
  var K = 'ada-solved';
  function load() { try { var a = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }
  function progress() {
    document.querySelectorAll('.sq-prog').forEach(function (p) {
      var sec = p.closest('section');
      if (!sec) return;
      var boxes = sec.querySelectorAll('input[data-sq]'), c = 0;
      boxes.forEach(function (b) { if (b.checked) c++; });
      p.textContent = c + ' of ' + boxes.length + ' marked "Got it"';
    });
  }
  function init() {
    var done = new Set(load());
    document.querySelectorAll('input[data-sq]').forEach(function (cb) {
      var id = cb.getAttribute('data-sq'), art = cb.closest('.sq');
      cb.checked = done.has(id);
      if (art) art.classList.toggle('done', cb.checked);
      cb.addEventListener('change', function () {
        var s = new Set(load());
        if (cb.checked) s.add(id); else s.delete(id);
        save(Array.from(s));
        if (art) art.classList.toggle('done', cb.checked);
        progress();
      });
    });
    progress();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

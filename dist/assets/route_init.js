/* Route init for the multi-page shell. Loaded with defer, after the runtime-N.js scripts and before
   store.js / site_shell.js (the order matters, see build_site.py render_route_page).

   It replaces the inline script that used to run right after focus_mode.js:
   1. now: mark the active Study map link, so site_shell.js (which initialises as soon as it runs under
      defer) finds it when it restores the map's scroll position;
   2. at DOMContentLoaded (after every deferred script has run): rewrite the map's "#chN" hrefs into real
      page links, which needs window.ADASiteShell. */
(function () {
  'use strict';
  var body = document.body;
  if (!body) return;
  var ds = body.dataset || {};
  var ctx = ds.pageKind || 'root';
  var activeId = ds.activeRoute || 'hub';

  function mapLinks() { return document.querySelectorAll('#navLines a[href^="#"]'); }

  Array.prototype.forEach.call(mapLinks(), function (a) {
    if (a.getAttribute('href') === '#' + activeId) a.classList.add('active');
    else a.classList.remove('active');
  });

  function finish() {
    var shell = window.ADASiteShell;
    if (!shell) return;
    if (shell.resolveInternalHref) {
      Array.prototype.forEach.call(mapLinks(), function (a) {
        a.setAttribute('href', shell.resolveInternalHref(a.getAttribute('href'), ctx));
      });
    }
    if (shell.prepareStudyMapRail) shell.prepareStudyMapRail();
  }

  if (document.readyState === 'complete') finish();
  else document.addEventListener('DOMContentLoaded', finish);
})();

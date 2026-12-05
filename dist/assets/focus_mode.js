/* ===== ADAFocus: Focus mode, reading settings, Vivid+ feedback, line focus and read aloud ===== */
(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var STORE_KEY = 'ada-focus';
  var STREAK_KEY = 'ada-fm-streak';

  var DEFAULTS = {
    on: false,
    accent: 'vivid',
    palette: 'focus',
    sound: false,
    motion: 'system',
    font: 'default',
    size: 'default',
    spacing: 'normal',
    measure: 'default',
    lineFocus: false,
    rate: 1
  };

  var ENUMS = {
    accent: ['calm', 'vivid'],
    palette: ['focus', 'site'],
    motion: ['system', 'reduce'],
    font: ['default', 'lexend', 'plex', 'system'],
    size: ['default', '18', '20', '22'],
    spacing: ['normal', 'wide'],
    measure: ['default', '64']
  };
  var BOOLS = ['on', 'sound', 'lineFocus'];
  var RATES = [0.9, 1, 1.15, 1.3];

  var FONT_URLS = {
    lexend: 'https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&display=swap',
    plex: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:ital,wght@0,400;0,600;0,700;1,400&display=swap'
  };

  var READ_KEYS = ['font', 'size', 'spacing', 'measure', 'lineFocus', 'rate'];

  var SPARK_COUNTS = { s: 10, m: 18, l: 32 };
  var STREAK_MILESTONES = { 3: 1, 6: 1, 10: 1 };

  /* ---------- small helpers ---------- */

  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function now() {
    return (window.performance && typeof window.performance.now === 'function') ? window.performance.now() : Date.now();
  }

  function byId(id) { return document.getElementById ? document.getElementById(id) : null; }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!hasOwn(attrs, k)) continue;
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'text') n.textContent = v;
        else if (k === 'className') n.className = v;
        else n.setAttribute(k, v === true ? '' : String(v));
      }
    }
    if (children) {
      for (var i = 0; i < children.length; i++) {
        var c = children[i];
        if (c === null || c === undefined) continue;
        n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      }
    }
    return n;
  }

  function closest(node, sel) {
    if (!node) return null;
    if (node.nodeType !== 1) node = node.parentElement || node.parentNode;
    if (!node || node.nodeType !== 1 || typeof node.closest !== 'function') return null;
    try { return node.closest(sel); } catch (_) { return null; }
  }

  function hasClass(node, c) {
    return !!(node && node.classList && node.classList.contains(c));
  }

  function mq(query) {
    try {
      return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
    } catch (_) { return false; }
  }

  function canAnimate(node) {
    return !!(node && typeof node.animate === 'function');
  }

  function cssVar(name, fallback) {
    try {
      if (typeof window.getComputedStyle !== 'function') return fallback;
      var v = window.getComputedStyle(document.documentElement).getPropertyValue(name);
      v = v ? String(v).trim() : '';
      return v || fallback;
    } catch (_) { return fallback; }
  }

  /* ---------- state and storage ---------- */

  function sanitize(obj) {
    var src = (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {};
    var out = {};
    var k;
    for (k in DEFAULTS) {
      if (hasOwn(DEFAULTS, k)) out[k] = DEFAULTS[k];
    }
    BOOLS.forEach(function (b) {
      if (typeof src[b] === 'boolean') out[b] = src[b];
    });
    for (k in ENUMS) {
      if (!hasOwn(ENUMS, k)) continue;
      var v = src[k];
      if (typeof v === 'number') v = String(v);
      if (typeof v === 'string' && ENUMS[k].indexOf(v) !== -1) out[k] = v;
    }
    var r = src.rate;
    if (typeof r === 'string' && r.trim() !== '') r = Number(r);
    if (typeof r === 'number' && RATES.indexOf(r) !== -1) out.rate = r;
    return out;
  }

  function loadState() {
    try {
      if (!window.localStorage) return sanitize(null);
      var raw = window.localStorage.getItem(STORE_KEY);
      return sanitize(raw ? JSON.parse(raw) : null);
    } catch (_) { return sanitize(null); }
  }

  function saveState() {
    try {
      if (window.localStorage) window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function loadStreak() {
    try {
      if (!window.sessionStorage) return 0;
      var n = parseInt(window.sessionStorage.getItem(STREAK_KEY), 10);
      return isFinite(n) && n > 0 ? n : 0;
    } catch (_) { return 0; }
  }

  function saveStreak() {
    try {
      if (window.sessionStorage) window.sessionStorage.setItem(STREAK_KEY, String(streak));
    } catch (_) {}
  }

  var state = loadState();
  var streak = loadStreak();
  var hueOffset = 0;

  function copyState() {
    var o = {};
    for (var k in state) if (hasOwn(state, k)) o[k] = state[k];
    return o;
  }

  function vividActive() { return state.on === true && state.accent === 'vivid'; }

  function reduced() {
    return state.motion === 'reduce' || mq('(prefers-reduced-motion: reduce)');
  }

  /* ---------- <html> attributes and font link ---------- */

  function setAttr(node, k, v) {
    if (!node || typeof node.setAttribute !== 'function') return;
    if (v === null || v === undefined) {
      if (typeof node.removeAttribute === 'function') node.removeAttribute(k);
    } else {
      node.setAttribute(k, String(v));
    }
  }

  function applyHtmlAttrs() {
    var root = document.documentElement;
    if (!root) return;
    setAttr(root, 'data-focus', state.on ? '1' : null);
    setAttr(root, 'data-focus-accent', state.accent);
    setAttr(root, 'data-focus-palette', state.palette === 'site' ? 'site' : null);
    setAttr(root, 'data-read-font', state.font === 'default' ? null : state.font);
    setAttr(root, 'data-read-size', state.size === 'default' ? null : state.size);
    setAttr(root, 'data-read-spacing', state.spacing === 'wide' ? 'wide' : null);
    setAttr(root, 'data-read-measure', state.measure === '64' ? '64' : null);
    setAttr(root, 'data-fm-motion', state.motion === 'reduce' ? 'reduce' : null);
  }

  function applyFontLink() {
    var link = byId('fmFontLink');
    var url = FONT_URLS[state.font];
    if (!url) {
      if (link && link.parentNode) link.parentNode.removeChild(link);
      return;
    }
    if (!link) {
      var head = document.head || (document.getElementsByTagName ? document.getElementsByTagName('head')[0] : null);
      if (!head) return;
      link = document.createElement('link');
      link.id = 'fmFontLink';
      link.rel = 'stylesheet';
      link.href = url;
      head.appendChild(link);
    } else if (link.getAttribute('href') !== url) {
      link.setAttribute('href', url);
    }
  }

  /* ---------- DOM references (filled in init) ---------- */

  var ui = {
    btn: null, panel: null, onSwitch: null, seg: [], sound: null, motion: null,
    font: null, size: null, spacing: null, measure: null, line: null, rate: null,
    readBtn: null, rateField: null, fx: null, live: null, band: null, readBar: null,
    readPause: null, streak: null
  };
  var ready = false;

  function apply() {
    applyHtmlAttrs();
    applyFontLink();
    if (!ready) return;
    if (ui.btn && ui.btn.classList) ui.btn.classList.toggle('is-on', !!state.on);
    syncPanel();
    renderStreak(false);
    if (!state.lineFocus) hideBand();
  }

  function setState(patch) {
    var merged = copyState();
    if (patch && typeof patch === 'object') {
      for (var k in patch) if (hasOwn(patch, k)) merged[k] = patch[k];
    }
    state = sanitize(merged);
    saveState();
    apply();
    return copyState();
  }

  function toggle() {
    setState({ on: !state.on });
    return state.on;
  }

  /* ---------- effects layer, live region, toasts ---------- */

  function ensureFx() {
    if (!ui.fx) {
      ui.fx = byId('fmFx');
      if (!ui.fx && document.body) {
        ui.fx = el('div', { id: 'fmFx', 'aria-hidden': 'true' });
        document.body.appendChild(ui.fx);
      }
    }
    if (!ui.live) {
      ui.live = byId('fmLive');
      if (!ui.live && document.body) {
        ui.live = el('div', { id: 'fmLive', 'aria-live': 'polite', role: 'status' });
        document.body.appendChild(ui.live);
      }
    }
    return ui.fx;
  }

  var currentToast = null;
  var toastTimer = null;

  function announce(text) {
    ensureFx();
    if (!ui.live) return;
    ui.live.textContent = '';
    setTimeout(function () { if (ui.live) ui.live.textContent = text; }, 30);
  }

  function toast(text) {
    var fx = ensureFx();
    announce(text);
    if (!fx) return;
    if (currentToast && currentToast.parentNode) currentToast.parentNode.removeChild(currentToast);
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    var t = el('div', { className: 'fm-toast', text: text });
    fx.appendChild(t);
    currentToast = t;
    var cleanup = function () {
      if (t.parentNode) t.parentNode.removeChild(t);
      if (currentToast === t) currentToast = null;
    };
    if (canAnimate(t)) {
      var frames = reduced()
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [
          { opacity: 0, translate: '0 -8px' },
          { opacity: 1, translate: '0 0', offset: 0.12 },
          { opacity: 1, translate: '0 0', offset: 0.8 },
          { opacity: 0, translate: '0 -4px' }
        ];
      try {
        var a = t.animate(frames, { duration: 1600, easing: 'ease-out', fill: 'forwards' });
        a.onfinish = cleanup;
      } catch (_) {}
    }
    toastTimer = setTimeout(cleanup, 1700);
  }

  /* ---------- sound ---------- */

  var audioCtx = null;

  function getAudio() {
    if (audioCtx) return audioCtx;
    try {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    } catch (_) { audioCtx = null; }
    return audioCtx;
  }

  function tone(freq, durMs, gainVal, type, delayMs) {
    try {
      var ctx = getAudio();
      if (!ctx) return;
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
      var t0 = ctx.currentTime + (delayMs || 0) / 1000;
      var dur = durMs / 1000;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.01, dur / 4));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (_) {}
  }

  /* ---------- streak chip ---------- */

  function renderStreak(pop) {
    var chip = ui.streak || byId('fmStreak');
    ui.streak = chip;
    if (!chip) return;
    var show = vividActive() && streak > 0;
    if (!show) {
      chip.hidden = true;
      return;
    }
    chip.textContent = '×' + streak;
    chip.setAttribute('data-tier', streak >= 6 ? '3' : streak >= 3 ? '2' : '1');
    chip.hidden = false;
    if (pop && !reduced() && canAnimate(chip)) {
      try {
        chip.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' });
      } catch (_) {}
    }
  }

  /* ---------- Vivid+ feedback engine ---------- */

  function centreOf(node) {
    if (!node || typeof node.getBoundingClientRect !== 'function') return null;
    var r = node.getBoundingClientRect();
    if (!r || (r.width === 0 && r.height === 0)) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function sparkColours() {
    var fallbacks = ['#0e7490', '#6d28d9', '#c2410c', '#15803d', '#d97706'];
    var out = [];
    for (var i = 0; i < 5; i++) out.push(cssVar('--fm-spark-' + (i + 1), fallbacks[i]));
    return out;
  }

  function burst(node, size) {
    var fx = ensureFx();
    var c = centreOf(node);
    if (!fx || !c) return;
    var count = SPARK_COUNTS[size] || SPARK_COUNTS.s;
    var cols = sparkColours();
    for (var i = 0; i < count; i++) {
      var s = el('span', { className: 'fm-spark' });
      s.style.left = (c.x - 3.5) + 'px';
      s.style.top = (c.y - 3.5) + 'px';
      s.style.background = cols[(hueOffset + i) % cols.length];
      fx.appendChild(s);
      if (!canAnimate(s)) {
        if (s.parentNode) s.parentNode.removeChild(s);
        continue;
      }
      var ang = Math.random() * Math.PI * 2;
      var dist = 22 + Math.random() * 48;
      var dx = Math.cos(ang) * dist;
      var dy = Math.sin(ang) * dist;
      var dur = 420 + Math.random() * 180;
      (function (sp) {
        var remove = function () { if (sp.parentNode) sp.parentNode.removeChild(sp); };
        try {
          var a = sp.animate([
            { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
            { transform: 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px) scale(0.3)', opacity: 0 }
          ], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
          a.onfinish = remove;
        } catch (_) { remove(); }
        setTimeout(remove, 650);
      })(s);
    }
  }

  function ringFlash(node, colourVar, fallback) {
    if (!canAnimate(node)) return;
    var col = cssVar(colourVar, fallback);
    try {
      node.animate([
        { boxShadow: '0 0 0 3px ' + col },
        { boxShadow: '0 0 0 3px rgba(0, 0, 0, 0)' }
      ], { duration: 600, easing: 'ease-out' });
    } catch (_) {}
  }

  function reward(target, opts) {
    if (!vividActive()) return;
    opts = opts || {};
    var size = (opts.size === 'm' || opts.size === 'l') ? opts.size : 's';
    var toastText = typeof opts.toast === 'string' && opts.toast ? opts.toast : '';
    var useStreak = opts.streak !== false;
    var red = reduced();

    if (useStreak) {
      streak++;
      saveStreak();
      renderStreak(true);
      if (STREAK_MILESTONES[streak] && !toastText) toastText = 'Streak ×' + streak;
    }
    if (toastText) hueOffset = (hueOffset + 1) % 5;

    if (target) {
      if (!red) {
        if (canAnimate(target)) {
          try {
            target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 170, easing: 'ease-out' });
          } catch (_) {}
        }
        burst(target, size);
      } else {
        ringFlash(target, '--fm-ok-solid', '#15803d');
      }
    }

    if (state.sound) {
      tone(520 * Math.pow(1.06, Math.min(streak, 10)), 90, 0.06, 'sine', 0);
      if (size === 'l' || toastText) tone(880, 200, 0.06, 'sine', 120);
    }

    if (toastText) toast(toastText);
  }

  function miss(target) {
    if (!vividActive()) return;
    streak = 0;
    saveStreak();
    renderStreak(false);
    if (target) {
      if (!reduced()) {
        if (canAnimate(target)) {
          try {
            target.animate([
              { transform: 'translateX(0)' },
              { transform: 'translateX(-6px)' },
              { transform: 'translateX(6px)' },
              { transform: 'translateX(-4px)' },
              { transform: 'translateX(0)' }
            ], { duration: 240, easing: 'ease-in-out' });
          } catch (_) {}
        }
      } else {
        ringFlash(target, '--fm-bad', '#b42318');
      }
    }
    if (state.sound) tone(200, 120, 0.04, 'triangle', 0);
  }

  /* ---------- hooks ---------- */

  function onQuizClick(e) {
    var opt = closest(e.target, '.q .opt');
    if (!opt) return;
    // Runtime quizzes (questionEl) mark the clicked wrong option "wrong" and the
    // correct one "right"; the legacy builder used "no"/"ok".
    if (hasClass(opt, 'wrong') || hasClass(opt, 'no')) miss(opt);
    else if (hasClass(opt, 'right') || hasClass(opt, 'ok')) reward(opt, { size: 's' });
    else return;
    var q = closest(opt, '.q');
    var box = closest(opt, '.quiz, #drill') || (q && q.parentNode);
    if (!box || !box.querySelectorAll) return;
    var qs = box.querySelectorAll('.q');
    if (!qs.length) return;
    for (var i = 0; i < qs.length; i++) {
      var opts = qs[i].querySelectorAll('.opt');
      var any = hasClass(qs[i], 'answered');
      for (var j = 0; !any && j < opts.length; j++) { if (opts[j].disabled) any = true; }
      if (!any) { box.__fmQuizDone = null; return; } // unfinished or reset: allow a fresh celebration
    }
    // Guard: one celebration per completed set (a new drill set has new .q nodes).
    if (box.__fmQuizDone === qs[0]) return;
    box.__fmQuizDone = qs[0];
    var sc = box.querySelector('.qscore, .score');
    var scoreText = sc ? String(sc.textContent || '').trim() : '';
    var head = box.querySelector('.qhead strong, h4') || box;
    reward(head, { size: 'l', toast: scoreText ? 'Quiz done · ' + scoreText : 'Quiz done', streak: false });
  }

  function onDoneClick(e) {
    var b = closest(e.target, '.done-btn');
    if (!b) return;
    setTimeout(function () {
      if (hasClass(b, 'on')) reward(b, { size: 'l', toast: 'Stop understood', streak: false });
    }, 0);
  }

  function onGotItClick(e) {
    var b = closest(e.target, 'button');
    if (!b || !closest(b, '.lab')) return;
    if (String(b.textContent || '').trim() !== 'Got it') return;
    // A finished deck shows "Cards left 0": the click does nothing, so no reward.
    var lab = closest(b, '.lab');
    var left = /Cards left\s*(\d+)/.exec(String((lab && lab.textContent) || ''));
    if (left && left[1] === '0') return;
    reward(b, { size: 's' });
  }

  var lastLab = null; // { lab, t }

  function noteLabInteraction(e) {
    var lab = closest(e.target, '.lab');
    if (lab) lastLab = { lab: lab, t: now() };
  }

  function onCapGood(cap) {
    var lab = closest(cap, '.lab');
    if (!lab || !lastLab || lastLab.lab !== lab) return;
    if (now() - lastLab.t > 2000) return;
    // Deferred one task so a walkthrough-done reward (microtask) for the same lab wins.
    setTimeout(function () {
      if (!hasClass(cap, 'good')) return;
      var t = now();
      if (lab.__fmLastReward && t - lab.__fmLastReward < 700) return;
      lab.__fmLastReward = t;
      reward(cap, { size: 'm' });
    }, 0);
  }

  function onClassMutations(records) {
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      var t = r.target;
      if (!hasClass(t, 'cap') || !hasClass(t, 'good')) continue;
      var old = r.oldValue || '';
      if (/(^|\s)good(\s|$)/.test(old) && /(^|\s)cap(\s|$)/.test(old)) continue; // already good
      onCapGood(t);
    }
  }

  /* ----- steppers ----- */

  var POS_RE = /Step\s+(\d+)\s*\/\s*(\d+)/;
  var posObserver = null;

  function attachTrack(stp) {
    if (!stp || stp.__fmTrack) return;
    var track = stp.nextElementSibling;
    if (!hasClass(track, 'fm-steptrack')) {
      track = el('div', { className: 'fm-steptrack', 'aria-hidden': 'true' }, [el('i')]);
      if (!stp.parentNode) return;
      stp.parentNode.insertBefore(track, stp.nextSibling);
    }
    stp.__fmTrack = track;
    stp.__fmLast = '';
    var pos = stp.querySelector('span.pos');
    if (pos && posObserver) {
      try { posObserver.observe(pos, { characterData: true, childList: true, subtree: true }); } catch (_) {}
    }
    updateTrack(stp);
  }

  function updateTrack(stp) {
    var track = stp && stp.__fmTrack;
    if (!track) return;
    var pos = stp.querySelector('span.pos');
    var txt = pos ? String(pos.textContent || '') : '';
    var m = POS_RE.exec(txt);
    if (!m) return;
    var i = parseInt(m[1], 10);
    var n = parseInt(m[2], 10);
    var key = i + '/' + n;
    if (stp.__fmLast === key) return;
    var first = stp.__fmLast === '';
    stp.__fmLast = key;
    var fill = track.firstElementChild;
    var w = n > 1 ? ((i - 1) / (n - 1)) * 100 : 100;
    if (fill) fill.style.width = Math.max(0, Math.min(100, w)) + '%';

    if (!first && vividActive() && !reduced() && track.classList) {
      track.classList.remove('fm-tick');
      void track.offsetWidth;
      track.classList.add('fm-tick');
      clearTimeout(track.__fmTickTimer);
      track.__fmTickTimer = setTimeout(function () { track.classList.remove('fm-tick'); }, 200);
    }

    if (i < n) {
      if (track.classList) track.classList.remove('fm-step-done');
      stp.__fmCelebrated = false;
    } else if (i === n && n > 1 && stp.__fmEngaged && !stp.__fmCelebrated) {
      stp.__fmCelebrated = true;
      if (track.classList) track.classList.add('fm-step-done');
      var lab = closest(stp, '.lab');
      if (lab) lab.__fmLastReward = now();
      reward(track, { size: 'm', toast: 'Walkthrough done' });
    }
  }

  function scanSteppers(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var list = scope.querySelectorAll('.stp');
    for (var i = 0; i < list.length; i++) attachTrack(list[i]);
    if (hasClass(scope, 'stp')) attachTrack(scope);
  }

  var scanQueued = false;
  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    var run = function () { scanQueued = false; scanSteppers(document); };
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(run);
    else setTimeout(run, 16);
  }

  function onChildMutations(records) {
    for (var i = 0; i < records.length; i++) {
      var added = records[i].addedNodes;
      if (!added) continue;
      for (var j = 0; j < added.length; j++) {
        var n = added[j];
        if (!n || n.nodeType !== 1) continue;
        if (hasClass(n, 'stp') || (n.firstElementChild && n.querySelector && n.querySelector('.stp'))) {
          queueScan();
          return;
        }
      }
    }
  }

  function onStepperClick(e) {
    var b = closest(e.target, 'button');
    var stp = b ? closest(b, '.stp') : null;
    if (!stp) return;
    stp.__fmEngaged = true;
    if (!stp.__fmTrack) attachTrack(stp);
    // Fallback for browsers without MutationObserver; a no-op if nothing changed.
    setTimeout(function () { updateTrack(stp); }, 0);
  }

  /* ----- ladder ----- */

  var pendingLadderBox = null;

  function onLadderChangeCapture(e) {
    var t = e.target;
    if (!t || t.tagName !== 'INPUT' || String(t.type).toLowerCase() !== 'checkbox' || !t.checked) return;
    pendingLadderBox = t;
    // ada-ladder-change is dispatched synchronously inside the change handler.
    setTimeout(function () { if (pendingLadderBox === t) pendingLadderBox = null; }, 0);
  }

  function findLiveCheckbox(cb) {
    if (cb.isConnected !== false) return cb;
    var label = cb.getAttribute && cb.getAttribute('aria-label');
    if (!label) return null;
    var all = document.querySelectorAll('input[type="checkbox"]');
    for (var i = 0; i < all.length; i++) {
      if (all[i].getAttribute('aria-label') === label) return all[i];
    }
    return null;
  }

  function onLadderChange() {
    var cb = pendingLadderBox;
    pendingLadderBox = null;
    if (!cb || !cb.checked) return;
    var live = findLiveCheckbox(cb);
    // The ladder also flips its caption to "cap good"; mark the lab so the
    // lab-caption hook does not reward the same solve a second time.
    var lab = closest(live, '.lab') || closest(cb, '.lab');
    if (lab) lab.__fmLastReward = now();
    reward(live, { size: 'm', toast: 'Problem solved' });
  }

  /* ---------- line focus band ---------- */

  function ensureBand() {
    if (!ui.band && document.body) {
      ui.band = byId('fmBand') || el('div', { id: 'fmBand', 'aria-hidden': 'true' });
      if (!ui.band.parentNode) document.body.appendChild(ui.band);
    }
    return ui.band;
  }

  function hideBand() {
    if (ui.band && ui.band.classList) ui.band.classList.remove('is-on');
  }

  function onBandMove(e) {
    if (!state.lineFocus) return;
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    var band = ensureBand();
    if (!band) return;
    var target = e.target && e.target.nodeType === 1 ? e.target : null;
    var h = 27;
    try {
      if (target && typeof window.getComputedStyle === 'function') {
        var cs = window.getComputedStyle(target);
        var lh = parseFloat(cs.lineHeight);
        if (!isFinite(lh)) lh = 1.6 * (parseFloat(cs.fontSize) || 17);
        h = lh;
      }
    } catch (_) {}
    h = Math.max(20, Math.min(56, h));
    band.style.height = h + 'px';
    band.style.top = (e.clientY - h / 2) + 'px';
    band.classList.add('is-on');
  }

  /* ---------- read aloud ---------- */

  var speech = null;
  var reading = false;
  var readToken = 0;
  var readBlocks = [];
  var readIdx = 0;
  var readingEl = null;
  var paused = false;

  var BLOCK_SEL = 'h2, h3, h4, p, li, .box .lbl, .cap';
  var SKIP_SEL = 'pre, .lab .stp, .quiz, #drill, nav, .stop-pager, aside, #fmPanel, figure svg, [hidden]';

  function speechAvailable() {
    try {
      return !!(window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function');
    } catch (_) { return false; }
  }

  function collectBlocks() {
    var root = byId('activeStopStage') || document.querySelector('main');
    if (!root) return [];
    var list = root.querySelectorAll(BLOCK_SEL);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (closest(b, SKIP_SEL)) continue;
      if (typeof b.getClientRects === 'function' && b.getClientRects().length === 0) continue;
      if (b.tagName === 'LI' && b.querySelector('p')) continue;
      var txt = String(b.innerText || b.textContent || '').trim();
      if (txt.length < 2) continue;
      out.push(b);
    }
    return out;
  }

  function topbarBottom() {
    var tb = byId('siteTopBar');
    if (tb && typeof tb.getBoundingClientRect === 'function') {
      var r = tb.getBoundingClientRect();
      if (r && r.bottom > 0) return r.bottom;
    }
    var v = parseFloat(cssVar('--fs-topbar-h', '48'));
    return isFinite(v) ? v : 48;
  }

  function clearReadingMark() {
    if (readingEl && readingEl.classList) readingEl.classList.remove('fm-reading');
    readingEl = null;
  }

  function setReadUi() {
    if (ui.readBtn) ui.readBtn.textContent = reading ? '■ Stop reading' : '▶ Read this page aloud';
    // The bar is only in the DOM while reading (CSS gives it display:flex, which would beat [hidden]).
    if (reading) {
      ensureReadBar();
      if (ui.readBar && !ui.readBar.parentNode && document.body) document.body.appendChild(ui.readBar);
      if (ui.readPause) ui.readPause.textContent = paused ? 'Resume' : 'Pause';
    } else if (ui.readBar && ui.readBar.parentNode) {
      ui.readBar.parentNode.removeChild(ui.readBar);
    }
  }

  function ensureReadBar() {
    if (ui.readBar || !document.body) return;
    ui.readPause = el('button', { type: 'button', id: 'fmReadPause', text: 'Pause' });
    var stopBtn = el('button', { type: 'button', id: 'fmReadStop', text: 'Stop' });
    ui.readBar = el('div', { id: 'fmReadBar', role: 'region', 'aria-label': 'Read aloud controls' }, [
      el('span', { text: 'Reading aloud' }), ui.readPause, stopBtn
    ]);
    ui.readPause.addEventListener('click', function () {
      if (!speech || !reading) return;
      try {
        if (paused) { speech.resume(); paused = false; } else { speech.pause(); paused = true; }
      } catch (_) {}
      setReadUi();
    });
    stopBtn.addEventListener('click', function () { stopReading(); });
  }

  function speakNext(token) {
    if (token !== readToken || !reading) return;
    clearReadingMark();
    if (readIdx >= readBlocks.length) { stopReading(); return; }
    var block = readBlocks[readIdx++];
    var text = String(block.innerText || block.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2) { speakNext(token); return; }
    readingEl = block;
    if (block.classList) block.classList.add('fm-reading');
    try {
      var r = block.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      if ((r.top < topbarBottom() || r.bottom > vh) && typeof block.scrollIntoView === 'function') {
        block.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
      }
    } catch (_) {}
    speakChunks(token, chunkText(text), 0);
  }

  // Chrome stops long utterances after ~15s without firing onend, so speak
  // a block as sentence-sized chunks.
  function chunkText(text) {
    var parts = text.match(/[^.!?;:]+[.!?;:]*\s*/g) || [text];
    var out = [], cur = '';
    parts.forEach(function (p) {
      while (p.length > 220) { if (cur) { out.push(cur); cur = ''; } out.push(p.slice(0, 220)); p = p.slice(220); }
      if ((cur + p).length > 220 && cur) { out.push(cur); cur = ''; }
      cur += p;
    });
    if (cur.trim()) out.push(cur);
    return out;
  }

  var currentUtterance = null; // retained: Chrome may GC an unreferenced utterance and drop onend

  function speakChunks(token, chunks, i) {
    if (token !== readToken || !reading) return;
    if (i >= chunks.length) { speakNext(token); return; }
    var u;
    try {
      u = new window.SpeechSynthesisUtterance(chunks[i]);
      u.rate = state.rate;
      var lang = document.documentElement.getAttribute('lang');
      if (lang) u.lang = lang;
    } catch (_) { stopReading(); return; }
    var advanced = false;
    var next = function () {
      if (advanced) return;
      advanced = true;
      if (currentUtterance === u) currentUtterance = null;
      speakChunks(token, chunks, i + 1);
    };
    u.onend = next;
    u.onerror = function (ev) {
      var err = ev && ev.error;
      if (err === 'interrupted' || err === 'canceled') return;
      next();
    };
    currentUtterance = u;
    try { speech.speak(u); } catch (_) { stopReading(); }
  }

  function startReading() {
    if (!speechAvailable()) return;
    speech = window.speechSynthesis;
    readBlocks = collectBlocks();
    if (!readBlocks.length) { announce('Nothing to read on this page.'); return; }
    var top = topbarBottom();
    readIdx = 0;
    for (var i = 0; i < readBlocks.length; i++) {
      var r = readBlocks[i].getBoundingClientRect();
      if (r.bottom > top) { readIdx = i; break; }
    }
    try { speech.cancel(); } catch (_) {}
    try { speech.resume(); } catch (_) {} // Chrome keeps the paused state across cancel()
    readToken++;
    reading = true;
    paused = false;
    setReadUi();
    speakNext(readToken);
  }

  function stopReading() {
    readToken++;
    reading = false;
    paused = false;
    try { if (speech) speech.cancel(); } catch (_) {}
    try { if (speech) speech.resume(); } catch (_) {}
    currentUtterance = null;
    clearReadingMark();
    setReadUi();
  }

  /* ---------- panel ---------- */

  function option(value, label) {
    return el('option', { value: value, text: label });
  }

  function field(labelText, select) {
    return el('label', { className: 'fm-field' }, [el('span', { text: labelText }), select]);
  }

  function check(input, labelText) {
    return el('label', { className: 'fm-check' }, [input, ' ' + labelText]);
  }

  function buildPanel() {
    var existing = byId('fmPanel');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    ui.onSwitch = el('button', {
      type: 'button', id: 'fmOn', className: 'fm-switch', role: 'switch',
      'aria-checked': state.on ? 'true' : 'false', 'aria-label': 'Focus mode'
    }, [el('span')]);

    var calmBtn = el('button', { type: 'button', 'data-accent': 'calm', 'aria-pressed': 'false', text: 'Calm' });
    var vividBtn = el('button', { type: 'button', 'data-accent': 'vivid', 'aria-pressed': 'false', text: 'Vivid+' });
    ui.seg = [calmBtn, vividBtn];

    ui.palette = el('input', { type: 'checkbox', id: 'fmPalette' });
    ui.sound = el('input', { type: 'checkbox', id: 'fmSound' });
    ui.motion = el('input', { type: 'checkbox', id: 'fmMotion' });

    ui.font = el('select', { id: 'fmFont' }, [
      option('default', 'Atkinson Hyperlegible (default)'),
      option('lexend', 'Lexend'),
      option('plex', 'IBM Plex Sans'),
      option('system', 'System font')
    ]);
    ui.size = el('select', { id: 'fmSize' }, [
      option('default', 'Default (17px)'),
      option('18', '18px'),
      option('20', '20px'),
      option('22', '22px')
    ]);
    ui.spacing = el('select', { id: 'fmSpacing' }, [
      option('normal', 'Normal'),
      option('wide', 'Wider letters and words')
    ]);
    ui.measure = el('select', { id: 'fmMeasure' }, [
      option('default', 'Default'),
      option('64', 'Shorter (64 characters)')
    ]);
    ui.line = el('input', { type: 'checkbox', id: 'fmLine' });
    ui.readBtn = el('button', { type: 'button', id: 'fmReadBtn', className: 'stb-btn', text: '▶ Read this page aloud' });
    ui.rate = el('select', { id: 'fmRate' }, [
      option('0.9', 'Slower'),
      option('1', 'Normal'),
      option('1.15', 'Faster'),
      option('1.3', 'Fastest')
    ]);
    ui.rateField = field('Speed', ui.rate);
    var resetBtn = el('button', { type: 'button', id: 'fmResetRead', className: 'fm-link', text: 'Reset reading settings' });

    var readRow = el('div', { className: 'fm-read' }, [ui.readBtn, ui.rateField]);
    var noSpeechNote = null;
    if (!speechAvailable()) {
      ui.readBtn.hidden = true;
      ui.readBtn.style.display = 'none';
      ui.rateField.hidden = true;
      ui.rateField.style.display = 'none';
      noSpeechNote = el('p', { className: 'fm-note', text: 'Read aloud isn’t available in this browser.' });
      readRow.appendChild(noSpeechNote);
    }

    var children = [
      el('div', { className: 'fm-head' }, [el('h2', { id: 'fmPanelTitle', text: 'Focus mode' }), ui.onSwitch]),
      el('p', { className: 'fm-note', text: 'Hides the sidebars and extras and calms the colours. Press F to toggle.' }),
      el('div', { className: 'fm-group' }, [
        el('span', { className: 'fm-lbl', text: 'Feedback' }),
        el('div', { className: 'fm-seg', role: 'group', 'aria-label': 'Feedback style' }, [calmBtn, vividBtn])
      ]),
      el('p', { className: 'fm-note fm-small', text: 'Vivid+ adds sparks, streaks and sound to correct answers. Only while Focus mode is on.' }),
      check(ui.palette, 'Keep site colours'),
      check(ui.sound, 'Sound effects'),
      check(ui.motion, 'Reduce motion')
    ];
    if (mq('(prefers-reduced-motion: reduce)')) {
      children.push(el('p', { className: 'fm-note', text: 'Your system already asks for reduced motion.' }));
    }
    children.push(
      el('h3', { className: 'fm-sub', text: 'Reading' }),
      el('p', { className: 'fm-note', text: 'These apply with or without Focus mode.' }),
      field('Font', ui.font),
      field('Text size', ui.size),
      field('Spacing', ui.spacing),
      field('Line length', ui.measure),
      check(ui.line, 'Line focus band (follows the mouse)'),
      readRow,
      resetBtn
    );

    ui.panel = el('div', {
      id: 'fmPanel', className: 'fm-panel', role: 'dialog', 'aria-modal': 'false',
      'aria-labelledby': 'fmPanelTitle', hidden: true
    }, children);
    document.body.appendChild(ui.panel);

    ui.onSwitch.addEventListener('click', function () { setState({ on: !state.on }); });
    ui.seg.forEach(function (b) {
      b.addEventListener('click', function () { setState({ accent: b.getAttribute('data-accent') }); });
    });
    ui.palette.addEventListener('change', function () { setState({ palette: ui.palette.checked ? 'site' : 'focus' }); });
    ui.sound.addEventListener('change', function () { setState({ sound: !!ui.sound.checked }); });
    ui.motion.addEventListener('change', function () { setState({ motion: ui.motion.checked ? 'reduce' : 'system' }); });
    ui.font.addEventListener('change', function () { setState({ font: ui.font.value }); });
    ui.size.addEventListener('change', function () { setState({ size: ui.size.value }); });
    ui.spacing.addEventListener('change', function () { setState({ spacing: ui.spacing.value }); });
    ui.measure.addEventListener('change', function () { setState({ measure: ui.measure.value }); });
    ui.line.addEventListener('change', function () { setState({ lineFocus: !!ui.line.checked }); });
    ui.rate.addEventListener('change', function () { setState({ rate: Number(ui.rate.value) }); });
    ui.readBtn.addEventListener('click', function () {
      if (reading) stopReading(); else startReading();
    });
    resetBtn.addEventListener('click', function () {
      var patch = {};
      READ_KEYS.forEach(function (k) { patch[k] = DEFAULTS[k]; });
      setState(patch);
    });
  }

  function syncPanel() {
    if (!ui.panel) return;
    if (ui.onSwitch) ui.onSwitch.setAttribute('aria-checked', state.on ? 'true' : 'false');
    ui.seg.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-accent') === state.accent ? 'true' : 'false');
    });
    if (ui.palette) ui.palette.checked = state.palette === 'site';
    if (ui.sound) ui.sound.checked = !!state.sound;
    if (ui.motion) ui.motion.checked = state.motion === 'reduce';
    if (ui.font) ui.font.value = state.font;
    if (ui.size) ui.size.value = state.size;
    if (ui.spacing) ui.spacing.value = state.spacing;
    if (ui.measure) ui.measure.value = state.measure;
    if (ui.line) ui.line.checked = !!state.lineFocus;
    if (ui.rate) ui.rate.value = String(state.rate);
  }

  function panelOpen() { return !!(ui.panel && !ui.panel.hidden); }

  function openPanel() {
    if (!ui.panel) return;
    syncPanel();
    ui.panel.hidden = false;
    if (ui.btn) ui.btn.setAttribute('aria-expanded', 'true');
    try { if (ui.onSwitch) ui.onSwitch.focus(); } catch (_) {}
  }

  function closePanel(returnFocus) {
    if (!ui.panel || ui.panel.hidden) return;
    ui.panel.hidden = true;
    if (ui.btn) ui.btn.setAttribute('aria-expanded', 'false');
    if (returnFocus && ui.btn) {
      try { ui.btn.focus(); } catch (_) {}
    }
  }

  function onOutsideClick(e) {
    if (!panelOpen()) return;
    var t = e.target;
    if (closest(t, '#fmPanel') || closest(t, '#focusBtn')) return;
    // Give focus back to the button unless the click itself moved focus somewhere useful.
    var ae = document.activeElement;
    var focusLost = !ae || ae === document.body || ae === document.documentElement || closest(ae, '#fmPanel');
    closePanel(focusLost);
  }

  /* ---------- keyboard ---------- */

  function isTypingTarget(t) {
    if (!t || t.nodeType !== 1) return false;
    var tag = String(t.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!t.isContentEditable;
  }

  function dialogOpen() {
    try {
      if (document.querySelector('dialog[open]')) return true;
      var modals = document.querySelectorAll('[aria-modal="true"]');
      for (var i = 0; i < modals.length; i++) {
        if (!modals[i].hidden && modals[i].getClientRects && modals[i].getClientRects().length) return true;
      }
    } catch (_) {}
    return false;
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && panelOpen()) {
      closePanel(true);
      return;
    }
    if (e.key !== 'f' && e.key !== 'F') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
    if (isTypingTarget(e.target) || dialogOpen()) return;
    e.preventDefault();
    toggle();
    toast(state.on ? 'Focus mode on' : 'Focus mode off');
  }

  /* ---------- init ---------- */

  function addListener(target, type, fn, capture) {
    try { if (target && target.addEventListener) target.addEventListener(type, fn, !!capture); } catch (_) {}
  }

  function init() {
    if (ready || !document.body) return;
    ready = true;

    ensureFx();
    ui.streak = byId('fmStreak');
    ui.btn = byId('focusBtn');
    buildPanel();

    if (ui.btn) {
      ui.btn.setAttribute('aria-expanded', 'false');
      ui.btn.addEventListener('click', function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (panelOpen()) closePanel(true); else openPanel();
      });
    }

    // Delegated hooks (bubble phase, so the runtime's own handlers have already run).
    addListener(document, 'click', onQuizClick);
    addListener(document, 'click', onDoneClick);
    addListener(document, 'click', onGotItClick, true); // capture: read "Cards left" before the deck updates
    // Capture phase: mark the stepper engaged before its own handler changes
    // "Step i / n" (the MutationObserver runs before a bubbling listener would).
    addListener(document, 'click', onStepperClick, true);
    addListener(document, 'click', onOutsideClick);
    ['pointerdown', 'keydown', 'input', 'change'].forEach(function (type) {
      addListener(document, type, noteLabInteraction, true);
    });
    addListener(document, 'change', onLadderChangeCapture, true);
    addListener(window, 'ada-ladder-change', onLadderChange);
    addListener(document, 'keydown', onKeydown);

    if (typeof window.MutationObserver === 'function') {
      try {
        posObserver = new window.MutationObserver(function (records) {
          var seen = [];
          for (var i = 0; i < records.length; i++) {
            var stp = closest(records[i].target, '.stp');
            if (stp && seen.indexOf(stp) === -1) seen.push(stp);
          }
          seen.forEach(updateTrack);
        });
      } catch (_) { posObserver = null; }
      try {
        new window.MutationObserver(onClassMutations).observe(document.body, {
          subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true
        });
      } catch (_) {}
      try {
        new window.MutationObserver(onChildMutations).observe(document.body, { subtree: true, childList: true });
      } catch (_) {}
    }
    scanSteppers(document);

    var main = document.querySelector('main');
    if (main) {
      addListener(main, 'pointermove', onBandMove);
      addListener(main, 'pointerleave', hideBand);
    }

    addListener(window, 'pagehide', function () { if (reading) stopReading(); });

    // Another tab changed the settings.
    addListener(window, 'storage', function (e) {
      if (e && e.key === STORE_KEY) { state = loadState(); apply(); }
    });

    apply();
  }

  applyHtmlAttrs();
  applyFontLink();

  window.ADAFocus = {
    getState: copyState,
    setState: setState,
    toggle: toggle,
    reward: reward,
    miss: miss,
    sanitize: sanitize
  };

  if (document.readyState === 'loading') {
    addListener(document, 'DOMContentLoaded', init);
  } else {
    init();
  }
})();

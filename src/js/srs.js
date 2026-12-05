/* ===== v8: spaced repetition for the My mistakes deck, and the daily "Today" set =====
   Pure functions, no DOM and no storage, so tests/srs_test.js can run them in Node.
   A deck item is {n, at} (v4) plus optional {box, due}. Items without box/due are due now (no migration). */
(function (root) {
  'use strict';
  var INTERVALS = [1, 2, 4, 8];            // days after the 1st, 2nd, 3rd, 4th correct answer in a row
  var MAX_N = 1000000;
  var MAX_AHEAD = 400 * 86400000;           // dues further out than this are treated as corrupt (due now)

  function num(x) { x = Number(x); return isFinite(x) ? x : NaN; }

  // Local-calendar midnight, k days after `now` (setDate is DST-safe, unlike adding 86400000 * k).
  function dayStart(now, k) {
    var d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + (k || 0)); return d.getTime();
  }

  function miss(item, now) {
    var n = item && num(item.n) >= 0 ? Math.min(Math.floor(num(item.n)), MAX_N) : 0;
    return { n: Math.min(n + 1, MAX_N), at: now, box: 0, due: now };
  }

  // Returns the next item, or null when the item has graduated (it leaves the deck).
  function correct(item, now) {
    if (!item || typeof item !== 'object') return null;           // not in the deck: nothing to schedule
    var box = num(item.box);
    box = isFinite(box) && box >= 0 ? Math.min(Math.floor(box), INTERVALS.length) : 0;
    var nb = box + 1;
    if (nb > INTERVALS.length) return null;
    var n = num(item.n) >= 1 ? Math.min(Math.floor(num(item.n)), MAX_N) : 1;
    return { n: n, at: now, box: nb, due: dayStart(now, INTERVALS[nb - 1]) };
  }

  function isDue(item, now) {
    var due = item && num(item.due);
    return !isFinite(due) || due <= now || due > now + MAX_AHEAD;     // a corrupt far-future date must not strand an item
  }

  // deck: id -> item; valid(id): is this id still a real question. -> {due:[ids], later:[ids], nextDue: ms|null}
  function partition(deck, now, valid) {
    var out = { due: [], later: [], nextDue: null };
    Object.keys(deck || {}).forEach(function (id) {
      if (valid && !valid(id)) return;
      var it = deck[id];
      if (isDue(it, now)) out.due.push(id);
      else { out.later.push(id); var d = num(it.due); if (out.nextDue === null || d < out.nextDue) out.nextDue = d; }
    });
    return out;
  }

  function sanitizeItem(it) {                  // used by Export/Import (store.js keeps a copy of these rules)
    if (!it || typeof it !== 'object') return null;
    var n = num(it.n), at = num(it.at);
    var out = { n: n >= 1 ? Math.min(Math.floor(n), MAX_N) : 1, at: at > 0 && isFinite(at) ? at : 0 };
    var box = num(it.box), due = num(it.due);
    if (isFinite(box) && box >= 0 && box <= INTERVALS.length && isFinite(due) && due >= 0 && due <= Date.now() + MAX_AHEAD) { out.box = Math.floor(box); out.due = due; }
    return out;
  }

  // ---- Today set ----
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function dateKey(now) { var d = new Date(now); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function shuffled(arr, rand) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* opts: {now, dueIds:[deck ids due now], quizPool:[{id, topic}], ladder:[{k,t,u,eff}], solved:{key:..}}
     -> {mistakes:[ids up to 4], questions:[ids up to 3, not already in mistakes], problem: row|null} */
  function pickToday(opts) {
    var now = opts.now, rand = rng(hashStr('today:' + dateKey(now)));
    var mistakes = shuffled(opts.dueIds || [], rand).slice(0, 4);
    var taken = {}; mistakes.forEach(function (id) { taken[id] = 1; });
    var pool = (opts.quizPool || []).filter(function (q) { return !taken[q.id]; });
    var questions = shuffled(pool, rand).slice(0, 3).map(function (q) { return q.id; });
    var solved = opts.solved || {};
    var cands = (opts.ladder || []).filter(function (p) {
      return p && p.eff >= 1400 && p.eff <= 1699 && !Object.prototype.hasOwnProperty.call(solved, p.k);
    });
    var problem = cands.length ? shuffled(cands, rand)[0] : null;
    return { mistakes: mistakes, questions: questions, problem: problem };
  }

  var api = { INTERVALS: INTERVALS, dayStart: dayStart, miss: miss, correct: correct, isDue: isDue, partition: partition, sanitizeItem: sanitizeItem, pickToday: pickToday, dateKey: dateKey };
  root.ADA_SRS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

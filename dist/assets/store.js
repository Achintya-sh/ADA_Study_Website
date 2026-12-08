/* ===== ADAStore: Portable Progress, Export / Import & Merge Engine (Roadmap P1/P3) ===== */
(function () {
  var KEYS = [
    'ada-done',
    'ada-ladder-v2',
    'ada-ladder-star',
    'ada-deck',
    'ada-mock',
    'ada-mock3',
    'ada-mock-lc',
    'ada-mock-end',
    'ada-endsem-date',
    'ada-quick',
    'ada-theme2'
  ];

  function safeParse(str, fallback) {
    if (str == null || str === '') return fallback;
    try {
      return JSON.parse(str);
    } catch (_) {
      return fallback;
    }
  }

  function readRawKey(k) {
    try {
      return localStorage.getItem(k);
    } catch (_) {
      return null;
    }
  }

  function writeKey(k, val) {
    try {
      if (typeof val === 'string') localStorage.setItem(k, val);
      else localStorage.setItem(k, JSON.stringify(val));
    } catch (_) {}
  }

  function normalizeTickTime(v) {
    if (v === 1 || v === '1' || v === true) return 0;
    var n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  /* ----- Sandbox (CSES practice page) data: localStorage 'ada-sbx:<problem id>' ----- */
  // One entry per problem: { code: string, tests: [{ i, o }], notes: string, at?: ms timestamp of the last edit }.
  // Exported as the OPTIONAL field data['ada-sbx'] = { '<id>': entry }. Old files simply do not have it, and
  // importing such a file never touches local sandbox data. Per-device prefs (ada-sbx-settings, ada-sbx-layout,
  // ada-sbx-timer) use a different prefix on purpose and are never exported.
  var SBX_PREFIX = 'ada-sbx:';
  var SBX_ID = /^\d{1,8}$/;
  var SBX_LIMITS = { entries: 1000, code: 200000, notes: 100000, tests: 50, field: 1000000, entry: 2000000 };

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  // Classifies one stored/incoming value: { entry } (clean { code, tests, notes[, at] }), { blank: true } (well formed
  // but nothing to keep) or { bad: true } (malformed or over the size caps). Over-long strings reject the whole entry
  // (a truncated solution is worse than none); test cases beyond the cap are dropped.
  function parseSbxEntry(v) {
    if (!isPlainObject(v)) return { bad: true };
    var code = typeof v.code === 'string' ? v.code : '';
    var notes = typeof v.notes === 'string' ? v.notes : '';
    if (code.length > SBX_LIMITS.code || notes.length > SBX_LIMITS.notes) return { bad: true };
    var tests = [];
    var size = code.length + notes.length;
    var srcTests = Array.isArray(v.tests) ? v.tests : [];
    for (var k = 0; k < srcTests.length && tests.length < SBX_LIMITS.tests; k++) {
      var t = srcTests[k];
      if (!isPlainObject(t)) continue;
      var ti = typeof t.i === 'string' ? t.i : '';
      var to = typeof t.o === 'string' ? t.o : '';
      if (ti.length > SBX_LIMITS.field || to.length > SBX_LIMITS.field) return { bad: true };
      size += ti.length + to.length;
      tests.push({ i: ti, o: to });
    }
    if (size > SBX_LIMITS.entry) return { bad: true };
    var blank = !code.trim() && !notes.trim() && tests.every(function (t) { return !t.i.trim() && !t.o.trim(); });
    if (blank) return { blank: true };
    var entry = { code: code, tests: tests, notes: notes };
    var at = Number(v.at);
    if (Number.isFinite(at) && at > 0) entry.at = Math.min(Math.floor(at), Date.now());
    return { entry: entry };
  }

  function sanitizeSbxEntry(v) {
    return parseSbxEntry(v).entry || null;
  }

  function sbxSameContent(a, b) {
    return a.code === b.code && a.notes === b.notes && JSON.stringify(a.tests) === JSON.stringify(b.tests);
  }

  function readLocalSandbox() {
    var out = {};
    var count = 0;
    try {
      var n = localStorage.length;
      var keys = [];
      for (var i = 0; i < n; i++) {
        var key = localStorage.key(i);
        if (typeof key === 'string' && key.indexOf(SBX_PREFIX) === 0) keys.push(key);
      }
      keys.sort();
      for (var j = 0; j < keys.length && count < SBX_LIMITS.entries; j++) {
        var id = keys[j].slice(SBX_PREFIX.length);
        if (!SBX_ID.test(id)) continue;
        var entry = sanitizeSbxEntry(safeParse(readRawKey(keys[j]), null));
        if (entry) { out[id] = entry; count++; }
      }
    } catch (_) {}
    return out;
  }

  // Decides what an import would do with the sandbox field. Pure: reads local state, writes nothing.
  // Rule: a problem missing locally (or unreadable) is filled from the file; a problem present on both sides is
  // replaced only when BOTH carry an edit time and the file's is newer. An unstamped local entry is never replaced.
  // Deck item: {n, at} plus the optional spaced-repetition fields {box 0-4, due ms}. Same rules as ADA_SRS.sanitizeItem.
  function deckItemFrom(it, at) {
    var out = { n: Math.min(Math.max(Math.floor(Number(it.n)) || 1, 1), 1000000), at: at || (isFinite(Number(it.at)) ? Number(it.at) : 0) || 0 };
    var box = Number(it.box), due = Number(it.due);
    if (isFinite(box) && box >= 0 && box <= 4 && isFinite(due) && due >= 0 && due <= Date.now() + 400 * 86400000) { out.box = Math.floor(box); out.due = due; }
    return out;
  }

  function planSandboxImport(incoming) {
    var plan = { apply: [], total: 0, skipped: 0 };
    if (!isPlainObject(incoming)) return plan;
    var ids = Object.keys(incoming).filter(function (id) { return SBX_ID.test(id); }).sort();
    ids.slice(0, SBX_LIMITS.entries).forEach(function (id) {
      var parsed = parseSbxEntry(incoming[id]);
      if (parsed.bad) { plan.skipped++; return; }
      if (!parsed.entry) return;
      var entry = parsed.entry;
      plan.total++;
      var loc = sanitizeSbxEntry(safeParse(readRawKey(SBX_PREFIX + id), null));
      if (!loc) { plan.apply.push([id, entry]); return; }
      if (sbxSameContent(loc, entry)) return;
      if (loc.at && entry.at && entry.at > loc.at) plan.apply.push([id, entry]);
    });
    return plan;
  }

  function exportPayload() {
    var data = {};
    var done = safeParse(readRawKey('ada-done'), []);
    data['ada-done'] = Array.isArray(done) ? done : [];
    data['ada-ladder-v2'] = safeParse(readRawKey('ada-ladder-v2'), {}) || {};
    var stars = safeParse(readRawKey('ada-ladder-star'), null);
    if (stars && typeof stars === 'object') data['ada-ladder-star'] = stars;
    data['ada-deck'] = safeParse(readRawKey('ada-deck'), {}) || {};

    var mock3 = safeParse(readRawKey('ada-mock3'), null);
    if (mock3) data['ada-mock3'] = mock3;

    var mockLc = safeParse(readRawKey('ada-mock-lc'), null);
    if (mockLc) data['ada-mock-lc'] = mockLc;

    var mockEnd = safeParse(readRawKey('ada-mock-end'), null);
    if (mockEnd) data['ada-mock-end'] = mockEnd;

    var endsem = readRawKey('ada-endsem-date');
    if (endsem) {
      var parsedDate = safeParse(endsem, endsem);
      data['ada-endsem-date'] = parsedDate;
    }

    var quick = readRawKey('ada-quick');
    if (quick != null) data['ada-quick'] = safeParse(quick, quick);

    var theme = readRawKey('ada-theme2');
    if (theme != null) data['ada-theme2'] = safeParse(theme, theme);

    var sbx = readLocalSandbox();
    if (Object.keys(sbx).length) data['ada-sbx'] = sbx;

    return {
      app: 'ada-notebook',
      schema: 1,
      exportedAt: new Date().toISOString(),
      data: data
    };
  }

  function computeSummary(incomingData) {
    var curDone = new Set(safeParse(readRawKey('ada-done'), []) || []);
    var inDone = Array.isArray(incomingData['ada-done']) ? incomingData['ada-done'] : [];
    var newStops = 0;
    inDone.forEach(function (id) {
      if (typeof id === 'string' && !curDone.has(id)) newStops++;
    });

    var curLad = safeParse(readRawKey('ada-ladder-v2'), {}) || {};
    var inLad = incomingData['ada-ladder-v2'] && typeof incomingData['ada-ladder-v2'] === 'object' ? incomingData['ada-ladder-v2'] : {};
    var newProblems = 0;
    Object.keys(inLad).forEach(function (k) {
      if (inLad[k] != null && !Object.prototype.hasOwnProperty.call(curLad, k)) newProblems++;
    });

    var curDeck = safeParse(readRawKey('ada-deck'), {}) || {};
    var inDeck = incomingData['ada-deck'] && typeof incomingData['ada-deck'] === 'object' ? incomingData['ada-deck'] : {};
    var newMistakes = 0;
    Object.keys(inDeck).forEach(function (k) {
      if (inDeck[k] != null && !Object.prototype.hasOwnProperty.call(curDeck, k)) newMistakes++;
    });

    var sbxPlan = planSandboxImport(incomingData['ada-sbx']);

    return {
      newStops: newStops,
      newProblems: newProblems,
      newMistakes: newMistakes,
      totalStopsIncoming: inDone.length,
      totalProblemsIncoming: Object.keys(inLad).length,
      totalMistakesIncoming: Object.keys(inDeck).length,
      newSandbox: sbxPlan.apply.length,
      totalSandboxIncoming: sbxPlan.total,
      skippedSandbox: sbxPlan.skipped
    };
  }

  function validateImport(rawText) {
    if (typeof rawText !== 'string' || !rawText.trim()) {
      return { ok: false, error: 'Empty file or input.' };
    }
    var obj;
    try {
      obj = JSON.parse(rawText);
    } catch (e) {
      return { ok: false, error: 'Invalid JSON file: ' + e.message };
    }
    if (!obj || typeof obj !== 'object') {
      return { ok: false, error: 'Root JSON value must be an object.' };
    }
    if (obj.app !== 'ada-notebook') {
      return { ok: false, error: 'Refused: expected app "ada-notebook", got "' + String(obj.app) + '".' };
    }
    if (obj.schema !== 1) {
      return { ok: false, error: 'Refused: unsupported schema version "' + String(obj.schema) + '" (expected 1).' };
    }
    if (!obj.data || typeof obj.data !== 'object') {
      return { ok: false, error: 'Missing "data" object in export payload.' };
    }
    return {
      ok: true,
      payload: obj,
      summary: computeSummary(obj.data)
    };
  }

  function mergeImport(payload) {
    if (!payload || payload.app !== 'ada-notebook' || payload.schema !== 1 || !payload.data) {
      throw new Error('Invalid payload passed to mergeImport');
    }
    var d = payload.data;

    // 1. Merge ada-done (set union preserving order)
    var curDone = safeParse(readRawKey('ada-done'), []);
    if (!Array.isArray(curDone)) curDone = [];
    var seenDone = new Set(curDone);
    if (Array.isArray(d['ada-done'])) {
      d['ada-done'].forEach(function (id) {
        if (typeof id === 'string' && !seenDone.has(id)) {
          seenDone.add(id);
          curDone.push(id);
        }
      });
    }
    writeKey('ada-done', curDone);

    // 2. Merge ada-ladder-v2 (map key -> timestamp; legacy 1 treated as 0; newest wins)
    var curLad = safeParse(readRawKey('ada-ladder-v2'), {});
    if (!curLad || typeof curLad !== 'object') curLad = {};
    var inLad = d['ada-ladder-v2'];
    if (inLad && typeof inLad === 'object') {
      Object.keys(inLad).forEach(function (k) {
        var inVal = inLad[k];
        if (inVal == null) return;
        if (!Object.prototype.hasOwnProperty.call(curLad, k)) {
          curLad[k] = inVal;
        } else {
          var tCur = normalizeTickTime(curLad[k]);
          var tIn = normalizeTickTime(inVal);
          if (tIn > tCur) {
            curLad[k] = inVal;
          }
        }
      });
    }
    writeKey('ada-ladder-v2', curLad);

    // 3. Merge ada-deck (counter map key -> {n, at}; newest 'at' wins)
    var curDeck = safeParse(readRawKey('ada-deck'), {});
    if (!curDeck || typeof curDeck !== 'object' || Array.isArray(curDeck)) curDeck = {};
    var inDeck = d['ada-deck'];
    if (inDeck && typeof inDeck === 'object') {
      Object.keys(inDeck).forEach(function (k) {
        var inItem = inDeck[k];
        if (!inItem || typeof inItem !== 'object') return;
        var curItem = curDeck[k];
        if (!curItem || typeof curItem !== 'object') {
          curDeck[k] = deckItemFrom(inItem, 0);
        } else {
          var atCur = Number(curItem.at) || 0;
          var atIn = Number(inItem.at) || 0;
          if (atIn > atCur) {
            curDeck[k] = deckItemFrom(inItem, atIn);
          }
        }
      });
    }
    writeKey('ada-deck', curDeck);

    // 4. Merge ada-ladder-star (bookmark map key -> 1/timestamp)
    if (d['ada-ladder-star'] && typeof d['ada-ladder-star'] === 'object') {
      var curStar = safeParse(readRawKey('ada-ladder-star'), {});
      if (!curStar || typeof curStar !== 'object') curStar = {};
      Object.keys(d['ada-ladder-star']).forEach(function (k) {
        if (d['ada-ladder-star'][k]) curStar[k] = d['ada-ladder-star'][k];
      });
      writeKey('ada-ladder-star', curStar);
    }

    // 5. Merge mock states (ada-mock3, ada-mock-lc and ada-mock-end: keep max subtask score per problem in .res)
    ['ada-mock3', 'ada-mock-lc', 'ada-mock-end'].forEach(function (mKey) {
      var inMock = d[mKey];
      if (!inMock || typeof inMock !== 'object') return;
      var curMock = safeParse(readRawKey(mKey), null);
      if (!curMock || typeof curMock !== 'object') {
        writeKey(mKey, inMock);
        return;
      }
      if (inMock.res && typeof inMock.res === 'object') {
        curMock.res = (curMock.res && typeof curMock.res === 'object') ? curMock.res : {};
        Object.keys(inMock.res).forEach(function (mockName) {
          if (!inMock.res[mockName] || typeof inMock.res[mockName] !== 'object') return;
          curMock.res[mockName] = curMock.res[mockName] || {};
          Object.keys(inMock.res[mockName]).forEach(function (probId) {
            var vIn = Number(inMock.res[mockName][probId]) || 0;
            var vCur = Number(curMock.res[mockName][probId]) || 0;
            if (vIn > vCur) curMock.res[mockName][probId] = vIn;
          });
        });
      }
      Object.keys(inMock).forEach(function (k) {
        if (k === 'res') return;
        var mEntry = inMock[k];
        if (mEntry && typeof mEntry === 'object' && mEntry.res && typeof mEntry.res === 'object') {
          curMock[k] = (curMock[k] && typeof curMock[k] === 'object') ? curMock[k] : {};
          curMock[k].res = (curMock[k].res && typeof curMock[k].res === 'object') ? curMock[k].res : {};
          Object.keys(mEntry.res).forEach(function (probId) {
            var vIn = Number(mEntry.res[probId]) || 0;
            var vCur = Number(curMock[k].res[probId]) || 0;
            if (vIn > vCur) curMock[k].res[probId] = vIn;
          });
        }
      });
      if (mKey === 'ada-mock-end') {
        // quiz answers and submitted flags: a paper this browser has not answered takes the imported answers
        ['ans', 'sub'].forEach(function (f) {
          if (!inMock[f] || typeof inMock[f] !== 'object') return;
          curMock[f] = (curMock[f] && typeof curMock[f] === 'object') ? curMock[f] : {};
          Object.keys(inMock[f]).forEach(function (paper) {
            var c = curMock[f][paper];
            if (c == null || (typeof c === 'object' && !Object.keys(c).length)) curMock[f][paper] = inMock[f][paper];
          });
        });
      }
      writeKey(mKey, curMock);
    });

    if (typeof d['ada-endsem-date'] === 'string' && d['ada-endsem-date']) {
      writeKey('ada-endsem-date', d['ada-endsem-date']);
    }

    // 6. Sandbox code, test cases and notes (optional field; absent in older files, in which case nothing is touched)
    var sandboxApplied = 0;
    var sbxPlan = planSandboxImport(d['ada-sbx']);
    sbxPlan.apply.forEach(function (pair) {
      try {
        localStorage.setItem(SBX_PREFIX + pair[0], JSON.stringify(pair[1]));
        sandboxApplied++;
      } catch (_) {}
    });

    writeKey('ada-last-export', new Date().toISOString());
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof Event === 'function') {
      try {
        window.dispatchEvent(new Event('ada-ladder-change'));
        window.dispatchEvent(new Event('ada-store-imported'));
      } catch (_) {}
    }
    var result = computeSummary(d);
    result.sandboxApplied = sandboxApplied;
    return result;
  }

  function downloadExport() {
    var payload = exportPayload();
    var json = JSON.stringify(payload, null, 2);
    writeKey('ada-last-export', payload.exportedAt);
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && document.createElement) {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var dateStr = payload.exportedAt.slice(0, 10);
      a.href = url;
      a.download = 'ada-notebook-progress-' + dateStr + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    return payload;
  }

  function lastExportStatus() {
    var raw = readRawKey('ada-last-export');
    if (!raw) return { never: true, days: null, label: 'Not backed up yet' };
    var t = Date.parse(raw);
    if (!Number.isFinite(t)) return { never: true, days: null, label: 'Not backed up yet' };
    var days = Math.max(0, Math.floor((Date.now() - t) / 86400000));
    return {
      never: false,
      days: days,
      label: days === 0 ? 'Backed up today' : ('Last exported ' + days + (days === 1 ? ' day ago' : ' days ago'))
    };
  }

  window.ADAStore = {
    KEYS: KEYS,
    exportPayload: exportPayload,
    validateImport: validateImport,
    mergeImport: mergeImport,
    downloadExport: downloadExport,
    lastExportStatus: lastExportStatus
  };
})();


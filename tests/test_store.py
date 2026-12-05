# Tests for window.ADAStore (P1 Export / Import progress & merge rules)
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORE_JS = os.path.join(ROOT, 'src', 'js', 'store.js')

def main():
    if not os.path.exists(STORE_JS):
        print('FAIL: src/js/store.js does not exist')
        sys.exit(1)

    node_test = r"""
const fs = require('fs');
const code = fs.readFileSync(process.argv[1], 'utf8');

// Mock browser environment
const store = {};
global.localStorage = {
  getItem: (k) => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null,
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
  clear: () => { for (const k of Object.keys(store)) delete store[k]; },
  get length() { return Object.keys(store).length; },
  key: (i) => { const ks = Object.keys(store); return i >= 0 && i < ks.length ? ks[i] : null; }
};
global.window = global;
global.document = {
  addEventListener: () => {},
  getElementById: () => null,
  createElement: () => ({ style: {}, appendChild: () => {}, addEventListener: () => {} })
};

eval(code);

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exit(1);
  }
}

assert(typeof window.ADAStore === 'object', 'window.ADAStore must be defined');

// 1. Setup initial local state (including a legacy tick = 1)
localStorage.setItem('ada-done', JSON.stringify(['ch0', 'ch1']));
localStorage.setItem('ada-ladder-v2', JSON.stringify({'98': 1, 'cf:659E': 2000, '200': 5000}));
localStorage.setItem('ada-deck', JSON.stringify({'q:s4:2': {n: 2, at: 3000}, 'q:s1:0': {n: 1, at: 1000}}));
localStorage.setItem('ada-endsem-date', '2026-11-28');

const exp = window.ADAStore.exportPayload();
assert(exp.app === 'ada-notebook', 'export app name must be ada-notebook');
assert(exp.schema === 1, 'export schema must be 1');
assert(typeof exp.exportedAt === 'string' && exp.exportedAt.includes('T'), 'exportedAt must be ISO timestamp');
assert(Array.isArray(exp.data['ada-done']) && exp.data['ada-done'].includes('ch0'), 'export includes ada-done');

// 2. Reject invalid JSON and wrong schema/app
const bad1 = window.ADAStore.validateImport('not json');
assert(!bad1.ok && bad1.error, 'rejects malformed json');

const bad2 = window.ADAStore.validateImport(JSON.stringify({app: 'other', schema: 1, data: {}}));
assert(!bad2.ok, 'rejects wrong app');

const bad3 = window.ADAStore.validateImport(JSON.stringify({app: 'ada-notebook', schema: 99, data: {}}));
assert(!bad3.ok, 'rejects wrong schema');

// 3. Merge rules (Review Focus #1 & #2):
// - '98' has local legacy tick (1 -> treated as 0), incoming has dated tick 1500 -> incoming wins (1500)
// - 'cf:659E' has local 2000, incoming has legacy 1 -> local 2000 wins
// - '200' has local 5000, incoming has 4000 -> local 5000 wins
// - 'cf:1418C' is new in incoming (6000) -> added
// - ada-done unions ['ch0', 'ch1'] with ['ch1', 'ch12', 'b0']
// - ada-deck merges by newest 'at'
const incoming = {
  app: 'ada-notebook',
  schema: 1,
  exportedAt: '2026-11-05T10:00:00.000Z',
  data: {
    'ada-done': ['ch1', 'ch12', 'b0'],
    'ada-ladder-v2': {'98': 1500, 'cf:659E': 1, '200': 4000, 'cf:1418C': 6000},
    'ada-deck': {'q:s4:2': {n: 1, at: 1000}, 'q:s1:0': {n: 4, at: 9000}, 'b:0:1': {n: 1, at: 2500, box: 2, due: 777000}, 'g:0': {n: 2, at: 10, box: 99, due: 'x'}},
    'ada-endsem-date': '2026-12-02'
  }
};

const v = window.ADAStore.validateImport(JSON.stringify(incoming));
assert(v.ok, 'validates incoming payload');
assert(v.summary.newStops === 2, 'summary counts 2 new stops (ch12, b0), got ' + v.summary.newStops);
assert(v.summary.newProblems === 1, 'summary counts 1 new ladder solve (cf:1418C), got ' + v.summary.newProblems);
assert(v.summary.newMistakes === 2, 'summary counts 2 new mistake cards (b:0:1, g:0), got ' + v.summary.newMistakes);

window.ADAStore.mergeImport(v.payload);

const doneAfter = JSON.parse(localStorage.getItem('ada-done'));
assert(doneAfter.length === 4 && doneAfter.includes('ch12') && doneAfter.includes('b0'), 'ada-done unioned');

const ladAfter = JSON.parse(localStorage.getItem('ada-ladder-v2'));
assert(ladAfter['98'] === 1500, 'dated tick beats legacy 1');
assert(ladAfter['cf:659E'] === 2000, 'newer local tick beats legacy 1');
assert(ladAfter['200'] === 5000, 'newer local tick beats older incoming');
assert(ladAfter['cf:1418C'] === 6000, 'new incoming problem added');

const deckAfter = JSON.parse(localStorage.getItem('ada-deck'));
assert(deckAfter['q:s4:2'].n === 2 && deckAfter['q:s4:2'].at === 3000, 'local newer mistake kept');
assert(deckAfter['q:s1:0'].n === 4 && deckAfter['q:s1:0'].at === 9000, 'incoming newer mistake wins');
assert(deckAfter['b:0:1'].n === 1, 'new incoming mistake added');
assert(deckAfter['b:0:1'].box === 2 && deckAfter['b:0:1'].due === 777000, 'spaced-repetition fields survive import');
assert(deckAfter['g:0'].n === 2 && !('box' in deckAfter['g:0']) && !('due' in deckAfter['g:0']), 'invalid box/due dropped, item kept');

// 4. Verify [SYNC-1]: ada-ladder-star and ada-mock3 / ada-mock-lc merge even when local already initialized empty state
localStorage.setItem('ada-ladder-star', JSON.stringify({'98': 1}));
localStorage.setItem('ada-mock3', JSON.stringify({m1: {res: {'0': 0, '1': 1}}}));
localStorage.setItem('ada-mock-lc', JSON.stringify({lc1: {res: {'a': 0}}}));

const incoming2 = {
  app: 'ada-notebook',
  schema: 1,
  exportedAt: '2026-11-05T12:00:00.000Z',
  data: {
    'ada-ladder-star': {'cf:659E': 1},
    'ada-mock3': {m1: {res: {'0': 2, '1': 0, '2': 1}}, m2: {res: {'0': 3}}},
    'ada-mock-lc': {lc1: {res: {'a': 2}}}
  }
};
const v2 = window.ADAStore.validateImport(JSON.stringify(incoming2));
assert(v2.ok, 'validates incoming2 payload');
window.ADAStore.mergeImport(v2.payload);

const starAfter = JSON.parse(localStorage.getItem('ada-ladder-star'));
assert(starAfter['98'] === 1 && starAfter['cf:659E'] === 1, 'ada-ladder-star merged');

const mockAfter = JSON.parse(localStorage.getItem('ada-mock3'));
assert(mockAfter.m1.res['0'] === 2 && mockAfter.m1.res['1'] === 1 && mockAfter.m1.res['2'] === 1, 'ada-mock3 per-subtask max score merged');
assert(mockAfter.m2 && mockAfter.m2.res['0'] === 3, 'ada-mock3 new mock entry merged');

const lcAfter = JSON.parse(localStorage.getItem('ada-mock-lc'));
assert(lcAfter.lc1.res['a'] === 2, 'ada-mock-lc max score merged');

// 5. Sandbox data (ada-sbx:<id>): optional export field, merge rules, old files, malformed input, caps
localStorage.clear();
const T0 = Date.now() - 100000;
const entryA = { code: 'print(1)\n', tests: [{ i: '1\n', o: '1' }], notes: 'idea A', at: T0 };
localStorage.setItem('ada-sbx:1068', JSON.stringify(entryA));
localStorage.setItem('ada-sbx:1069', JSON.stringify({ code: 'x = 2\n', tests: [{ i: '', o: '' }], notes: '' })); // legacy, no 'at'
localStorage.setItem('ada-sbx:1070', JSON.stringify({ code: '', tests: [{ i: '', o: '' }], notes: '' }));        // blank, not exported
localStorage.setItem('ada-sbx:abc', JSON.stringify(entryA));            // not a numeric id, ignored
localStorage.setItem('ada-sbx:2000', 'not json {');                    // unreadable, ignored
localStorage.setItem('ada-sbx-settings', JSON.stringify({ font: 20 })); // per-device prefs never exported
localStorage.setItem('ada-sbx-layout', JSON.stringify({ left: 30 }));
localStorage.setItem('ada-sbx-timer', JSON.stringify({ acc: 5, at: 0 }));

const expS = window.ADAStore.exportPayload();
assert(expS.schema === 1 && expS.app === 'ada-notebook', 'sandbox export keeps app and schema unchanged');
const sbxOut = expS.data['ada-sbx'];
assert(sbxOut && typeof sbxOut === 'object', 'export carries the optional ada-sbx field when sandbox data exists');
assert(Object.keys(sbxOut).sort().join(',') === '1068,1069', 'export has exactly the 2 real entries, got ' + Object.keys(sbxOut));
assert(sbxOut['1068'].code === 'print(1)\n' && sbxOut['1068'].notes === 'idea A' && sbxOut['1068'].at === T0 && sbxOut['1068'].tests[0].o === '1', 'export entry round-trips code, tests, notes, at');
assert(sbxOut['1069'].at === undefined, 'unstamped legacy entry exported without at');
const expText = JSON.stringify(expS);
assert(!expText.includes('ada-sbx-settings') && !expText.includes('ada-sbx-layout') && !expText.includes('ada-sbx-timer'), 'per-device sandbox prefs are not exported');

// Round trip into an empty browser
localStorage.clear();
const vS = window.ADAStore.validateImport(JSON.stringify(expS));
assert(vS.ok, 'file with ada-sbx validates');
assert(vS.summary.newSandbox === 2 && vS.summary.totalSandboxIncoming === 2 && vS.summary.skippedSandbox === 0, 'summary counts 2 new sandbox entries, got ' + JSON.stringify(vS.summary));
const mS = window.ADAStore.mergeImport(vS.payload);
assert(mS.sandboxApplied === 2, 'merge reports 2 sandbox entries applied');
assert(JSON.stringify(JSON.parse(localStorage.getItem('ada-sbx:1068'))) === JSON.stringify(entryA), 'sandbox entry restored exactly after round trip');
assert(JSON.parse(localStorage.getItem('ada-sbx:1069')).code === 'x = 2\n', 'legacy entry restored');
assert(localStorage.getItem('ada-sbx-settings') === null, 'import never creates per-device sandbox prefs');

// Importing again is idempotent
const mS2 = window.ADAStore.mergeImport(window.ADAStore.validateImport(JSON.stringify(expS)).payload);
assert(mS2.sandboxApplied === 0, 'second import changes nothing');

// OLD file without the field leaves existing sandbox data untouched (byte for byte)
const before = {};
for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('ada-sbx:')) before[k] = localStorage.getItem(k); }
const oldFile = { app: 'ada-notebook', schema: 1, exportedAt: '2026-11-05T10:00:00.000Z', data: { 'ada-done': ['ch1'], 'ada-ladder-v2': { '98': 100 } } };
const vOld = window.ADAStore.validateImport(JSON.stringify(oldFile));
assert(vOld.ok && vOld.summary.newSandbox === 0 && vOld.summary.totalSandboxIncoming === 0, 'old file validates with zero sandbox entries');
window.ADAStore.mergeImport(vOld.payload);
for (const k of Object.keys(before)) assert(localStorage.getItem(k) === before[k], 'old file left ' + k + ' untouched');
assert(Object.keys(before).length === 2, 'both sandbox entries still present after importing an old file');

// Merge rules on conflict: newer stamped wins; unstamped local is never overwritten; older incoming loses
const newer = { code: 'print(2)\n', tests: [{ i: '2\n', o: '2' }], notes: 'newer', at: T0 + 5000 };
const older = { code: 'print(0)\n', tests: [{ i: '', o: '' }], notes: 'older', at: T0 - 5000 };
const vC = window.ADAStore.validateImport(JSON.stringify({ app: 'ada-notebook', schema: 1, data: { 'ada-sbx': { '1068': newer, '1069': newer, '3000': older } } }));
assert(vC.summary.newSandbox === 2, 'newer stamped + brand new count as applicable (1068, 3000), got ' + vC.summary.newSandbox);
window.ADAStore.mergeImport(vC.payload);
assert(JSON.parse(localStorage.getItem('ada-sbx:1068')).notes === 'newer', 'newer stamped incoming replaces older stamped local');
assert(JSON.parse(localStorage.getItem('ada-sbx:1069')).code === 'x = 2\n', 'unstamped local entry is never replaced');
assert(JSON.parse(localStorage.getItem('ada-sbx:3000')).notes === 'older', 'problem missing locally is filled even from an older file');
const vD = window.ADAStore.validateImport(JSON.stringify({ app: 'ada-notebook', schema: 1, data: { 'ada-sbx': { '1068': older } } }));
window.ADAStore.mergeImport(vD.payload);
assert(JSON.parse(localStorage.getItem('ada-sbx:1068')).notes === 'newer', 'older stamped incoming does not replace newer local');

// Malformed and hostile data: sanitized, never throws, never writes junk keys
localStorage.clear();
const huge = 'x'.repeat(200001);
const bad = {
  'constructor': { code: 'evil' },
  '12abc': { code: 'evil' },
  '../etc': { code: 'evil' },
  '4001': 'a string',
  '4002': [1, 2, 3],
  '4003': { code: 12345, tests: 'nope', notes: { a: 1 } },
  '4004': { code: huge, tests: [], notes: '' },
  '4005': { code: 'ok = 1\n', tests: [null, 7, { i: 5, o: ['x'] }, { i: 'in', o: 'out' }], notes: 'n', at: 'soon', extra: 'dropped' },
  '4006': { code: 'future\n', tests: [], notes: '', at: 9e15 },
  '4007': { code: 'many\n', tests: Array.from({ length: 80 }, (_, n) => ({ i: String(n), o: '' })), notes: '' }
};
let threw = false, vB;
try {
  // JSON.parse (unlike an object literal) creates a real own "__proto__" key, as a hostile file would
  const hostile = JSON.stringify(bad).replace('{', '{"__proto__":{"code":"evil","tests":[],"notes":""},');
  vB = window.ADAStore.validateImport('{"app":"ada-notebook","schema":1,"data":{"ada-sbx":' + hostile + '}}');
  window.ADAStore.mergeImport(vB.payload);
} catch (e) { threw = true; console.error(e); }
assert(!threw && vB.ok, 'malformed sandbox data does not throw');
assert(vB.summary.skippedSandbox === 3, 'reports 3 skipped entries (a string, an array, an oversize one), got ' + vB.summary.skippedSandbox);
const keysAfter = []; for (let i = 0; i < localStorage.length; i++) keysAfter.push(localStorage.key(i));
assert(!keysAfter.some(k => /evil|abc|etc|constructor|proto/.test(k)), 'no hostile ids written: ' + keysAfter);
assert(localStorage.getItem('ada-sbx:4004') === null, 'oversize code entry rejected');
assert(localStorage.getItem('ada-sbx:4003') === null, 'wrong-typed entry becomes blank and is not stored');
const e5 = JSON.parse(localStorage.getItem('ada-sbx:4005'));
assert(e5.code === 'ok = 1\n' && e5.notes === 'n' && e5.tests.length === 2 && e5.tests[0].i === '' && e5.tests[1].o === 'out', 'bad test rows are sanitized');
assert(e5.at === undefined && e5.extra === undefined, 'non-numeric at and unknown fields are dropped');
assert(JSON.parse(localStorage.getItem('ada-sbx:4006')).at <= Date.now(), 'future timestamps are clamped to now');
assert(JSON.parse(localStorage.getItem('ada-sbx:4007')).tests.length === 50, 'test cases are capped at 50');

// Non-object ada-sbx values are ignored and leave local data alone
localStorage.clear();
localStorage.setItem('ada-sbx:5000', JSON.stringify({ code: 'keep\n', tests: [{ i: '', o: '' }], notes: '', at: T0 }));
['str', 5, null, [1, 2], true].forEach(function (junk) {
  const vJ = window.ADAStore.validateImport(JSON.stringify({ app: 'ada-notebook', schema: 1, data: { 'ada-sbx': junk } }));
  assert(vJ.ok && vJ.summary.newSandbox === 0, 'junk ada-sbx value ' + JSON.stringify(junk) + ' is ignored');
  window.ADAStore.mergeImport(vJ.payload);
});
assert(JSON.parse(localStorage.getItem('ada-sbx:5000')).code === 'keep\n', 'junk ada-sbx values leave local sandbox data untouched');

// Export with no sandbox data omits the field entirely
localStorage.clear();
assert(!('ada-sbx' in window.ADAStore.exportPayload().data), 'no ada-sbx field when there is no sandbox data');

console.log('ALL STORE TESTS PASSED');
"""
    res = subprocess.run(['node', '-e', node_test, STORE_JS], capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stdout)
        print(res.stderr)
        sys.exit(res.returncode)
    print(res.stdout.strip())

if __name__ == '__main__':
    main()


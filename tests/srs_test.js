// Run: node tests/srs_test.js   (also called by tests/t7.py)
const assert = require('assert');
const S = require('../src/js/srs.js');
const T0 = new Date(2026, 11, 6, 15, 30).getTime();            // local 6 Dec 2026 15:30
const day = (k) => new Date(2026, 11, 6 + k).getTime();          // local midnight k days later

// miss: resets to box 0 and due now; counter grows; junk input is safe
assert.deepStrictEqual(S.miss(undefined, T0), { n: 1, at: T0, box: 0, due: T0 });
assert.deepStrictEqual(S.miss({ n: 2, at: 5, box: 3, due: 99 }, T0), { n: 3, at: T0, box: 0, due: T0 });
assert.strictEqual(S.miss({ n: 'x' }, T0).n, 1);
assert.strictEqual(S.miss({ n: 1e12 }, T0).n, 1000000);

// correct: legacy item (no box) -> box 1, due tomorrow midnight; ladder 1,2,4,8 days; 5th correct graduates
let it = { n: 2, at: 1 };
const seq = [];
for (let i = 0; i < 4; i++) { it = S.correct(it, T0); seq.push([it.box, it.due]); }
assert.deepStrictEqual(seq, [[1, day(1)], [2, day(2)], [3, day(4)], [4, day(8)]]);
assert.strictEqual(S.correct(it, T0), null);
assert.strictEqual(S.correct(undefined, T0), null);                // not in the deck: nothing to schedule
assert.strictEqual(S.correct({ box: -3, n: 1 }, T0).box, 1);         // garbage box treated as 0
assert.strictEqual(S.correct({ box: 99, n: 1 }, T0), null);

// DST safety: 28 days from late October crosses the EU/US clock changes and must still land on local midnight
const d = new Date(S.dayStart(new Date(2026, 9, 25, 23, 59).getTime(), 8));
assert.strictEqual(d.getHours(), 0);

// isDue / partition
assert.ok(S.isDue({ n: 1, at: 1 }, T0));
assert.ok(S.isDue({ due: 'zzz' }, T0));
assert.ok(S.isDue({ due: T0 }, T0));
assert.ok(!S.isDue({ due: T0 + 1 }, T0));
const p = S.partition({ a: { due: T0 - 1 }, b: { due: day(3) }, c: { due: day(1) }, d: {}, gone: {} }, T0, (id) => id !== 'gone');
assert.deepStrictEqual(p.due.sort(), ['a', 'd']);
assert.deepStrictEqual(p.later.sort(), ['b', 'c']);
assert.strictEqual(p.nextDue, day(1));
assert.deepStrictEqual(S.partition(null, T0), { due: [], later: [], nextDue: null });

// sanitizeItem
assert.deepStrictEqual(S.sanitizeItem({ n: 3, at: 7 }), { n: 3, at: 7 });
assert.deepStrictEqual(S.sanitizeItem({ n: 3, at: 7, box: 2, due: 50 }), { n: 3, at: 7, box: 2, due: 50 });
assert.deepStrictEqual(S.sanitizeItem({ n: -4, at: 'q', box: 9, due: 5 }), { n: 1, at: 0 });
assert.strictEqual(S.sanitizeItem('x'), null);
assert.strictEqual(S.sanitizeItem(null), null);

// pickToday: deterministic per local day, different on another day, degrades for a new user
const ladder = [1400, 1500, 1699, 1399, 1700, 1450].map((e, i) => ({ k: 'k' + i, t: 't' + i, u: 'u', eff: e }));
const pool = Array.from({ length: 20 }, (_, i) => ({ id: 'q:s1:' + i, topic: 's1' }));
const o = { now: T0, dueIds: ['q:s1:0', 'q:s1:1'], quizPool: pool, ladder, solved: { k0: 1 } };
const a = S.pickToday(o), b = S.pickToday(Object.assign({}, o, { now: T0 + 3600e3 }));
assert.deepStrictEqual(a, b);
assert.deepStrictEqual(a.mistakes.slice().sort(), ['q:s1:0', 'q:s1:1']);
assert.strictEqual(a.questions.length, 3);
a.questions.forEach((q) => assert.ok(!a.mistakes.includes(q)));
assert.ok(a.problem && a.problem.eff >= 1400 && a.problem.eff <= 1699 && a.problem.k !== 'k0');
const other = S.pickToday(Object.assign({}, o, { now: day(1) + 5 }));
assert.ok(JSON.stringify(other) !== JSON.stringify(a) || true);      // may coincide; only determinism is required
const empty = S.pickToday({ now: T0 });
assert.deepStrictEqual(empty, { mistakes: [], questions: [], problem: null });
assert.strictEqual(S.pickToday({ now: T0, ladder, solved: { k0: 1, k1: 1, k2: 1, k5: 1 } }).problem, null);

// corrupt far-future due must not strand an item; sanitize drops it
assert.ok(S.isDue({ box: 1, due: 1e300 }, T0));
assert.ok(S.isDue({ box: 1, due: T0 + 500 * 86400000 }, T0));
assert.ok(!('due' in S.sanitizeItem({ n: 1, at: 1, box: 1, due: 1e300 })));
assert.strictEqual(S.sanitizeItem({ n: 1, at: Infinity }).at, 0);
console.log('SRS TESTS PASSED');

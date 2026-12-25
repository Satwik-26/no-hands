import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as C from './core.js';
import { SQL_SKILLS as SKILLS, codeOf, fillAnswer, HOLE } from './content.js';
const initSqlJs = (m => { const x = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', '__filename', m)(x, x.exports, createRequire(import.meta.url), '', ''); return x.exports; })((await import('node:fs')).readFileSync(new URL('./vendor/sql-wasm-inline.js', import.meta.url), 'utf8'));
const SQL = await initSqlJs();
const find = process.argv.includes('--find');

// every query that has a right answer, and what it asks for
const all = SKILLS.flatMap(s => [
  ...s.watch.map((w, i) => ({ at: `${s.id} watch ${i}`, sql: w[0] })),
  { at: `${s.id} fill`, sql: fillAnswer(s.fill.code), ordered: s.id === 'order' },
  { at: `${s.id} order`, sql: codeOf(s.order), ordered: s.id === 'order' },
  ...s.alone.map((a, i) => ({ at: `${s.id} alone ${i}`, sql: codeOf(a), ordered: a.ordered }))]);
const flipped = d => ({ riders: [...d.riders].reverse(), bikes: [...d.bikes].reverse(), rides: [...d.rides].reverse() });
function problem(seed) {
  const d = C.makeData(seed);
  for (const x of all) {
    const a = C.run(SQL, d, x.sql);
    if (a.error) return `${x.at}: ${a.error}`;
    if (!a.rows.length) return `${x.at}: empty`;
    if (!/watch/.test(x.at) && !C.compare(C.run(SQL, flipped(d), x.sql), a, x.ordered).ok) return `${x.at}: answer depends on ties`;
  }
  // leaving out a filter line must change the answer, or the question tests nothing
  for (const s of SKILLS) for (const [i, a] of s.alone.entries()) for (const [j, l] of a.lines.entries()) {
    if (!/^\s*(WHERE|AND|HAVING|LIMIT)/.test(l[0])) continue;
    let sql = a.lines.filter((_, k) => k !== j).map(x => x[0]).join('\n');
    if (/^\s*WHERE/.test(l[0])) sql = sql.replace(/\n\s*AND/, '\nWHERE');
    const g = C.run(SQL, d, sql);
    if (!g.error && C.compare(g, C.run(SQL, d, codeOf(a)), a.ordered).ok) return `${s.id} alone ${i}: "${l[0].trim()}" changes nothing`;
  }
}
if (find) { const ok = [], why = {}; for (let i = 1; i < 6000 && ok.length < 16; i++) { const p = problem(i); p ? why[p] = (why[p] || 0) + 1 : ok.push(i); } console.log(ok.join(', ')); console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 12)); process.exit(); }

assert(C.SEEDS.length >= 8);
for (const seed of C.SEEDS) assert.equal(problem(seed), undefined, 'seed ' + seed);

for (const s of SKILLS) {
  assert.equal(s.alone.length, 3);
  // gaps: the wrong chip must not also pass
  const gaps = s.fill.code.match(new RegExp(HOLE, 'g'));
  assert.equal(gaps.length, 3, s.id);
  for (const g of gaps) {
    const [, , wrong] = g.match(HOLE);
    const bad = fillAnswer(s.fill.code.replace(g, wrong));
    assert(C.SEEDS.every(x => !C.check(SQL, x, bad, fillAnswer(s.fill.code), s.id === 'order').ok), `${s.id} fill accepts ${wrong}`);
  }
  for (const a of s.alone) for (const seed of C.SEEDS) assert(C.check(SQL, seed, codeOf(a), codeOf(a), a.ordered).ok);
}

// typing in an answer read off the table fails
const seed = C.SEEDS[0], total = C.run(SQL, C.makeData(seed), 'SELECT SUM(km) FROM rides').rows[0][0];
assert.match(C.check(SQL, seed, 'SELECT ' + total, 'SELECT SUM(km) FROM rides').msg, /fresh data/);
assert.match(C.check(SQL, seed, 'SELECT nam FROM riders', 'SELECT name FROM riders').msg, /no column called nam in/);
assert.match(C.check(SQL, seed, 'SELECT km, ride_id FROM rides', 'SELECT ride_id, km FROM rides').msg, /columns are in a different order/);
assert.match(C.check(SQL, seed, 'SELECT ride_id FROM rides ORDER BY km', 'SELECT ride_id FROM rides ORDER BY km DESC', 1).msg, /wrong order/);
assert.match(C.check(SQL, seed, 'SELECT rider_id FROM rides WHERE SUM(km)>1', 'SELECT 1').msg, /HAVING/);
assert.match(C.check(SQL, seed, '', 'SELECT 1').msg, /Nothing/);
assert.equal(C.run(SQL, C.makeData(seed), 'WITH RECURSIVE a(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM a) SELECT x FROM a').more, true);
C.run(SQL, C.makeData(seed), 'DROP TABLE rides'); assert(C.run(SQL, C.makeData(seed), 'SELECT * FROM rides').rows.length === 24);

// schedule: solo needs a second pass on a later day, a miss loses it
const st = C.fresh(), D = '2027-01-11';
assert.equal(C.record(st, 'where', true, D, 1), false); assert.equal(st.skills.where.due, '2027-01-12');
assert.equal(C.record(st, 'where', true, D, 2), false);
assert.equal(C.record(st, 'where', true, '2027-01-12', 3), true); assert.equal(st.skills.where.due, '2027-01-15');
C.record(st, 'where', true, '2027-01-13', 3); assert.equal(st.skills.where.due, '2027-01-15'); // early practice doesn't stretch the gap
C.record(st, 'where', false, '2027-01-15', 4); assert.equal(st.skills.where.solo, false);
assert.equal(C.record(st, 'where', true, '2027-01-15', 5), false); assert.equal(C.record(st, 'where', true, '2027-01-16', 6), true);
assert.deepEqual(C.plan(C.fresh(), D, () => 0).map(x => x.k), ['watch', 'fill', 'order', 'alone']);
assert.deepEqual(C.plan(st, '2027-01-30', () => 0).map(x => x.id + ' ' + x.k), ['where alone', 'order watch', 'order fill', 'order order', 'order alone']);

assert.deepEqual(C.plan(st, '2027-01-30', () => 0, 'py').map(x => x.id + ' ' + x.k), ['where alone', 'py-func watch', 'py-func fill', 'py-func order', 'py-func alone']);
assert.equal(new Set(C.SKILLS.map(s => s.id)).size, C.SKILLS.length); assert(C.TRACKS.py.skills.every(s => C.trackOf(s.id) === 'py') && Object.entries(C.TRACKS).every(([t, x]) => x.skills.length === 10 && x.skills.every(s => C.trackOf(s.id) === t)));

// streak: Mon 11 Jan 2027
assert.equal(C.monday('2027-01-17'), '2027-01-11');
assert.deepEqual(C.streak([], D), { n: 0, spare: 2 });
assert.deepEqual(C.streak(['2027-01-11', '2027-01-13'], '2027-01-14'), { n: 2, spare: 1 });
assert.equal(C.streak(['2027-01-11', '2027-01-15'], '2027-01-15').n, 1); // three missed in one week
assert.equal(C.streak(['2027-01-15', '2027-01-20'], '2027-01-20').n, 2); // two missed in each of two weeks
const m = C.merge({ ...C.fresh(), days: ['a'], skills: { x: { t: 1 } } }, { ...C.fresh(), days: ['b'], skills: { x: { t: 2 }, y: { t: 1 } } });
assert.deepEqual([m.days, m.skills.x.t, !!m.skills.y], [['a', 'b'], 2, true]);
const T0 = new Date(2027, 0, 10, 12).getTime(), sk = o => ({ step: 1, solo: false, lvl: 0, pass: null, due: null, n: 0, t: 0, ...o }), S = (skills, days, wiped = 0) => ({ ...C.fresh(), skills, days, wiped });
const pair = [S({ x: sk({ step: 4, n: 2, t: 5 }), z: sk({ step: 3, t: 5 }) }, ['2027-01-01']), S({ x: sk({ step: 2, n: 0, t: 9 }), z: sk({ step: 1, t: 9 }) }, ['2027-01-02'])];
for (const [a, b] of [pair, [...pair].reverse()]) { const r = C.merge(a, b); assert.deepEqual([r.skills.x.step, r.skills.x.n, r.skills.z.step, r.skills.z.t, r.days.length], [4, 2, 3, 9, 2], 'a device that was behind can’t undo progress'); assert.deepEqual(C.merge(r, b), r); }
const wiped = C.merge(S({}, [], T0), S({ old: sk({ t: T0 - 1 }), after: sk({ t: T0 + 1 }) }, ['2027-01-09', '2027-01-10', '2027-01-11']));
assert.deepEqual([Object.keys(wiped.skills), wiped.days, wiped.wiped], [['after'], ['2027-01-10', '2027-01-11'], T0], 'erasing on one device erases older rides everywhere');
console.log(`ok: ${all.length} queries on ${C.SEEDS.length} data sets`);

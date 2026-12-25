// Data, checking, schedule. No page code, so test.mjs can run it all.
import { SQL_SKILLS } from './content.js';
import { PY_SKILLS } from './content-py.js';
import { ALGO_SKILLS } from './content-algo.js';
import { ML_SKILLS } from './content-ml.js';

// Every track but SQL runs on Python.
export const TRACKS = {
  sql: { name: 'SQL', title: 'Write SQL', kind: 'SQL', skills: SQL_SKILLS },
  py: { name: 'Python', title: 'Write Python', kind: 'Python', skills: PY_SKILLS },
  al: { name: 'Algorithms', title: 'Solve problems', kind: 'algorithm', skills: ALGO_SKILLS, first: 'Easier once you’ve done the Python track.' },
  ml: { name: 'ML', title: 'Do stats and ML', kind: 'stats and ML', skills: ML_SKILLS, first: 'In plain Python, so easier after that track.' }
};
export const SKILLS = Object.values(TRACKS).flatMap(t => t.skills);
export const trackOf = id => id.match(/^(py|al|ml)-/)?.[1] || 'sql';

export const TABLES = { riders: ['rider_id', 'name', 'city', 'plan'], bikes: ['bike_id', 'model', 'kind', 'price'], rides: ['ride_id', 'rider_id', 'bike_id', 'day', 'km'] };
// Practice data comes from these seeds. test.mjs proves every question works on all of them.
export const SEEDS = [4, 14, 15, 18, 22, 32, 36, 39, 40, 43, 44, 47];
export const MAX_ROWS = 400;

export function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function shuffle(list, r) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function makeData(seed) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)];
  const cities = shuffle(['Bangkok', 'Bangkok', 'Bangkok', 'Delhi', 'Delhi', 'Delhi', 'Tokyo', pick(['Tokyo', 'Delhi'])], r);
  const plans = shuffle(['year', 'year', 'month', 'month', 'day', 'day', pick(['year', 'month']), null], r);
  const riders = shuffle(['Mia', 'Ken', 'Ravi', 'Lena', 'Aom', 'Sam', 'Noor', 'Theo'], r).map((n, i) => [i + 1, n, cities[i], plans[i]]);
  const prices = shuffle([9, 12, 14, 16, 18, 22, 25, 28, 32], r);
  const bikes = shuffle([['Comet', 'road'], ['Swift', 'road'], ['Pebble', 'city'], ['Nimbus', 'city'], ['Dune', 'mountain']], r).map(([m, k], i) => [i + 1, m, k, prices[i]]);
  const active = shuffle([1, 2, 3, 4, 5, 6, 7, 8], r).slice(0, 6), used = [1, ...shuffle([2, 3, 4, 5], r).slice(0, 3)];
  const kms = shuffle(Array.from({ length: 56 }, (_, i) => i + 4), r);
  const rides = Array.from({ length: 24 }, (_, i) => [i + 1, i < 12 ? active[i % 6] : pick(active), i < 8 ? used[i % 4] : pick(used), '2027-03-' + String(1 + i).padStart(2, '0'), kms[i]]);
  return { riders, bikes, rides };
}

export function openDb(SQL, data) {
  const db = new SQL.Database();
  for (const [t, cols] of Object.entries(TABLES)) {
    db.run(`CREATE TABLE ${t}(${cols.join(',')})`);
    const st = db.prepare(`INSERT INTO ${t} VALUES (${cols.map(() => '?').join(',')})`);
    data[t].forEach(row => st.run(row));
    st.free();
  }
  return db;
}

export function run(SQL, data, sql) {
  const db = openDb(SQL, data);
  try {
    const st = db.prepare(sql);
    const cols = st.getColumnNames(), rows = [];
    while (rows.length <= MAX_ROWS && st.step()) rows.push(st.get());
    st.free();
    if (!cols.length) return { error: 'That ran, but it gave no result. Start with SELECT.' };
    return { cols, rows: rows.slice(0, MAX_ROWS), more: rows.length > MAX_ROWS };
  } catch (e) { return { error: plainError(String(e.message || e), sql) }; } finally { db.close(); }
}

export function plainError(m, sql) {
  let x;
  if (!sql.trim()) return 'Nothing to run yet.';
  if (x = m.match(/no such column: (.+)/)) return `There’s no column called ${x[1]} in the tables you used. Check the spelling, and put text in single quotes.`;
  if (x = m.match(/no such table: (.+)/)) return `There’s no table called ${x[1]}. The tables are riders, bikes and rides.`;
  if (x = m.match(/ambiguous column name: (.+)/)) return `${x[1]} is in more than one table. Say which, like rides.${x[1].split('.').pop()}.`;
  if (x = m.match(/near "(.+?)": syntax error/)) return `SQL got stuck at “${x[1]}”. The mistake is usually just before it: a missing comma, or lines in the wrong order.`;
  if (/incomplete input/.test(m)) return 'The query stops too early. Look for a missing bracket, a missing END, or a last line with nothing after it.';
  if (/misuse of aggregate/.test(m)) return 'WHERE runs before groups exist, so it can’t use SUM or COUNT. Use HAVING for that.';
  if (/HAVING clause on a non-aggregate/.test(m)) return 'HAVING needs a GROUP BY before it.';
  if (/unrecognized token/.test(m)) return 'There’s a stray character or a quote that never closes.';
  return m[0].toUpperCase() + m.slice(1) + '.';
}

const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= (Number.isInteger(a) && Number.isInteger(b) ? 0 : 0.051) : a === b;
const sameRow = (a, b) => a.length === b.length && a.every((v, i) => same(v, b[i]));
const matched = (got, want) => { const left = [...want]; return got.map(r => { const i = left.findIndex(w => sameRow(r, w)); if (i < 0) return false; left.splice(i, 1); return true; }); };
const s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function compare(got, want, ordered) {
  if (got.error) return { ok: false, broke: true, msg: got.error };
  if (got.cols.length !== want.cols.length) return { ok: false, msg: `You’re showing ${s(got.cols.length, 'column')}. The question asks for ${want.cols.length}.` };
  const good = matched(got.rows, want.rows), hits = good.filter(Boolean).length;
  if (hits === want.rows.length && got.rows.length === want.rows.length) {
    if (!ordered || got.rows.every((r, i) => sameRow(r, want.rows[i]))) return { ok: true };
    return { ok: false, good, msg: 'Right rows, wrong order. Check your ORDER BY.' };
  }
  const flip = r => [...r].map(v => typeof v === 'number' ? +v.toFixed(1) : v).map(String).sort().join('|');
  if (got.cols.length > 1 && got.rows.map(flip).sort().join() === want.rows.map(flip).sort().join()) return { ok: false, good, msg: 'Right data, but the columns are in a different order from the question.' };
  if (got.rows.length !== want.rows.length) return { ok: false, good, msg: `You got ${got.more ? 'more than ' + MAX_ROWS + ' rows' : s(got.rows.length, 'row')}. The answer has ${want.rows.length}.` };
  return { ok: false, good, msg: hits ? `Close. ${hits} of ${s(want.rows.length, 'row')} ${hits === 1 ? 'is' : 'are'} right.` : 'Right number of rows, but the values are off.' };
}

// Checks on the data you can see, then on data you can't, so typing in an answer you read off the table fails.
export function check(SQL, seed, sql, answer, ordered) {
  const d = makeData(seed), got = run(SQL, d, sql), res = compare(got, run(SQL, d, answer), ordered);
  if (!res.ok) return { ...res, got };
  const h = makeData(SEEDS[(SEEDS.indexOf(seed) + 1) % SEEDS.length]);
  if (!compare(run(SQL, h, sql), run(SQL, h, answer), ordered).ok) return { ok: false, got, msg: 'It works on this data, but not on fresh data. Did you type in something you read off the table?' };
  return { ok: true, got };
}

// What sqlworker.js can be asked to do with a query someone typed.
export const sqlOps = {
  run: (SQL, { seed, sql }) => run(SQL, makeData(seed), sql),
  check: (SQL, { seed, sql, answer, ordered }) => check(SQL, seed, sql, answer, ordered)
};

// Dates are local YYYY-MM-DD strings.
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (day, n) => { const [y, m, d] = day.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
const weekday = day => { const [y, m, d] = day.split('-').map(Number); return (new Date(y, m - 1, d).getDay() + 6) % 7; };
export const monday = day => addDays(day, -weekday(day));

export const GAPS = [1, 3, 7, 14, 30, 60];
export const fresh = () => ({ v: 1, skills: {}, days: [], sound: true, track: 'sql' });
export const skill = (st, id) => st.skills[id] || { step: 0, solo: false, lvl: 0, pass: null, due: null, n: 0, t: 0 };

// ok = wrote it alone without opening the solution
export function record(st, id, ok, today, now) {
  const k = { ...skill(st, id), t: now }, was = k.solo;
  k.n++;
  if (!ok) Object.assign(k, { solo: false, lvl: 0, pass: null, due: addDays(today, 1) });
  else if (!k.pass) Object.assign(k, { step: 4, pass: today, due: addDays(today, GAPS[0]) });
  else if (k.pass < today && k.due <= today) { k.lvl = Math.min(k.lvl + 1, GAPS.length - 1); Object.assign(k, { step: 4, solo: true, pass: today, due: addDays(today, GAPS[k.lvl]) }); }
  st.skills[id] = k;
  return k.solo && !was;
}
export const isDue = (k, today) => k.due && k.due <= today;

// Skills that are due come back from every track. New ones come from the track you picked.
export function plan(st, today, pickN, track = 'sql') {
  const mine = TRACKS[track].skills;
  const due = SKILLS.filter(x => isDue(skill(st, x.id), today)).sort((a, b) => skill(st, a.id).due < skill(st, b.id).due ? -1 : 1).slice(0, 3);
  const items = due.map(x => aloneItem(st, x.id, pickN, true));
  const next = mine.find(x => skill(st, x.id).step < 4 && !due.includes(x));
  if (next) items.push(...lesson(st, next.id, pickN));
  if (!items.length) mine.slice().sort((a, b) => skill(st, a.id).t - skill(st, b.id).t).slice(0, 2).forEach(x => items.push(aloneItem(st, x.id, pickN, true)));
  return items;
}
export const aloneItem = (st, id, pickN, review) => ({ id, k: 'alone', task: skill(st, id).n % 3, seed: SEEDS[pickN(SEEDS.length)], review: !!review });
export function lesson(st, id, pickN, from) {
  const at = from ?? skill(st, id).step % 4;
  return ['watch', 'fill', 'order'].slice(at).map(k => ({ id, k, seed: SEEDS[pickN(SEEDS.length)] })).concat(aloneItem(st, id, pickN));
}

// Two missed days a week are forgiven. Today only counts once it is done.
export function streak(days, today) {
  const on = new Set(days), first = [...days].sort()[0], used = {};
  let n = on.has(today) ? 1 : 0;
  if (!first) return { n: 0, spare: 2 };
  let ended = false;
  for (let d = addDays(today, -1); d >= first; d = addDays(d, -1)) {
    if (on.has(d)) { n++; continue; }
    const w = monday(d); used[w] = (used[w] || 0) + 1;
    if (used[w] > 2) { ended = true; break; }
  }
  return { n, spare: ended && !n ? 2 : Math.max(0, 2 - (used[monday(today)] || 0)) };
}

export function merge(a, b) {
  // Whatever was there before the last "erase" on any device goes.
  const wiped = Math.max(a.wiped || 0, b.wiped || 0), wipeDay = wiped && iso(new Date(wiped));
  const left = x => {
    if ((x.wiped || 0) === wiped) return x;
    const skills = Object.fromEntries(Object.entries(x.skills).filter(([, k]) => k.t > wiped));
    return { skills, days: x.days.filter(d => d > wipeDay || (d === wipeDay && Object.keys(skills).length)) };
  };
  const x = left(a), y = left(b), out = { ...fresh(), ...a, wiped, skills: { ...x.skills }, days: [...new Set([...x.days, ...y.days])].sort() };
  // More tries alone wins, so a device that was behind can't undo a skill. On a tie the latest wins, but steps never go back.
  for (const [id, k] of Object.entries(y.skills)) {
    const mine = out.skills[id];
    if (!mine) { out.skills[id] = k; continue; }
    const n = (k.n || 0) - (mine.n || 0), best = n > 0 || (!n && k.t > mine.t) ? k : mine;
    out.skills[id] = n ? best : { ...best, step: Math.max(k.step || 0, mine.step || 0) };
  }
  return out;
}
export const valid = x => !!x && x.v === 1 && typeof x.skills === 'object' && Array.isArray(x.days);

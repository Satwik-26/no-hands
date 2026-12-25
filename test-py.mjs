// Runs every Python answer for real. Give it skill ids to check only those. --make also saves the steps and example answers the page shows before Python has loaded.
import assert from 'node:assert/strict';
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
import { execFile } from 'node:child_process';
import { codeOf, fillAnswer, HOLE } from './content.js';
import { SEEDS, TRACKS } from './core.js';
import { start } from './pyload.js';

const ALL = Object.entries(TRACKS).filter(([t]) => t !== 'sql').flatMap(([, t]) => t.skills), ids = process.argv.filter(a => ALL.some(s => s.id === a));
if (!ids.length) { // share the skills out, because one process takes minutes
  const n = Math.min(cpus().length, 8), make = process.argv.includes('--make');
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => execFile(process.execPath, [fileURLToPath(import.meta.url), ...ALL.filter((_, i) => i % n === k).map(s => s.id)], { maxBuffer: 1e8 }, (e, out, err) => e ? no(new Error(err.slice(-900))) : ok(JSON.parse(out.split('MADE').at(-1)))))));
  const made = { steps: {}, eg: {} };
  for (const s of ALL) for (const p of parts) for (const k of ['steps', 'eg']) for (const [id, v] of Object.entries(p[k])) if (id.split(' ')[0] === s.id) made[k][id] = v;
  const file = new URL('./py-made.js', import.meta.url), text = '// Made by `npm run make`. Don’t edit.\nexport const MADE = ' + JSON.stringify(made) + ';\n';
  if (make) writeFileSync(file, text);
  assert(existsSync(file) && readFileSync(file, 'utf8') === text, 'py-made.js is out of date, run npm run make');
  console.log(`ok: ${ALL.length} skills, ${Object.keys(made.eg).length} tasks on ${SEEDS.length} seeds`);
  process.exit();
}
const dir = fileURLToPath(new URL('./vendor/py/', import.meta.url));
const ask = await start(null, { indexURL: dir });
const check = (code, t, answer, seed = SEEDS[0]) => ask('check', { code, task: { eg: t.eg, gen: t.gen, answer }, seed });

const PY_SKILLS = ids.map(id => ALL.find(s => s.id === id));
const SPARE = ['return None', 'best = None', 'if n - 1 not in have:']; // clearer or faster, but the answer is the same without them
const made = { steps: {}, eg: {} };
for (const s of PY_SKILLS) {
  const w = s.watch, tr = ask('trace', { code: w.code, use: w.call });
  assert.equal(tr.error, null, s.id); assert.equal(tr.value, String(w.guess[0]), s.id + ' guess'); assert.equal(new Set(w.guess).size, 3);
  tr.steps.forEach(x => assert(w.notes[x.line], `${s.id} watch has no note for line ${x.line}`));
  assert('back' in tr.steps.at(-1)); assert(tr.steps.length < 30, s.id + ' too many steps');
  made.steps[s.id] = tr.steps;
  assert.equal(s.alone.length, 3);
  const tasks = [['fill', s.fill, fillAnswer(s.fill.code)], ['order', s.order, codeOf(s.order)], ...s.alone.map((a, i) => ['alone' + i, a, codeOf(a)])];
  for (const [k, t, answer] of tasks) {
    for (const seed of SEEDS) { const r = check(answer, t, answer, seed); assert(r.ok, `${s.id} ${k}: ${r.msg}`); made.eg[`${s.id} ${k}`] = r.rows.map(x => [x.call, x.want]); }
    // leaving out any line must fail, or the calls test too little
    const L = answer.split('\n');
    for (let i = 1; i < L.length; i++) if (L[i].trim() && !SPARE.includes(L[i].trim())) for (const seed of SEEDS) assert(!check(L.filter((_, j) => j !== i).join('\n'), t, answer, seed).ok, `${s.id} ${k} passes without "${L[i].trim()}"`);
  }
  const gaps = s.fill.code.match(new RegExp(HOLE, 'g')); assert.equal(gaps.length, 3, s.id);
  for (const g of gaps) { const wrong = g.match(HOLE)[2]; for (const seed of SEEDS) assert(!check(fillAnswer(s.fill.code.replace(g, () => wrong)), s.fill, fillAnswer(s.fill.code), seed).ok, `${s.id} fill accepts ${wrong}`); }
}

// what the learner is told
const T = { eg: ['f(2)', 'f(3)'], gen: "f'f({r.randint(5, 90)})'" }, A = 'def f(n):\n    return n * 2', no = (code, re, t = T, a = A) => { const r = check(code, t, a); assert(!r.ok); assert.match(r.msg, re); return r; };
no('', /Nothing to run/);
no('def f(n):\n    print(n * 2)', /printed the answer/);
no('def f(n):\n    n * 2', /None/);
no('def f(n)\n    return n', /Line 1 needs a :/);
no('def f(n):\nreturn n', /Line 2 should be pushed in/);
no('def f(n):\n    return (n * 2', /\( on line 2 was never closed/);
no('def f(n):\n    return m * 2', /Line 2 uses m before/);
no('def g(n):\n    return n * 2', /nothing called f/);
no('def f(n):\n    return [n]', /gave back a list\. The answer should be a number/);
no('def f(n):\n    return {}[n]', /Line 2 looks up 2.*KeyError/);
no('def f(n):\n    return {2: 4, 3: 6}.get(n)', /examples pass, but a new one/);
no('def f(n):\n    while True:\n        n += 1', /never ends/);
no('while True:\n    pass', /never ends/);
no('def f(n):\n    return f(n)', /never stops/);
no('def f(n):\n    return int(input())', /isn’t needed/);
no('def f(n):\n    return n * 2 == 4', /True or False/);
no('def f(n):\n    raise SystemExit', /SystemExit/);
assert(check('from collections import Counter\ndef f(n):\n    return int(n * 2.0)', T, A).ok);
assert(check('def f(s):\n    from collections import Counter\n    return Counter(s)', { eg: ["f('aab')"], gen: "\"f('xyz')\"" }, 'def f(s):\n    return {c: s.count(c) for c in s}').ok, 'a Counter is a dictionary');
const bad = ask('trace', { code: 'def f(n):\n    a = 1\n    return a[0]', use: 'f(1)' });
assert('error' in bad.steps.at(-1)); assert.equal(bad.steps.at(-1).line, 3); assert.match(bad.error, /TypeError/);

console.log('MADE' + JSON.stringify(made));

import { codeOf, fillAnswer, HOLE } from './content.js';
import * as C from './core.js';
import * as PY from './py.js';
import * as ACC from './account.js';
import { MADE } from './py-made.js';
const { SKILLS, TRACKS, trackOf } = C;
import { kapi, face, scene, badge } from './art.js';

const app = document.getElementById('app'), dlg = document.getElementById('dlg'), live = document.getElementById('say');
const $ = (q, r = app) => r.querySelector(q), $$ = (q, r = app) => [...r.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const byId = id => SKILLS.find(s => s.id === id), today = () => C.iso(new Date()), pickN = n => Math.floor(Math.random() * n);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';

/* ---------- saving ---------- */
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: progress lasts until the tab closes */ } }
};
let st = store.get('nohands'); st = C.valid(st) ? { ...C.fresh(), ...st } : C.fresh();
let ses = store.get('nohands-ride'); if (!ses?.items?.[ses.i] || !byId(ses.items[ses.i].id)) ses = null;
let cloud = null, busy = false, again = false;
const keep = () => store.set('nohands-ride', ses);
function save() { store.set('nohands', st); push(); ACC.later(); }
async function push() {
  if (!cloud) return;
  if (busy) { again = true; return; }
  busy = true;
  try { await cloud.set(JSON.parse(JSON.stringify(st))); } catch (e) { console.warn('Progress is saved on this device only.', e); }
  busy = false; if (again) { again = false; push(); }
}
// On claude.ai, progress follows the person between devices. Anywhere else it stays in the browser.
(async () => {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
    const id = await user?.id(); if (!db || !id) return;
    const ref = db.doc(`data/users/${id}/progress`), snap = await ref.get();
    if (!snap.exists && snap.metadata?.fromCache) return;
    if (snap.exists && C.valid(snap.data())) st = C.merge(st, JSON.parse(JSON.stringify(snap.data())));
    cloud = ref; save(); if (view === 'home') home();
  } catch (e) { console.warn('Progress is saved on this device only.', e); }
})();

/* ---------- the installed app ---------- */
const web = !window.claude && 'serviceWorker' in navigator, installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let offer = null;
const installBox = () => !web || installed || !(offer || iOS) ? '' : `<section class="get"><div><h2>Keep it on your ${iOS || matchMedia('(pointer:coarse)').matches ? 'phone' : 'computer'}</h2><p>${offer ? 'It opens like any other app, and works with no internet.' : 'Tap Share, then Add to Home Screen. It opens like any other app, and works with no internet. Rides you’ve done in the browser stay in the browser, so add it first.'}</p></div>${offer ? '<button class="btn ok" id="inst">Install the app</button>' : ''}</section>`;
let fresher = () => {}; // moves to a new version, but only from the home screen so it never cuts into a ride
if (web) {
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (view === 'home') location.reload(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; if (view === 'home') home(); });
  addEventListener('appinstalled', () => { offer = null; if (view === 'home') home(); });
  navigator.serviceWorker.register('sw.js').then(r => {
    fresher = () => { if (view === 'home' && r.waiting && r.active) r.waiting.postMessage('now'); };
    r.addEventListener('updatefound', () => r.installing.addEventListener('statechange', () => fresher()));
    fresher();
  }).catch(e => console.warn('It won’t work offline here.', e));
  if (installed) { // get Python before the first train tunnel, and ask the browser not to clear saved progress
    navigator.storage?.persist?.();
    navigator.serviceWorker.ready.then(r => r.active.postMessage('python'));
  }
}

/* ---------- sound ---------- */
let ac;
function tone(notes, type = 'triangle') {
  if (!st.sound) return;
  try {
    ac ||= new AudioContext();
    notes.forEach(([f, at, len]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); });
  } catch { /* no audio here */ }
}
const sfx = {
  tap: () => tone([[520, 0, .06]]),
  yes: () => { tone([[1320, 0, .28], [1760, .09, .4]], 'sine'); navigator.vibrate?.(20); }, // a bike bell
  no: () => { tone([[196, 0, .16], [165, .12, .24]]); navigator.vibrate?.([30, 40, 30]); },
  win: () => tone([[523, 0, .16], [659, .12, .16], [784, .24, .16], [1047, .36, .5]])
};

/* ---------- pieces ---------- */
const KW = /('[^']*'?)|\b(SELECT|FROM|WHERE|AND|OR|NOT|IN|GROUP|ORDER|BY|HAVING|LIMIT|LEFT|INNER|JOIN|ON|AS|CASE|WHEN|THEN|ELSE|END|IS|NULL|WITH|OVER|PARTITION|ASC|DESC|DISTINCT|COUNT|SUM|AVG|MIN|MAX|ROUND|ROW_NUMBER)\b|\b(\d+(?:\.\d+)?)\b/gi;
const PYKW = /(#.*|f?'[^'\n]*'?|f?"[^"\n]*"?)|\b(def|class|return|if|elif|else|for|while|in|not|and|or|is|True|False|None|lambda|import|from|try|except|with|as|break|continue|pass|raise|self)\b|\b(\d+(?:\.\d+)?)\b/g;
function paint(sql, py) {
  let out = '', at = 0;
  for (const m of sql.matchAll(py ? PYKW : KW)) { out += esc(sql.slice(at, m.index)) + `<span class="${m[1] ? 'st' : m[2] ? 'kw' : 'nu'}">${esc(m[0])}</span>`; at = m.index + m[0].length; }
  return out + esc(sql.slice(at));
}
const num = v => typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(2) : v;
function table(res, good) {
  const n = res.rows.length;
  return `<div><p class="rows"${res.code ? ' hidden' : ''}>${res.more ? 'First ' : ''}${n} ${n === 1 ? 'row' : 'rows'}</p><div class="scroll" tabindex="0" role="region" aria-label="Result table"><table${res.code ? ' class="mono"' : ''}><thead><tr>${res.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${res.rows.map((r, i) => `<tr${good && !good[i] ? ' class="bad"' : ''}>${r.map(v => v === null ? '<td class="null">NULL</td>' : `<td${/\n/.test(v) ? ' class="pre"' : ''}>${esc(num(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}
const talk = (t, mood = 'happy') => `<div class="talk">${face(mood)}<p>${esc(t)}</p></div>`;
// Long lines wrap under themselves, so they don't look like a new line of code.
const hang = l => `--i:${l.match(/^ */)[0].length + 4}ch`;
const solution = (lines, py) => `<ol class="sol">${lines.map(([l, n], i) => `<li style="animation-delay:${i * 90}ms"><pre class="code">${paint(l, py)}</pre><p>${esc(n)}</p></li>`).join('')}</ol>`;
const say = t => { live.textContent = ''; setTimeout(() => live.textContent = t, 60); };
const pretty = day => { const n = Math.round((new Date(day + 'T12:00') - new Date(today() + 'T12:00')) / 864e5); return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : new Date(day + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };

/* ---------- the two languages ---------- */
const isPy = s => trackOf(s.id) !== 'sql';
const taskOf = (s, it) => it.k === 'alone' ? s.alone[it.task] : s[it.k];
const answerOf = (s, it) => it.k === 'fill' ? fillAnswer(s.fill.code) : codeOf(taskOf(s, it));
const madeKey = (s, it) => `${s.id} ${it.k}${it.k === 'alone' ? it.task : ''}`;
// Queries the app wrote itself run on the page. Typed ones go to a worker, because they might never finish.
const sqlSide = PY.sqlRunner(async () => { await ready; return (op, args) => C.sqlOps[op](SQL, args); });
const typed = (op, args, hung) => sqlSide.ask(op, args).catch(e => { if (e.message !== 'hang') throw e; return hung; });
// ok, msg, got (a table), good (a mark per row), broke, use (the call that failed)
async function check(s, it, code) {
  const t = taskOf(s, it);
  if (!isPy(s)) return typed('check', { seed: it.seed, sql: code, answer: answerOf(s, it), ordered: t.ordered || s.id === 'order' }, { ...PY.HANG, got: { error: PY.HANG.msg } });
  let r;
  try { r = await PY.ask('check', { code, seed: it.seed, task: { eg: t.eg, gen: t.gen, answer: answerOf(s, it) } }); }
  catch (e) { if (e.message !== 'hang') throw e; r = PY.HANG; }
  return { ...r, got: { cols: ['Call', 'Yours', 'Should be'], rows: r.rows.map(x => [x.call, x.got, x.want]), code: true }, good: r.rows.map(x => x.ok) };
}
const example = (s, it) => isPy(s) ? `<p class="rows">What it should do</p>${table({ cols: ['Call', 'Gives back'], rows: MADE.eg[madeKey(s, it)], code: true })}` : table(C.run(SQL, C.makeData(it.seed), answerOf(s, it)));
const load = s => isPy(s) ? PY.boot() : ready;
// While Python downloads, say so on the button that is waiting for it.
async function waiting(b, work) {
  const old = b.textContent, py = isPy(byId(ses.items[ses.i].id)); b.disabled = true;
  const t = setTimeout(() => PY.onProgress(p => { b.textContent = py && p < 100 ? `Getting Python ready ${p}%` : 'Running…'; }), 250);
  try { return await work(); }
  catch (e) { console.error(e); if (b.isConnected) bad(`${py ? 'Python' : 'The database'} didn’t load.`, 'Check your connection and try again.', [['Try again', () => location.reload(), 'hot']]); }
  finally { clearTimeout(t); PY.onProgress(() => {}); b.textContent = old; b.disabled = false; }
}

/* code that runs one line at a time */
function frame(code, call, steps, i, note) {
  const x = steps[i], back = steps.slice(0, i).reverse().find(y => y.fn === x.fn && y.depth === x.depth)?.vars || {};
  const end = 'back' in x ? `gives back ${x.back}` : 'error' in x ? 'stops here' : '';
  const vars = Object.entries(x.vars);
  const deep = steps.some(y => y.fn === x.fn && y.depth > 1) ? `<p class="rows">${x.depth > 1 ? `Inside call number ${x.depth}, started by the one before` : 'The first call'}</p>` : '';
  return `<pre class="code run">${code.split('\n').map((l, n) => `<span class="ln ${n + 1 === x.line ? 'at' : ''}" style="${hang(l)}">${paint(l, 1) || ' '}</span>`).join('')}</pre>
    ${deep}<div class="vars">${vars.map(([k, v]) => `<div class="${back[k] !== v ? 'new' : ''}"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('') || '<p class="rows">No values yet.</p>'}</div>${end ? `<p class="ends ${'error' in x ? 'no' : ''}">${esc(end)}</p>` : ''}${note ? talk(note) : ''}`;
}
async function stepper(root, code, call) {
  const r = await PY.ask('trace', { code, use: call }).catch(() => null);
  if (!root.isConnected) return;
  if (!r?.steps.length) { root.innerHTML = '<p class="rows">It stopped before the first line, so there’s nothing to step through.</p>'; return; }
  let i = 0; const S = r.steps;
  const draw = focus => {
    root.innerHTML = `<div class="steps"><p class="rows">Running <code>${esc(call)}</code></p>${frame(code, call, S, i)}
      <div class="walk"><button class="btn plain" id="sb" ${i ? '' : 'disabled'}>Back</button><span>${i + 1} of ${S.length}${S.length === 300 ? '+' : ''}</span><button class="btn plain" id="sn" ${i < S.length - 1 ? '' : 'disabled'}>Next line</button></div></div>`;
    $('#sb', root).onclick = () => { i--; draw('#sb'); }; $('#sn', root).onclick = () => { i++; draw('#sn'); };
    const f = focus && $(focus, root); f && (f.disabled ? $(focus === '#sb' ? '#sn' : '#sb', root) : f).focus({ preventScroll: true });
  };
  draw(); root.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
}

/* ---------- home ---------- */
let view = 'home', SQL = null;
const mins = { watch: 1, fill: 1, order: 1, alone: 2 };
const uniq = a => [...new Set(a)];

function home() {
  view = 'home'; fresher();
  const T = TRACKS[st.track] ? st.track : 'sql', { title, kind, first, skills: mine } = TRACKS[T], paused = ses && (ses.track || 'sql') === T;
  const day = today(), solo = mine.filter(s => C.skill(st, s.id).solo).length, sk = C.streak(st.days, day), done = st.days.includes(day), isNew = !mine.some(s => st.skills[s.id]);
  const ride = paused ? ses.items.slice(ses.i) : C.plan(st, day, () => 0, T);
  const next = ride.find(x => trackOf(x.id) === T)?.id, names = uniq(ride.map(x => byId(x.id).name));
  const list = names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
  app.innerHTML = `
  <header class="hero">${scene}
    <div class="wrap top"><span class="brand">No Hands</span>
      <span class="pill" title="Streak">${flame()}${sk.n}<span class="sr">day streak</span></span>
      ${ACC.on ? `<button class="pill" id="who" aria-label="${ACC.me() ? 'Your account' : 'Sign in'}">${ACC.me() ? person : 'Sign in'}</button>` : ''}<button class="pill" id="snd" aria-pressed="${!!st.sound}" aria-label="Sound">${speaker(st.sound)}</button></div>
    <div class="wrap heroin"><div class="pitch">
      <div class="seg" role="group" aria-label="What to practise">${Object.entries(TRACKS).map(([k, t]) => `<button data-track="${k}" aria-pressed="${k === T}">${t.name}</button>`).join('')}</div>
      <h1>${isNew ? `${title} with no help` : solo === mine.length ? `All ${mine.length}, no hands` : `${solo} of ${mine.length} ${kind} skills with no hands`}</h1>
      <p>${isNew ? 'Watch one, fill the gaps, put it in order, then write it yourself.' + (first ? ' ' + first : '') : paused ? `You stopped partway through ${esc(byId(ride[0].id).name)}.` : done && !SKILLS.some(s => C.isDue(C.skill(st, s.id), day)) ? 'Today counts. Another round never hurts.' : `Today: ${esc(list)}.`} About ${ride.reduce((a, x) => a + mins[x.k], 0)} min.</p>
      <button class="btn ink" id="go">${paused ? 'Carry on' : isNew ? 'Start riding' : done ? 'Ride again' : 'Start today’s ride'}</button></div>
      ${kapi({ help: isNew ? 3 : 0, up: solo > 0 && !isNew, mood: solo ? 'wow' : 'happy' })}</div>
  </header>
  <main><div class="wrap">
    <section class="week" aria-label="This week"><div><big>${sk.n}</big>day streak</div>
      <div class="dots">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => { const d = C.addDays(C.monday(day), i), on = st.days.includes(d); return `<div class="${on ? 'on' : ''} ${d === day ? 'now' : ''}"><i>${on ? TICK : ''}</i>${l}<span class="sr">${on ? 'done' : 'not done'}</span></div>`; }).join('')}</div>
      <p>${sk.spare ? `You can miss ${sk.spare} more ${sk.spare === 1 ? 'day' : 'days'} this week and keep your streak.` : 'No spare days left this week.'}</p></section>
    <h2>The road</h2><div class="map" id="map"></div>
    ${installBox()}
  </div>
  <section class="how"><div class="wrap"><h2>Every skill takes help away</h2><ol>
    ${[['Watch', T !== 'sql' ? 'See code run one line at a time.' : 'See a query built line by line, with its result.'], ['Fill', T !== 'sql' ? 'Same kind of code, with three gaps.' : 'Same kind of query, with three gaps.'], ['Order', 'All the lines, shuffled.'], ['Alone', 'Blank page. Do it again on a later day and it’s yours.']].map(([t, d], i) => `<li>${kapi({ help: 3 - i, up: i === 3, mood: i === 3 ? 'wow' : 'happy' })}<b>${t}</b><p>${d}</p></li>`).join('')}</ol></div></section></main>
  <footer class="wrap data"><p>${cloud ? 'Your progress is saved to your Claude account.' : ACC.me() ? 'Your progress is saved to your account.' : 'Your progress stays on this device. Nothing is sent to us.'}${ACC.on ? ' <a href="privacy.html">Privacy</a>' : ''}</p><button class="btn plain" id="erase">Erase my progress</button></footer>`;
  $('#erase').onclick = erase;
  $('#who')?.addEventListener('click', account);
  $('#go').onclick = () => { sfx.tap(); paused ? play() : start(C.plan(st, today(), pickN, T)); };
  $$('[data-track]').forEach(b => b.onclick = () => { if (b.dataset.track === T) return; sfx.tap(); st.track = b.dataset.track; save(); home(); $(`[data-track="${st.track}"]`).focus({ preventScroll: true }); });
  $('#snd').onclick = e => { st.sound = !st.sound; save(); e.currentTarget.innerHTML = speaker(st.sound); e.currentTarget.setAttribute('aria-pressed', st.sound); sfx.yes(); };
  $('#inst')?.addEventListener('click', async () => { const e = offer; offer = null; e.prompt(); await e.userChoice; if (view === 'home') home(); });
  road(next, mine);
}
const flame = () => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1 5 8 7 8 14a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 2 4 2-2 0-6 2-10Z" fill="#ff5a45"/><path d="M12 13c1 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5Z" fill="#ffc933"/></svg>';
const speaker = on => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/>${on ? '<path d="M17 9q2 3 0 6M20 6q4 6 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;

function status(k) {
  if (C.isDue(k, today())) return 'Ready to check';
  if (k.solo) return 'No hands';
  if (k.due) return `Again ${pretty(k.due)}`;
  return k.step ? `Step ${k.step + 1} of 4` : 'New';
}
function road(next, SKILLS) {
  const m = $('#map'); if (!m) return;
  const W = m.clientWidth, n = W > 860 ? 5 : W > 520 ? 3 : 2, cw = W / n, rh = 184, R = rh / 2, rows = Math.ceil(SKILLS.length / n), y0 = 46;
  const at = i => { const r = Math.floor(i / n), c = i % n; return [cw * ((r % 2 ? n - 1 - c : c) + .5), y0 + r * rh]; };
  let d = `M-40 ${y0}`;
  for (let r = 0; r < rows; r++) {
    const right = r % 2 === 0, last = r === rows - 1, edge = Math.min(cw / 2 + 14, R), x = right ? W - edge : edge;
    if (last) { d += `H${at(SKILLS.length - 1)[0]}`; break; }
    d += `H${x}C${right ? W + 6 : -6} ${y0 + r * rh} ${right ? W + 6 : -6} ${y0 + (r + 1) * rh} ${x} ${y0 + (r + 1) * rh}`;
  }
  m.style.height = rows * rh + 'px';
  m.innerHTML = `<svg viewBox="0 0 ${W} ${rows * rh}" aria-hidden="true" fill="none"><path d="${d}" stroke="light-dark(#241b4b,#0b0719)" stroke-width="26" stroke-linecap="round"/><path d="${d}" stroke="#ffc933" stroke-width="3" stroke-dasharray="14 12"/></svg>` +
    SKILLS.map((s, i) => { const k = C.skill(st, s.id), [x, y] = at(i); return `<button class="stop ${s.id === next ? 'next' : ''}" data-id="${s.id}" style="--w:${Math.min(cw, 170)}px;left:${x}px;top:${y - 42}px"><span>${badge(k.step, k.solo, C.isDue(k, today()))}</span><b>${s.name}</b><small>${status(k)}</small></button>`; }).join('');
  $$('.stop', m).forEach(b => b.onclick = () => sheet(b.dataset.id));
}
let lastW = 0;
new ResizeObserver(() => { if (view === 'home' && lastW !== innerWidth) { lastW = innerWidth; road($('.stop.next')?.dataset.id, TRACKS[st.track].skills); } }).observe(document.body);

function sheet(id) {
  sfx.tap();
  const s = byId(id), k = C.skill(st, id);
  dlg.innerHTML = `<div class="hd">${badge(k.step, k.solo, C.isDue(k, today()))}<div><h2 id="dt">${s.name}</h2><p>${s.idea}</p></div></div>
    <p>${k.solo ? `You’ve written this alone on two different days. It comes back ${pretty(k.due)}.` : k.pass ? `Written alone once. Do it again ${pretty(k.due)} and it counts.` : k.step === 4 ? `You opened the solution last time. It comes back ${pretty(k.due)}.` : 'Four short steps, about 5 minutes.'}</p>
    ${k.step < 4 ? `<button class="btn hot" id="a">${k.step ? 'Continue lesson' : 'Start lesson'}</button><button class="btn plain" id="b">I know this, test me</button>` : '<button class="btn hot" id="b">Write one alone</button><button class="btn plain" id="c">Repeat the lesson</button>'}
    <button class="btn plain" id="x">Close</button>`;
  const go = items => { dlg.close(); start(items); };
  $('#a', dlg)?.addEventListener('click', () => go(C.lesson(st, id, pickN)));
  $('#b', dlg).onclick = () => go([C.aloneItem(st, id, pickN)]);
  $('#c', dlg)?.addEventListener('click', () => go(C.lesson(st, id, pickN, 0)));
  $('#x', dlg).onclick = () => dlg.close();
  dlg.showModal();
}
const G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.5c0-1.6-.2-3.1-.4-4.5H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.5z"/><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
const person = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="7.5" r="4.5"/><path d="M3 21c0-5 4-8 9-8s9 3 9 8Z"/></svg>';
function account() {
  sfx.tap();
  const me = ACC.me(), away = '<p class="small">No sign-in needed to ride. <a href="privacy.html">What we save</a></p>';
  dlg.innerHTML = me ? `<h2 id="dt">Your account</h2><p>${esc(me.email || 'Signed in with Google')}</p><p id="sync">${esc(ACC.note || 'Checking your progress…')}</p><button class="btn ok" id="x">Close</button><button class="btn plain" id="out">Sign out</button><button class="btn plain" id="del">Delete account</button><p class="small"><a href="privacy.html">What we save</a></p>`
    : `<h2 id="dt">Same progress on every device</h2><p>Sign in and your streak and skills follow you. What you’ve done here is added to your account. Rides you do offline join in when you’re back online.</p><button class="btn google" id="in">${G}Continue with Google</button><button class="btn plain" id="x">Not now</button>${away}`;
  $('#x', dlg).onclick = () => dlg.close();
  $('#in', dlg)?.addEventListener('click', () => { if (!navigator.onLine) { $('.small', dlg).textContent = 'You need internet to sign in. Try again when you’re back online.'; return; } ACC.signIn(); });
  $('#out', dlg)?.addEventListener('click', () => sure('Sign out?', 'Your progress stays in your account. This device goes back to zero until you sign in again.', 'Sign out', async () => { if (!await ACC.signOut()) tell('You’re still signed in. There are rides here that haven’t synced yet, so try again when you’re online.'); }));
  $('#del', dlg)?.addEventListener('click', () => sure('Delete your account?', 'Your saved progress and your sign-in are deleted for good. The copy on this device stays. Google may ask you to sign in once more.', 'Delete it', () => ACC.erase()));
  if (!dlg.open) dlg.showModal();
}
function sure(title, text, label, go) {
  dlg.innerHTML = `<h2 id="dt">${title}</h2><p>${text}</p><button class="btn plain" id="x">Go back</button><button class="btn hot" id="yes">${label}</button>`;
  $('#x', dlg).onclick = account;
  $('#yes', dlg).onclick = async e => { e.currentTarget.disabled = true; await go(); if (dlg.open && $('#yes', dlg)) dlg.close(); };
}
function tell(text) { dlg.innerHTML = `<h2 id="dt">Your account</h2><p>${esc(text)}</p><button class="btn ok" id="x">OK</button>`; $('#x', dlg).onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); }
function erase() {
  dlg.innerHTML = `<h2 id="dt">Erase your progress?</h2><p>Your streak and every skill go back to zero${ACC.me() ? ', on every device you’re signed in on' : ''}. You can’t undo this.</p><button class="btn plain" id="x">Keep it</button><button class="btn hot" id="yes">Erase it all</button>`;
  $('#x', dlg).onclick = () => dlg.close();
  $('#yes', dlg).onclick = () => { dlg.close(); st = { ...C.fresh(), sound: st.sound, wiped: ACC.me() ? Date.now() : 0 }; ses = null; keep(); save(); home(); scrollTo(0, 0); say('Your progress is erased.'); };
  dlg.showModal();
}
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ---------- a ride ---------- */
function start(items) { ses = { track: st.track, items, i: 0, w: 0, won: [], touched: [] }; keep(); play(); }
function play() {
  const it = ses.items[ses.i];
  if (!it) return finish();
  if (ses.items.some(x => trackOf(x.id) !== 'sql')) PY.boot().catch(() => {}); // start the download while they read
  if (ses.items.some(x => trackOf(x.id) === 'sql')) sqlSide.boot().catch(() => {});
  if (!SQL && !isPy(it)) { app.innerHTML = '<p class="load">Pumping up the tyres…</p>'; ready.then(play); return; }
  view = 'play';
  const s = byId(it.id), help = { watch: 3, fill: 2, order: 1, alone: 0 }[it.k];
  app.innerHTML = `<div class="play"><header class="bar"><button class="x" id="quit" aria-label="Stop for now">${X}</button>
    <div class="prog" role="progressbar" aria-label="Ride progress" aria-valuemin="0" aria-valuemax="${ses.items.length}" aria-valuenow="${ses.i}"><i style="width:${Math.max(6, ses.i / ses.items.length * 100)}%">${kapi({ help })}</i></div></header>
    <main class="stage"><p class="tag">${s.name} · ${{ watch: 'Watch', fill: 'Fill the gaps', order: 'Put it in order', alone: it.review ? 'From memory' : 'On your own' }[it.k]}</p><div id="body"></div></main><footer class="foot" id="foot"></footer></div>`;
  $('#quit').onclick = () => { sfx.tap(); keep(); home(); scrollTo(0, 0); };
  scrollTo(0, 0);
  ({ watch: isPy(s) ? watchPy : watch, fill, order, alone })[it.k](s, it);
}
function next() {
  const it = ses.items[ses.i], k = { ...C.skill(st, it.id) }, n = { watch: 1, fill: 2, order: 3 }[it.k];
  if (n && k.step < n) { st.skills[it.id] = { ...k, step: n, t: Date.now() }; save(); }
  Object.assign(ses, { i: ses.i + 1, w: 0 }); delete ses.draft; delete ses.seen; keep(); play();
}
function foot(html, cls = '') { const f = $('#foot'); f.className = 'foot ' + cls; f.innerHTML = `<div>${html}</div>`; }
const YES = ['Smooth.', 'That’s it.', 'Clean.', 'Nailed it.', 'Rolling.'];
function good(why, go = next, label = 'Continue') {
  sfx.yes(); const h = YES[pickN(YES.length)];
  foot(`${face('wow')}<p><b>${h}</b>${esc(why)}</p><div class="acts"><button class="btn ok" id="ok">${label}</button></div>`, 'good');
  $('#ok').onclick = go; $('#ok').focus({ preventScroll: true }); say(h + ' ' + why);
}
function bad(title, msg, acts) {
  sfx.no();
  foot(`${face('sad')}<p><b>${title}</b>${esc(msg)}</p><div class="acts">${acts.map((a, i) => `<button class="btn ${a[2] || 'plain'}" data-a="${i}">${a[0]}</button>`).join('')}</div>`, 'bad');
  $$('[data-a]').forEach(b => b.onclick = acts[b.dataset.a][1]); $$('[data-a]').at(-1).focus({ preventScroll: true }); say(title + ' ' + msg);
  const c = $('.ed,.code,.slots'); c?.classList.add('shake'); setTimeout(() => c?.classList.remove('shake'), 400);
}

function watch(s, it) {
  const data = C.makeData(it.seed), i = ses.w, last = i === s.watch.length - 1, [sql, note] = s.watch[i], res = C.run(SQL, data, sql), prev = i ? s.watch[i - 1][0].split('\n') : [];
  const code = sql.split('\n').map(l => `<span class="ln ${i && !prev.includes(l) ? 'new' : ''}">${paint(l)}</span>`).join('');
  const n = res.rows.length, before = i ? C.run(SQL, data, s.watch[i - 1][0]).rows.length : 0;
  const show = guessed => {
    $('#body').innerHTML = `<h1>${esc(s.q)}</h1><div class="two"><div class="pane"><pre class="code">${code}</pre>${last && !guessed ? talk('Here’s the whole query. How many rows do you think it gives back?') : talk(note)}</div>
      <div class="pane" id="out">${last && !guessed ? `<div class="opts">${uniq([n, before, 1, n + 2, 24, 3]).slice(0, 3).sort((a, b) => a - b).map(x => `<button class="btn plain" data-n="${x}">${x}</button>`).join('')}</div>` : table(res)}</div></div>`;
    const back = i ? '<button class="btn plain" id="bk">Back</button>' : '';
    if (last && !guessed) {
      foot(back + '<button class="btn hot" disabled>Next</button>');
      $$('[data-n]').forEach(b => b.onclick = () => { const right = +b.dataset.n === n; show(true); right ? good(note) : (sfx.tap(), foot(`${face('happy')}<p><b>It’s ${n}.</b>${esc(note)}</p><div class="acts"><button class="btn hot" id="nx">Continue</button></div>`), $('#nx').onclick = next, $('#nx').focus({ preventScroll: true }), say(`It’s ${n}. ${note}`)); });
      $('[data-n]').focus({ preventScroll: true });
    } else if (!last) {
      foot(back + '<button class="btn hot" id="nx">Next</button>');
      $('#nx').onclick = () => { sfx.tap(); ses.w++; keep(); watch(s, it); }; $('#nx').focus({ preventScroll: true }); say(note);
    }
    $('#bk')?.addEventListener('click', () => { ses.w--; keep(); watch(s, it); });
  };
  show(false);
}

function watchPy(s) {
  const w = s.watch, S = MADE.steps[s.id], i = Math.min(ses.w, S.length - 1), last = i === S.length - 1, back = i ? '<button class="btn plain" id="bk">Back</button>' : '';
  const to = n => { ses.w = n; keep(); watchPy(s); };
  $('#body').innerHTML = `<h1>${esc(w.q)}</h1><p class="rows" style="margin-top:10px">Running <code class="pre">${esc(w.call)}</code></p><div class="steps wide">${last ? frame(w.code, w.call, S, i - 1, 'The next step is the answer. What does it give back?') : frame(w.code, w.call, S, i, w.notes[S[i].line])}</div>`;
  if (last) {
    $('.steps').insertAdjacentHTML('beforeend', `<div class="opts">${C.shuffle(w.guess, C.rng(s.id.length + S.length)).map(x => `<button class="btn plain code-btn" data-g="${esc(x)}">${esc(x)}</button>`).join('')}</div>`);
    foot(back + '<button class="btn hot" disabled>Next</button>');
    $$('[data-g]').forEach(b => b.onclick = () => {
      const a = String(w.guess[0]), right = b.dataset.g === a;
      $('.steps').innerHTML = frame(w.code, w.call, S, i, w.end);
      if (right) return good(w.end);
      sfx.tap(); foot(`${face('happy')}<p><b>It’s ${esc(a)}.</b>${esc(w.end)}</p><div class="acts"><button class="btn hot" id="nx">Continue</button></div>`); $('#nx').onclick = next; $('#nx').focus({ preventScroll: true }); say(`It’s ${a}. ${w.end}`);
    });
    $('[data-g]').focus({ preventScroll: true });
    $('.opts').scrollIntoView({ block: 'nearest' });
  } else {
    foot(back + `<span class="count">${i + 1} of ${S.length}</span><button class="btn hot" id="nx">Next line</button>`);
    $('#nx').onclick = () => { sfx.tap(); to(i + 1); }; $('#nx').focus({ preventScroll: true }); say(`Line ${S[i].line}. ${w.notes[S[i].line]}`);
  }
  $('#bk')?.addEventListener('click', () => to(i - 1));
}

function fill(s, it) {
  const f = s.fill, py = isPy(s), parts = f.code.split(new RegExp(HOLE, 'g')), r = C.rng(it.seed * 7), n = (parts.length - 1) / 3;
  const chips = C.shuffle(Array.from({ length: n }, (_, i) => [parts[i * 3 + 1], parts[i * 3 + 2]]).flat(), r), set = Array(n).fill(null);
  let tries = 0;
  $('#body').innerHTML = `<h1>${esc(f.q)}</h1><div class="two"><div class="pane"><pre class="code" id="code"></pre><div class="chips">${chips.map((c, i) => `<button class="chip" data-c="${i}">${esc(c)}</button>`).join('')}</div></div><div class="pane" id="out"></div></div>`;
  const aside = () => { $('#out').innerHTML = py ? example(s, it) : peek(it.seed); if (!py) tabs($('#out'), it.seed); };
  aside();
  const sql = () => parts.map((p, i) => i % 3 === 0 ? p : i % 3 === 1 ? chips[set[(i - 1) / 3]] : '').join('');
  const draw = () => {
    $('#code').innerHTML = parts.map((p, i) => i % 3 === 0 ? paint(p, py) : i % 3 === 1 ? (j => `<button class="slot ${set[j] !== null ? 'set' : ''}" data-s="${j}" aria-label="Gap ${j + 1}${set[j] !== null ? ', ' + esc(chips[set[j]]) : ', empty'}">${set[j] !== null ? esc(chips[set[j]]) : '&nbsp;'}</button>`)((i - 1) / 3) : '').join('').split('\n').map(l => `<span class="ln" style="${hang(l)}">${l || ' '}</span>`).join('');
    $$('[data-c]').forEach(b => { const g = set.includes(+b.dataset.c); b.classList.toggle('gone', g); b.disabled = g; });
    $$('[data-s]').forEach(b => b.onclick = () => { if (set[b.dataset.s] === null) return; sfx.tap(); set[b.dataset.s] = null; draw(); });
    foot(`<button class="btn hot" id="ck" ${set.includes(null) ? 'disabled' : ''}>Check</button>`); $('#ck').onclick = test;
  };
  const test = async () => {
    const res = await waiting($('#ck'), () => check(s, it, sql())); if (!res || !$('#code')) return;
    if (res.ok) { $$('[data-s],[data-c]').forEach(b => b.disabled = true); $('#out').innerHTML = table(res.got); return good(f.why); }
    if (res.got && !res.got.error) $('#out').innerHTML = table(res.got, res.good);
    bad('Not yet.', ++tries > 1 ? f.why : res.msg, [['Try again', () => { set.fill(null); aside(); draw(); }, 'hot']]);
  };
  $$('[data-c]').forEach(b => b.onclick = () => { const j = set.indexOf(null); if (j < 0 || $('#foot').classList.contains('bad')) return; sfx.tap(); set[j] = +b.dataset.c; draw(); });
  draw();
}

function order(s, it) {
  const o = s.order, mix = C.shuffle(o.lines.map((_, i) => i), C.rng(it.seed * 3 + 1)), put = [];
  if (mix.every((x, i) => x === i)) mix.reverse();
  let tries = 0;
  const py = isPy(s);
  $('#body').innerHTML = `<h1>${esc(o.q)}</h1><div class="two"><div class="slots" id="slots"></div><div class="pane" id="out"><div class="stack">${mix.map(i => `<button class="chip" data-l="${i}">${esc(o.lines[i][0].trim())}</button>`).join('')}</div>${py ? example(s, it) : ''}</div></div>`;
  const locked = () => /good|bad/.test($('#foot').className);
  const draw = () => {
    $('#slots').innerHTML = put.map((i, p) => `<button class="chip" style="${hang(o.lines[i][0])}" data-p="${p}" aria-label="Remove ${esc(o.lines[i][0].trim())}">${esc(o.lines[i][0])}</button>`).join('') + (put.length < mix.length ? '<div class="none">Tap a line to add it here</div>' : '');
    $$('[data-l]').forEach(b => { const g = put.includes(+b.dataset.l); b.classList.toggle('gone', g); b.disabled = g; });
    $$('[data-p]').forEach(b => b.onclick = () => { if (locked()) return; sfx.tap(); put.splice(b.dataset.p, 1); draw(); });
    foot(`<button class="btn hot" id="ck" ${put.length < mix.length ? 'disabled' : ''}>Check</button>`); $('#ck').onclick = test;
  };
  const show = () => { $('#body').innerHTML = `<h1>${esc(o.q)}</h1><div class="pane" style="margin-top:20px">${solution(o.lines, py)}${example(s, it)}</div>`; foot('<button class="btn hot" id="ck">Continue</button>'); $('#ck').onclick = next; scrollTo(0, 0); };
  const test = async () => {
    const res = await waiting($('#ck'), () => check(s, it, put.map(i => o.lines[i][0]).join('\n'))); if (!res || !$('#slots')) return;
    if (res.ok) { $('#out').innerHTML = table(res.got); return good('Read it from top to bottom once before you go on.'); }
    bad('Not yet.', res.msg, [...(++tries > 1 ? [['Show solution', show]] : []), ['Try again', draw, 'hot']]);
  };
  $$('[data-l]').forEach(b => b.onclick = () => { if (locked()) return; sfx.tap(); put.push(+b.dataset.l); draw(); });
  draw();
}

/* the three tables, always one tap away */
const peek = seed => `<div class="tabs" role="tablist" aria-label="Tables">${Object.keys(C.TABLES).map(t => `<button role="tab" data-t="${t}">${t}</button>`).join('')}</div><div id="peek"></div>`;
let tab = 'rides';
function tabs(root, seed, onTab) {
  const d = C.makeData(seed), go = t => { tab = t; $$('[data-t]', root).forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); $('#peek', root).innerHTML = table({ cols: C.TABLES[t], rows: d[t] }); onTab?.(t); };
  $$('[data-t]', root).forEach(b => b.onclick = () => go(b.dataset.t)); go(tab);
}

// The same keys for every question, so they never give the answer away.
const KEYS = ['SELECT', 'FROM', 'WHERE', 'AND', 'GROUP BY', 'HAVING', 'ORDER BY', 'DESC', 'LIMIT', 'JOIN', 'LEFT JOIN', 'ON', 'AS', 'COUNT(*)', 'SUM(', 'AVG(', 'MIN(', 'MAX(', 'CASE WHEN', 'THEN', 'ELSE', 'END', 'IS NULL', 'WITH', 'ROW_NUMBER() OVER (', 'PARTITION BY'];
const SIGNS = [',', "'", '=', '*', '.', '>', '<', '>=', '<=', '(', ')'];
const PYKEYS = ['def', 'return', 'for', 'in', 'if', 'elif', 'else:', 'while', 'and', 'or', 'not', 'len(', 'range(', 'sorted(', 'sum(', 'set(', 'enumerate(', 'append(', 'get(', 'split(', 'lower()', 'join(', 'items()', 'lambda', 'class', 'self', '__init__', 'True', 'False', 'None'];
const PYSIGNS = ['(', ')', '[', ']', '{', '}', ':', ',', '.', "'", '=', '==', '+=', '+', '-', '*', '/', '%', '<', '>', '>=', '<='];
const BREAK = /^(FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|JOIN|LEFT JOIN|AND)$/;
function alone(s, it) {
  const a = s.alone[it.task], py = isPy(s);
  $('#body').innerHTML = `<h1>${esc(a.q)}</h1><div class="two"><div class="pane"><div class="ed"><pre aria-hidden="true" id="hl"></pre><textarea id="sql" aria-label="${py ? 'Your code. Tab moves the line in, press Escape first to leave the box.' : 'Your query'}" placeholder="Write your ${py ? 'code' : 'query'} here" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div>
    ${py ? '<div class="keys"><button class="chip col" data-in>Move in</button><button class="chip col" data-out>Move out</button></div>' : '<div class="keys" id="cols" aria-label="Table and column names"></div>'}<div class="keys" aria-label="${py ? 'Python' : 'SQL'} words">${(py ? [...PYSIGNS, ...PYKEYS] : [...SIGNS, ...KEYS]).map(k => `<button class="chip" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div><div id="res"></div></div>
    <div class="pane" id="side">${py ? example(s, it) : peek(it.seed)}</div></div>`;
  const ta = $('#sql'), hl = () => { $('#hl').innerHTML = paint(ta.value, py) + '\n'; };
  ta.value = ses.draft || (py ? a.lines.slice(0, a.lines.findIndex(l => /^(def|class)/.test(l[0])) + 1).map(l => l[0]).join('\n') + '\n    ' : ''); hl();
  const idle = () => { foot('<button class="btn plain" id="run">Run</button><button class="btn hot" id="ck">Check</button>'); $('#run').onclick = tryIt; $('#ck').onclick = test; };
  ta.oninput = () => { hl(); ses.draft = ta.value; keep(); if ($('#foot').classList.contains('bad')) idle(); };
  // execCommand keeps the undo history, the fallback is for when the box isn't focused
  const put = t => { if (document.activeElement !== ta || !document.execCommand('insertText', false, t)) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.oninput(); } };
  const lineAt = () => ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1;
  // Moves the current line by 4 spaces and keeps the cursor on the same letter.
  const shift = d => {
    const from = lineAt(), at = ta.selectionStart, has = ta.value.slice(from).match(/^ */)[0].length, cut = d > 0 ? 0 : Math.min(4, has);
    if (d < 0 && !cut) return;
    ta.setSelectionRange(from, from + cut); d > 0 ? put('    ') : document.activeElement === ta && document.execCommand('delete') || (ta.setRangeText('', from, from + cut, 'end'), ta.oninput());
    const to = Math.max(from, at + (d > 0 ? 4 : -cut)); ta.setSelectionRange(to, to);
  };
  const type = k => {
    const b = ta.value.slice(0, ta.selectionStart), line = b.split('\n').at(-1);
    let t = k;
    if (py) t = (/^\w/.test(k) && /[\w)\]'=+*/%<>,:-]$/.test(b) || /^[=+\-*/%<>]/.test(k) && /[\w)\]']$/.test(b) ? ' ' : '') + k + (/^(def|return|for|in|if|elif|while|and|or|not|lambda|class)$/.test(k) || /^([=+*/%<>]=?|==|-)$/.test(k) || k === ',' ? ' ' : '');
    else if (BREAK.test(k) && line.trim()) t = '\n' + k + ' ';
    else if (/^[A-Z]/.test(k) || /^[a-z]/.test(k) || /^[=<>*]/.test(k)) t = (b && !/[\s(.']$/.test(b) ? ' ' : '') + k + (/^[A-Z=<>]/.test(k) && !/[()]$/.test(k) ? ' ' : '');
    else if (k === ',') t = ', ';
    if (/^[,.)]/.test(k) && / $/.test(b)) ta.setSelectionRange(b.length - 1, ta.selectionEnd); // no gap before a comma
    put(t);
  };
  const press = b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => type(b.dataset.k); };
  if (!py) tabs($('#side'), it.seed, t => { $('#cols').innerHTML = [t, ...C.TABLES[t]].map((c, i) => `<button class="chip ${i ? '' : 'col'}" data-k="${c}">${c}</button>`).join(''); $$('#cols .chip').forEach(press); });
  $$('.keys:not(#cols) [data-k]').forEach(press);
  $$('[data-in],[data-out]').forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => shift('in' in b.dataset ? 1 : -1); });
  const steps = (r, at) => { if (!r.use) return; const b = document.createElement('button'); b.className = 'btn plain'; b.id = 'st'; b.textContent = 'Step through it'; const box = document.createElement('div'); at.append(b, box); b.onclick = () => { sfx.tap(); b.remove(); stepper(box, ta.value, r.use); }; };
  const showPy = r => { const at = $('#side'); at.innerHTML = r.rows.length ? table(r.got, r.good) : example(s, it); if (r.out) at.insertAdjacentHTML('beforeend', `<p class="rows">Printed</p><pre class="code">${esc(r.out)}</pre>`); if (!r.broke || r.line) steps(r, at); at.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); };
  const tryIt = async () => {
    if (py) { const r = await waiting($('#run'), () => check(s, it, ta.value)); if (!r || !ta.isConnected) return; idle(); showPy(r); if (r.broke) bad('It didn’t run.', r.msg, [['Keep writing', () => { idle(); ta.focus(); }, 'hot']]); else sfx.tap(); return; }
    const r = await waiting($('#run'), () => typed('run', { seed: it.seed, sql: ta.value }, { error: PY.HANG.msg })); if (!r || !ta.isConnected) return; idle(); if (r.error) return bad('It didn’t run.', r.error, [['Keep writing', () => { idle(); ta.focus(); }, 'hot']]); sfx.tap(); $('#res').innerHTML = table(r); $('#res').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  };
  const show = () => {
    C.record(st, it.id, false, today(), Date.now()); if (C.skill(st, it.id).step < 4) st.skills[it.id].step = 3; save();
    ses.touched.push(it.id); ses.items.splice(ses.i + 1, 0, C.aloneItem(st, it.id, pickN, it.review)); ses.seen = true; delete ses.draft; keep(); solved();
  };
  const solved = () => {
    $('#body').innerHTML = `<h1>${esc(a.q)}</h1><div class="pane" style="margin-top:20px">${talk('Read each line and why it’s there. Next you’ll write a similar one yourself.')}${solution(a.lines, py)}<div id="res">${example(s, it)}</div>${py ? '<div><button class="btn plain" id="st">Watch it run</button><div id="box"></div></div>' : ''}</div>`;
    $('#st')?.addEventListener('click', e => { sfx.tap(); e.currentTarget.remove(); stepper($('#box'), codeOf(a), a.eg[0]); });
    foot('<button class="btn hot" id="ck">Now I’ll write one</button>'); $('#ck').onclick = next; scrollTo(0, 0);
  };
  const test = async () => {
    const r = await waiting($('#ck'), () => check(s, it, ta.value)); if (!r || !ta.isConnected) return;
    if (py) showPy(r);
    else if (r.got && !r.got.error) $('#res').innerHTML = table(r.got, r.good); else $('#res').innerHTML = '';
    if (!r.ok) return bad(r.broke ? 'It didn’t run.' : 'Not yet.', r.msg, [['Show solution', show], ['Fix it', () => { idle(); ta.focus(); }, 'hot']]);
    ta.readOnly = true;
    const day = today(), won = C.record(st, it.id, true, day, Date.now());
    if (!st.days.includes(day)) st.days.push(day);
    save(); ses.touched.push(it.id); if (won) ses.won.push(it.id); keep();
    const k = C.skill(st, it.id);
    good(k.solo ? `Next check ${pretty(k.due)}.` : `You wrote that with no help. Do it again ${pretty(k.due)} and it counts.`, won ? () => cheer(s) : next);
  };
  let leave = false; // Escape, then Tab, moves on as usual
  ta.onkeydown = e => {
    if (py && !e.isComposing) {
      if (e.key === 'Tab' && !leave && !e.ctrlKey && !e.altKey) { e.preventDefault(); return shift(e.shiftKey ? -1 : 1); }
      leave = e.key === 'Escape' || leave && e.key === 'Shift';
      const line = ta.value.slice(lineAt(), ta.selectionStart);
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return put('\n' + line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '')); }
      if (e.key === 'Backspace' && ta.selectionStart === ta.selectionEnd && /^( {4})+$/.test(line)) { e.preventDefault(); return shift(-1); }
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); test(); } };
  if (ses.seen) return solved();
  idle(); if (matchMedia('(hover:hover) and (pointer:fine)').matches) ta.focus({ preventScroll: true });
}

/* ---------- endings ---------- */
const confetti = () => calm ? '' : Array.from({ length: 26 }, (_, i) => `<i class="conf" style="left:${i * 4}%;background:${['#ff5a45', '#18a9bd', '#6a3fa0', '#fff'][i % 4]};animation-delay:${-(i * 37 % 26) / 10}s"></i>`).join('');
function end(title, body, label, go, pose) {
  app.innerHTML = `<main class="end">${scene}${confetti()}<div class="in"><h1>${title}</h1>${body}<button class="btn ink" id="ok">${label}</button></div>${kapi(pose)}</main>`;
  $('#ok').onclick = go; $('#ok').focus({ preventScroll: true }); scrollTo(0, 0);
}
function cheer(s) { view = 'end'; sfx.win(); end('Look, no hands!', `<p>You wrote ${s.name} alone on two different days. It’s yours. It comes back ${pretty(C.skill(st, s.id).due)}, to make sure.</p>`, 'Continue', next, { up: true, mood: 'wow' }); }
function finish() {
  view = 'end'; const day = today(), ids = uniq(ses.touched);
  if (!st.days.includes(day)) st.days.push(day);
  ses = null; keep(); save(); sfx.win();
  const n = C.streak(st.days, day).n;
  end(n > 1 ? `${n} days rolling` : 'Ride done', `<ul class="back">${ids.map(id => `<li>${byId(id).name} comes back ${pretty(C.skill(st, id).due)}</li>`).join('')}</ul>`, 'Back to the road', home, { up: true, mood: 'wow' });
}

// Some places block WebAssembly. The plain JavaScript build is slower but runs anywhere.
const plain = () => new Promise((ok, no) => { const t = document.createElement('script'); t.src = 'vendor/sql-asm.js'; t.onload = () => ok(window.initSqlJs()); t.onerror = no; document.head.append(t); });
const ready = window.initSqlJs().catch(plain).then(x => { SQL = x; }).catch(e => { console.error(e); app.innerHTML = '<p class="load">The database didn’t load. Refresh the page to try again.</p>'; throw e; });
home();
ACC.init({
  get: () => st, tell,
  set: m => { const moved = JSON.stringify([m.skills, m.days]) !== JSON.stringify([st.skills, st.days]); st = m; store.set('nohands', st); if (moved && view === 'home') home(); },
  reset: () => { st = { ...C.fresh(), sound: st.sound }; ses = null; keep(); store.set('nohands', st); home(); },
  changed: () => { const s = $('#sync', dlg); if (s) s.textContent = ACC.note; const w = $('#who'); if (w && !!w.querySelector('svg') !== !!ACC.me()) home(); }
});

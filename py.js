// The page's side of running code. A worker keeps the page alive when code hangs, and can be thrown away.
const LIMIT = 8000;
let progress = 0, watcher = () => {};
export const onProgress = f => { watcher = f; f(progress); };
const tell = p => { progress = p; watcher(p); };

// onPage starts the same thing on the page itself, for places that block workers.
function runner(open, onPage) {
  let w, up, n = 0;
  const waiting = new Map();
  const viaWorker = () => new Promise((ok, no) => {
    w = open();
    w.onerror = e => no(e.message || 'worker blocked');
    w.onmessage = ({ data: d }) => {
      if ('progress' in d) return tell(d.progress);
      if (d.dead) return no(d.dead);
      if (d.ready) return ok((op, args) => new Promise((yes, fail) => {
        const id = ++n, t = setTimeout(() => { w.terminate(); waiting.clear(); up = null; boot().catch(() => {}); fail(new Error('hang')); }, LIMIT);
        waiting.set(id, r => { clearTimeout(t); 'value' in r ? yes(r.value) : fail(new Error(r.fail)); });
        w.postMessage({ id, op, args });
      }));
      waiting.get(d.id)?.(d); waiting.delete(d.id);
    };
  });
  const boot = () => up ||= viaWorker().catch(e => { console.warn('Code is running on the page itself.', e); w?.terminate(); return onPage(); }).catch(e => { up = null; throw e; });
  return { boot, ask: async (op, args) => (await boot())(op, args) };
}
const python = runner(() => new Worker(new URL('./pyworker.js', import.meta.url), { type: 'module' }), async () => (await import('./pyload.js')).start(tell));
export const boot = () => python.boot().then(a => { tell(100); return a; });
export const ask = async (op, args) => (await boot())(op, args);
// onPage: a function that gives back (op, args) => result
export const sqlRunner = onPage => runner(() => new Worker(new URL('./sqlworker.js', import.meta.url)), onPage);
export const HANG = { ok: false, broke: true, msg: 'It never finished, so I stopped it. Look for a loop that never ends.', rows: [] };

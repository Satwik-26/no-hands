// The page's side of Python. A worker keeps the page alive when code hangs, and can be thrown away.
const LIMIT = 8000;
let w, up, n = 0, progress = 0, watcher = () => {};
const waiting = new Map();
export const onProgress = f => { watcher = f; f(progress); };
const tell = p => { progress = p; watcher(p); };

function viaWorker() {
  return new Promise((ok, no) => {
    w = new Worker(new URL('./pyworker.js', import.meta.url), { type: 'module' });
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
}
export function boot() {
  return up ||= viaWorker().catch(async e => { console.warn('Python is running on the page itself.', e); w?.terminate(); return (await import('./pyload.js')).start(tell); }).then(a => { tell(100); return a; }, e => { up = null; throw e; });
}
export async function ask(op, args) { return (await boot())(op, args); }
export const HANG = { ok: false, broke: true, msg: 'It never finished, so I stopped it. Look for a loop that never ends.', rows: [] };

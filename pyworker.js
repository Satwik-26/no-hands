import { start } from './pyload.js';
let ask;
self.onmessage = e => {
  const { id, op, args } = e.data;
  try { postMessage({ id, value: ask(op, args) }); } catch (x) { postMessage({ id, fail: String(x) }); }
};
start(p => postMessage({ progress: p })).then(a => { ask = a; postMessage({ ready: true }); }, x => postMessage({ dead: String(x) }));

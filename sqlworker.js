importScripts('vendor/sql-wasm-inline.js');
Promise.all([initSqlJs(), import('./core.js')]).then(([SQL, C]) => {
  self.onmessage = e => {
    const { id, op, args } = e.data;
    try { postMessage({ id, value: C.sqlOps[op](SQL, args) }); } catch (x) { postMessage({ id, fail: String(x) }); }
  };
  postMessage({ ready: true });
}).catch(x => postMessage({ dead: String(x) }));

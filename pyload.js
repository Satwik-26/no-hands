// Starts Python (Pyodide) and returns ask(op, args). Used by pyworker.js, or by the page itself if workers are blocked.
import { loadPyodide } from './vendor/py/pyodide.mjs';
import { RUNNER } from './pyrunner.js';
const TOTAL = 8647684 + 2424003; // bytes of the two big files, for the progress figure

export async function start(tell, opts = {}) {
  const real = globalThis.fetch; let got = 0;
  if (tell) globalThis.fetch = async (...a) => {
    const r = await real(...a);
    if (!r.ok || !r.body || !/\.(wasm|zip)/.test(String(a[0]?.url || a[0]))) return r;
    const count = new TransformStream({ transform(c, k) { got += c.length; tell(Math.min(99, Math.round(got / TOTAL * 100))); k.enqueue(c); } });
    return new Response(r.body.pipeThrough(count), { status: r.status, headers: r.headers });
  };
  try {
    const py = await loadPyodide({ lockFileContents: { info: { abi_version: '2025_0', arch: 'wasm32', platform: 'emscripten_4_0_9', python: '3.13.2', version: '0.29.5' }, packages: {} }, packageBaseUrl: 'about:blank', ...opts });
    py.runPython(RUNNER);
    const handle = py.globals.get('handle');
    return (op, args) => JSON.parse(handle(op, JSON.stringify(args)));
  } finally { globalThis.fetch = real; }
}

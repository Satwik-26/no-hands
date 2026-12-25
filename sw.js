// Keeps the app on the device so it opens with no internet.
// A new version downloads in the background and takes over from the home screen (app.js says when), so one visit never mixes two versions.
const APP = 'app-7e8d0366c031'; // stamped by `npm run make`, so every change to the files is a new version
const PYTHON = 'python-0.29.5'; // its own cache, so an app update doesn't download 12 MB again
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'app.js', 'art.js', 'core.js', 'content.js', 'content-py.js', 'content-algo.js', 'content-ml.js', 'py-made.js', 'py.js', 'pyload.js', 'pyrunner.js', 'pyworker.js', 'sqlworker.js', 'account.js', 'config.js', 'privacy.html', 'vendor/firebase.js', 'vendor/sql-wasm-inline.js', 'icons/180.png', 'icons/192.png', 'fonts/lexend-latin-400-normal.woff2', 'fonts/lexend-latin-600-normal.woff2', 'fonts/lexend-latin-800-normal.woff2', 'fonts/jetbrains-mono-latin-400-normal.woff2', 'fonts/jetbrains-mono-latin-700-normal.woff2'];
const PY_FILES = ['pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip'].map(f => 'vendor/py/' + f);

// 'reload', not 'no-cache': when a page hasn't changed the host leaves its security headers out, and the old ones would stay.
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== APP && k !== PYTHON) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'now') self.skipWaiting();
  if (e.data === 'python') e.waitUntil(caches.open(PYTHON).then(async c => { for (const f of PY_FILES) if (!await c.match(f)) await c.add(f); }).catch(() => {}));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request.mode === 'navigate' && !u.pathname.endsWith('/privacy.html') ? './' : e.request, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r.status === 200 && u.pathname.includes('/vendor/py/')) { const copy = r.clone(); e.waitUntil(caches.open(PYTHON).then(c => c.put(e.request, copy)).catch(() => {})); }
    return r;
  })());
});

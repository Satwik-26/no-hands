// Installs the service worker, cuts the internet, does a SQL and a Python answer, then checks that a new version takes over. Run from the app folder.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const heads = Object.fromEntries(JSON.parse(fs.readFileSync('vercel.json')).headers[0].headers.map(h => [h.key, h.value]));
let swap = s => s, hits = [];
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(process.cwd(), u === '/' ? 'index.html' : u); hits.push(u); fs.readFile(f, (e, d) => { 
  const out = !e && /sw\.js|app\.js/.test(u) ? swap(String(d)) : d, etag = `"${require('crypto').createHash('md5').update(out || '').digest('hex')}"`, keep = { etag, 'cache-control': 'public, max-age=0, must-revalidate' };
  if (q.headers['if-none-match'] === etag) return r.writeHead(304, keep).end(); // like Vercel: "not changed" comes without the security headers
  r.writeHead(e ? 404 : 200, { ...heads, ...keep, 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(out); }); }).listen(8151);
const ok = (x, m) => { if (!x) throw new Error('FAILED ' + m); console.log('ok', m); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
  p.on('console', m => /error|warn/.test(m.type()) && console.log('  console:', m.text().slice(0, 200))); p.on('pageerror', e => console.log('  error:', e.message));
  const cdp = await c.newCDPSession(p), url = 'http://localhost:8151/';
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
  const bad = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.map(e => e.errorId).filter(e => e !== 'in-incognito'); ok(!bad.length, 'installable ' + bad);
  await p.evaluate(() => navigator.serviceWorker.controller.postMessage('python')); await p.evaluate(async () => { while ((await (await caches.open('python-0.29.5')).keys()).length < 4) await new Promise(y => setTimeout(y, 50)); });
  await new Promise(y => { srv.close(y); srv.closeAllConnections(); });
  await p.goto(url + '?from=x'); ok(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px Lexend') && document.fonts.check('16px "JetBrains Mono"'))), 'opens offline with its fonts');
  await p.screenshot({ path: 'shots/offline-home.png' });
  await p.click('#go'); await p.waitForSelector('.code'); ok((await p.locator('table').count()) > 0, 'SQL runs offline');
  await p.goto(url); await p.click('[data-track=py]'); await p.click('[data-id=py-func]'); await p.click('#b'); await p.click('#ck'); await p.waitForSelector('.foot.bad', { timeout: 40000 }); ok(/spaces/.test(await p.textContent('.foot p')), 'Python runs offline');
  swap = s => s.replace(/'app-\w+'/, "'app-next'").replace('Start riding', 'New version'); heads['Content-Security-Policy'] += '; frame-src https://new.example'; await new Promise(y => srv.listen(8151, y)); hits = [];
  await p.goto(url); await p.click('#go'); await p.waitForSelector('.play'); await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); while (!r.waiting) await new Promise(y => setTimeout(y, 50)); });
  await p.waitForTimeout(500); ok(await p.locator('.play').count(), 'an update doesn’t cut into a ride'); ok(!hits.some(h => h.includes('/vendor/py/')), 'an update doesn’t download Python again');
  await p.click('#quit'); await p.waitForFunction(async () => (await caches.keys()).sort().join() === 'app-next,python-0.29.5', null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1000);
  ok((await p.evaluate(() => caches.keys())).sort().join() === 'app-next,python-0.29.5' && /const web/.test(await p.evaluate(() => fetch('app.js').then(r => r.text()))) && await p.evaluate(() => performance.getEntriesByType('navigation')[0].type) === 'reload', 'the new version takes over on the home screen');
  ok(/new\.example/.test(await p.evaluate(async () => (await caches.match('./')).headers.get('content-security-policy'))), 'and brings its new security headers');
  await b.close(); process.exit();
})().catch(e => { console.log(e.message.slice(0, 400)); process.exit(1); });

// Checks the live site in a clean browser with no login: rides, installing, and with the internet off. Run: node checks/site.cjs https://no-hands.vercel.app
const { chromium } = require('playwright'), url = process.argv[2], proxy = process.env.HTTPS_PROXY && { server: process.env.HTTPS_PROXY };
const ok = (x, m) => { if (!x) throw new Error('FAILED ' + m); console.log('ok', m); };
(async () => {
  const b = await chromium.launch({ proxy }), c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' }), p = await c.newPage();
  p.on('console', m => /error|warn/.test(m.type()) && console.log('  console:', m.text().slice(0, 200))); p.on('pageerror', e => console.log('  error:', e.message));
  const { TRACKS } = await import('../core.js'), { codeOf } = await import('../content.js');
  const rides = async w => {
    for (const [t, id] of [['sql', 'where'], ['py', 'py-func'], ['al', 'al-hash'], ['ml', 'ml-spread']]) { await p.goto(url); await p.click(`[data-track=${t}]`); await p.click(`[data-id=${id}]`); await p.click('#b'); await p.waitForSelector('textarea');
      const h = (await p.textContent('h1')).trim(), sk = TRACKS[t].skills.find(s => s.id === id), task = Object.values(sk).flat().find(x => x?.q && x.lines && h.startsWith(x.q.trim()));
      if (!task) throw new Error('no answer known for: ' + h);
      await p.fill('textarea', codeOf(task)); await p.click('#ck'); await p.waitForSelector('.foot.bad,.foot.good', { timeout: 60000 }); ok(await p.locator('.foot.good').count(), `${t} answer accepted ${w}`); }
  };
  const r = await p.goto(url); ok(r.status() === 200 && p.url().startsWith(url), 'opens with no login'); await p.waitForSelector('#go'); await p.screenshot({ path: 'shots/live.png' });
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  const bad = (await (await c.newCDPSession(p)).send('Page.getInstallabilityErrors')).installabilityErrors.map(e => e.errorId).filter(e => e !== 'in-incognito'); ok(!bad.length, 'installable ' + bad);
  await p.reload(); await c.route('https://accounts.google.com/**', r => r.fulfill({ body: 'Google' })); await p.click('#who'); await p.click('#in'); await p.waitForURL('https://accounts.google.com/**'); const to = new URL(p.url()).searchParams;
  ok(to.get('redirect_uri') === new URL(url).origin + '/' && to.get('client_id'), 'sign in goes to Google'); await p.goto(url);
  ok(await p.evaluate(() => Promise.all(['identitytoolkit', 'securetoken', 'firestore'].map(h => fetch(`https://${h}.googleapis.com/`, { mode: 'no-cors' })))).then(() => true, () => false), 'the saved copy may talk to Firebase');
  await rides('online');
  await p.goto(url); await p.click('[data-track=sql]'); await p.click('[data-id=where]'); await p.click('#b'); await p.fill('textarea', 'with recursive t(n) as (select 1 union all select n+1 from t) select count(*) from t'); await p.click('#run');
  await p.waitForSelector('.foot.bad', { timeout: 12000 }); ok(/never finished/.test(await p.textContent('.foot p')), 'an endless query is stopped');
  await p.goto(url); await p.click('#erase'); await p.click('#yes'); ok(await p.evaluate(() => JSON.parse(localStorage.nohands).days.length === 0 && !localStorage['nohands-ride']), 'progress can be erased');
  await p.evaluate(async () => { navigator.serviceWorker.controller.postMessage('python'); while ((await (await caches.open('python-0.29.5')).keys()).length < 4) await new Promise(y => setTimeout(y, 200)); });
  await c.setOffline(true); await rides('offline'); await b.close();
})().catch(e => { console.log(e.message.slice(0, 500)); process.exit(1); });

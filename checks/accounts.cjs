// Sign-in and syncing on pretend Firebase servers, with a pretend Google page. Needs Java 21 or newer. Run from the app folder:
// npx firebase-tools emulators:exec --project demo-nohands "node checks/accounts.cjs"
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const heads = Object.fromEntries(JSON.parse(fs.readFileSync('vercel.json')).headers[0].headers.map(h => [h.key, h.value.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8085")]));
const CONFIG = "export const ACCOUNTS = { apiKey: 'fake', projectId: 'demo-nohands', clientId: 'fake', emulator: true };";
http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(process.cwd(), u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { ...heads, 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(u === '/config.js' ? CONFIG : d); }); }).listen(8161);
const url = 'http://localhost:8161/', DB = 'http://127.0.0.1:8085/v1/projects/demo-nohands/databases/(default)/documents/users';
const ok = (x, m) => { if (!x) throw new Error('FAILED ' + m); console.log('ok', m); };
const rest = (uid, auth, method = 'GET', body) => fetch(uid ? `${DB}/${uid}` : DB, { method, headers: { ...(auth && { authorization: 'Bearer ' + auth }), 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
const saved = async uid => { const r = await rest(uid, 'owner'); return r.ok ? (await r.json()).fields : null; };
(async () => {
  const b = await chromium.launch();
  const device = async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.who = 'ann';
    p.on('pageerror', e => console.log('  error:', e.message)); p.on('console', m => /Refused|violates/.test(m.text()) && console.log('  console:', m.text().slice(0, 200)));
    await c.route('https://accounts.google.com/**', r => { const q = new URL(r.request().url()).searchParams; r.fulfill({ status: 302, headers: { location: q.get('redirect_uri') + '#' + (p.who ? new URLSearchParams({ state: q.get('state'), id_token: JSON.stringify({ sub: p.who, email: p.who + '@example.com', email_verified: true }) }) : 'state=' + q.get('state') + '&error=access_denied') } }); });
    p.st = () => p.evaluate(() => JSON.parse(localStorage.nohands || '{"skills":{},"days":[]}')); p.me = () => p.evaluate(() => JSON.parse(localStorage['nohands-user'] || 'null'));
    p.ride = (id, o) => p.evaluate(([id, o]) => { const s = JSON.parse(localStorage.nohands || '{"v":1,"skills":{},"days":[],"sound":false,"track":"sql"}'); s.skills[id] = { step: 4, solo: false, lvl: 0, pass: null, due: '2027-01-02', n: 1, t: Date.now(), ...o }; localStorage.nohands = JSON.stringify(s); }, [id, o || {}]).then(() => p.goto(url));
    p.signIn = async who => { p.who = who; await p.click('#who'); await p.click('#in'); await p.waitForURL(url); await p.waitForSelector('dialog[open]', { timeout: 15000 }); const t = await p.textContent('dialog'); await p.click('dialog #x'); return t; };
    p.synced = async want => { for (let i = 0; i < 60; i++) { if (want(await p.st())) return true; await p.waitForTimeout(200); } return false; };
    p.menu = async (...ids) => { await p.click('#who'); for (const id of ids) await p.click('dialog ' + id); };
    p.off = v => c.setOffline(v); await p.goto(url); await p.waitForFunction(() => navigator.serviceWorker.controller); return p;
  };
  const A = await device(), B = await device();
  ok(await A.evaluate(() => !performance.getEntriesByType('resource').some(r => /firebase/.test(r.name) && r.initiatorType === 'script')), 'nothing about accounts loads before you sign in');
  await A.click('#who'); await A.waitForTimeout(400); await A.screenshot({ path: 'shots/acc-in.png' }); await A.click('#x');
  A.who = null; await A.click('#who'); await A.click('#in'); await A.waitForURL(url); await A.waitForTimeout(500); ok(!await A.me(), 'pressing cancel on Google changes nothing');
  await A.goto(url + '#state=x&id_token={"sub":"evil"}'); await A.waitForTimeout(500); ok(!await A.me(), 'a sign-in this device didn’t start is ignored');
  await A.ride('where'); await B.ride('order'); ok(/Up to date/.test(await A.signIn('ann')), 'first device signs in'); const uid = (await A.me()).uid;
  ok((await saved(uid)).skills.mapValue.fields.where, 'what was on the device goes into the account');
  ok(Object.keys(await saved(uid)).sort().join() === 'days,skills,v,wiped', 'only progress is saved');
  await B.signIn('ann'); let s = await B.st(); ok(s.skills.where && s.skills.order, 'the second device joins both'); await A.reload(); ok(await A.synced(s => s.skills.order), 'and the first one gets them too');
  await B.off(true); await B.goto(url); await B.ride('join'); await B.click('#who'); await B.waitForFunction(() => /offline/i.test(document.querySelector('#sync')?.textContent)); await B.screenshot({ path: 'shots/acc-off.png' });
  await B.click('#out'); await B.click('#yes'); await B.waitForFunction(() => /still signed in/.test(document.querySelector('dialog').textContent)); ok((await B.st()).skills.join, 'you can’t sign out while rides haven’t synced'); await B.click('#x');
  await A.ride('case'); await A.waitForTimeout(500); await B.off(false); ok(await B.synced(s => s.skills.case && s.skills.join), 'rides from offline and online both survive'); await A.reload(); ok(await A.synced(s => s.skills.join), 'on both devices');
  await A.menu(); await A.waitForTimeout(400); await A.screenshot({ path: 'shots/acc-me.png' }); await A.click('#x');
  await A.click('#erase'); await A.click('#yes'); for (let i = 0; i < 40 && (await saved(uid)).skills.mapValue.fields; i++) await A.waitForTimeout(250); await B.reload(); ok(await B.synced(s => !Object.keys(s.skills).length && !s.days.length), 'erasing reaches the other device');
  await B.ride('having'); ok((await A.reload(), await A.synced(s => s.skills.having)), 'and rides after it still sync');
  await A.menu('#out', '#yes'); await A.waitForFunction(() => !localStorage['nohands-user'] && !document.querySelector('dialog[open]')); ok(!Object.keys((await A.st()).skills).length && (await saved(uid)).skills.mapValue.fields.having, 'signing out clears the device, not the account');
  await A.ride('count'); await A.signIn('bob'); const bob = (await A.me()).uid; ok(bob !== uid && !(await A.st()).skills.having && !(await saved(uid)).skills.mapValue.fields.count, 'two people on one device don’t mix');
  // privacy rules, straight against the database
  const token = await A.evaluate(() => new Promise(y => { const q = indexedDB.open('firebaseLocalStorageDb'); q.onsuccess = () => { const g = q.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAll(); g.onsuccess = () => y(g.result[0].value.stsTokenManager.accessToken); }; }));
  const doc = (x = {}) => ({ fields: { v: { integerValue: 1 }, skills: { mapValue: { fields: {} } }, days: { arrayValue: { values: [] } }, wiped: { integerValue: 0 }, ...x } });
  const list = (...x) => ({ arrayValue: { values: x.map(stringValue => ({ stringValue })) } });
  ok((await rest(bob, token)).status === 200, 'you can read your own copy');
  for (const [m, r] of [['read someone else’s', rest(uid, token)], ['read with no sign-in', rest(uid)], ['change someone else’s', rest(uid, token, 'PATCH', doc())], ['delete someone else’s', rest(uid, token, 'DELETE')], ['list everyone', rest('', token)], ['save extra things', rest(bob, token, 'PATCH', doc({ junk: { stringValue: 'x' } }))], ['save the wrong shape', rest(bob, token, 'PATCH', doc({ days: { stringValue: 'x' } }))],
    ['save text that isn’t a day', rest(bob, token, 'PATCH', doc({ days: list('x'.repeat(9e5)) }))], ['save a number as a day', rest(bob, token, 'PATCH', doc({ days: { arrayValue: { values: [{ integerValue: 5 }] } } }))],
    ['save a made-up kind of lesson name', rest(bob, token, 'PATCH', doc({ skills: { mapValue: { fields: { 'A b!': { integerValue: 1 } } } } }))], ['save an erase from the future', rest(bob, token, 'PATCH', doc({ wiped: { integerValue: Date.now() + 9e8 } }))],
    ['leave a part out', rest(bob, token, 'PATCH', { fields: { v: { integerValue: 1 } } })], ['write anywhere else', fetch(DB.replace(/users$/, 'other/x'), { method: 'PATCH', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(doc()) })]]) ok((await r).status === 403, 'you can’t ' + m);
  const years = Array.from({ length: 8000 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
  ok((await rest(bob, token, 'PATCH', doc({ days: list(...years), wiped: { integerValue: Date.now() } }))).status === 200, 'twenty years of practice still saves'); ok((await rest(bob, token, 'PATCH', doc())).status === 403, 'you can’t undo an erase');
  // deleting
  await A.menu('#out', '#yes'); await A.waitForFunction(() => !localStorage['nohands-user'] && !document.querySelector('dialog[open]')); await A.signIn('ann');
  await B.menu('#del', '#yes'); await B.waitForFunction(() => /is deleted/.test(document.querySelector('dialog[open]')?.textContent), null, { timeout: 15000 }); ok(!await saved(uid) && !await B.me() && (await B.st()).skills.having, 'deleting removes the account and keeps the device’s copy');
  await A.reload(); await A.waitForFunction(() => !localStorage['nohands-user'], null, { timeout: 15000 }); await A.waitForTimeout(500); ok(!await saved(uid), 'another device doesn’t bring a deleted account back');
  await b.close(); process.exit();
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });

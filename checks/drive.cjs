const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mjs': 'text/javascript', '.wasm': 'application/wasm' };
http.createServer((q, r) => { const f = path.join(process.cwd(), q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(+process.argv[3]);
(async () => {
  const b = await chromium.launch(), only = process.argv[2];
  const { SQL_SKILLS: SKILLS, codeOf: sqlOf } = await import('../content.js');
  for (const [name, vp, scheme] of [['phone', { width: 390, height: 844 }, 'light'], ['desk', { width: 1200, height: 800 }, 'light'], ['dark', { width: 720, height: 900 }, 'dark']]) {
    if (only && only !== name) continue;
    const c = await b.newContext({ viewport: vp, colorScheme: scheme, hasTouch: name==='phone', isMobile: name==='phone' }), p = await c.newPage(); let n = 0;
    p.on('pageerror', e => console.log(name, 'ERR', e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_/.test(m.text()) && console.log(name, m.text()));
    const shot = async (t, full) => { await p.waitForTimeout(450); const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 0) console.log(name, t, 'overflows', w); await p.screenshot({ path: `shots/${name}-${n++}-${t}.png`, fullPage: full }); };
    await p.goto(`http://localhost:${process.argv[3]}/`); await shot('home', true);
    await p.click('#go'); await p.waitForSelector('#nx'); await p.click('#nx'); await shot('watch');
    await p.click('#nx'); await p.click('#nx'); await shot('guess'); await p.click('[data-n]'); await shot('guessed'); await p.click('#ok,#nx');
    // fill: wrong then right
    const right = ['city', 'riders', '='], wrong = ['km', 'rides', '>'];
    for (const w of wrong) await p.click(`[data-c]:text-is("${w}")`); await p.click('#ck'); await shot('fillbad'); await p.click('[data-a="0"]');
    for (const w of right) await p.click(`[data-c]:text-is("${w}")`); await p.click('#ck'); await shot('fillok'); await p.click('#ok');
    await p.click('[data-l="1"]'); await p.click('[data-l="0"]'); await shot('order'); await p.click('[data-l="2"]'); await p.click('#ck'); await p.click('[data-a="0"]');
    for (const i of [1, 0]) await p.click(`[data-p="${i}"]`); await p.click('[data-p="0"]'); for (const i of [0, 1, 2]) await p.click(`[data-l="${i}"]`); await p.click('#ck'); await p.click('#ok');
    // alone, typed only with the key bar
    if (name==='phone') for (const k of ['SELECT', 'name', 'FROM', 'riders', 'WHERE', 'plan', '=']) { if (['name', 'riders', 'plan'].includes(k)) await p.click('[data-t="riders"]'); await p.click(`[data-k="${k}"]`); }
    console.log(name, JSON.stringify(await p.inputValue('#sql'))); await shot('alone', false);
    if (name!=='phone') await p.fill('#sql','SELECT nam FROM riders'); await p.click('#ck'); await shot('broke'); await p.click('[data-a="1"]');
    await p.fill('#sql', "SELECT name FROM riders WHERE plan = 'month'"); await p.click('#ck'); await shot('alonebad', true);
    await p.reload(); console.log(name, 'resume:', await p.textContent('#go')); await p.click('#go'); console.log(name, 'draft kept:', (await p.inputValue('#sql')).length > 0);
    await p.click('#ck'); await p.click('[data-a="0"]'); await shot('solution', true); await p.click('#ck');
    const solve = async () => { const q = (await p.textContent('.stage h2')).trim(); const a = SKILLS.flatMap(s => s.alone).find(a => a.q === q); await p.fill('#sql', sqlOf(a)); await p.click('#ck'); await p.waitForSelector('#ok'); };
    await solve(); await shot('aloneok'); await p.click('#ok'); await shot('end'); await p.click('#ok'); await shot('home2', true);
    // next day: write it again, earn the skill
    await p.evaluate(() => { const s = JSON.parse(localStorage.nohands); s.skills.where.pass = '2020-01-01'; s.skills.where.due = '2020-01-02'; s.skills.having = { step: 4, solo: true, lvl: 1, pass: '2020-01-01', due: '2099-01-01', n: 2, t: 1 }; s.skills.group = { step: 2, solo: false, lvl: 0, pass: null, due: null, n: 0, t: 1 }; localStorage.nohands = JSON.stringify(s); });
    await p.reload(); await shot('home3'); await p.click('[data-id="group"]'); await shot('sheet'); await p.click('#x');
    await p.click('#go'); await solve(); await p.click('#ok'); await shot('cheer');
    await c.close();
  }
  await b.close(); process.exit();
})().catch(e => { console.error(e.message); process.exit(1); });

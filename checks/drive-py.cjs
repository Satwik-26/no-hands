const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mjs': 'text/javascript', '.wasm': 'application/wasm' }, [, , name, port, slow, track = 'py'] = process.argv;
http.createServer((q, r) => { const f = path.join(process.cwd(), q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (slow === 'noworker' && /pyworker/.test(f)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(+port);
const V = { phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, desk: { viewport: { width: 1200, height: 800 } }, dark: { viewport: { width: 720, height: 900 }, colorScheme: 'dark' } }[name];
(async () => {
  const PY_SKILLS = (await import('../core.js')).TRACKS[track].skills, { codeOf } = await import('../content.js');
  const b = await chromium.launch(), p = await (await b.newContext(V)).newPage(); let n = 0;
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error|warning/.test(m.type()) && !/Failed to load|ERR_/.test(m.text()) && console.log(m.text()));
  const shot = async (t, full) => { await p.waitForTimeout(450); const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 0) console.log(t, 'overflows', w); await p.screenshot({ path: `shots/py-${name}-${n++}-${t}.png`, fullPage: full }); };
  const verdict = () => p.waitForSelector('.foot.good,.foot.bad', { timeout: 30000 }).then(e => e.getAttribute('class'));
  await p.goto(`http://localhost:${port}/`); await p.evaluate(() => localStorage.nohands = JSON.stringify({ v: 1, skills: { where: { step: 4, solo: true, lvl: 1, pass: '2026-01-01', due: '2099-01-01', n: 2, t: 5 } }, days: [], sound: false })); await p.reload();
  console.log(await p.textContent('h1')); await p.click('[data-track=py]'); console.log(await p.textContent('h1')); await shot('home', true);
  await p.reload(); console.log('track kept:', await p.textContent('h1'));
  await p.click('#go');
  if (slow === 'all') { await p.click('#quit'); await p.click(`[data-track=${track}]`); await shot('home-' + track, true); await p.click('#go'); // every skill's watch screen, at its widest step
    for (const s of PY_SKILLS) { await p.evaluate(id => { localStorage['nohands-ride'] = JSON.stringify({ track: id.slice(0, 2), items: [{ id, k: 'watch', seed: 4 }, { id, k: 'fill', seed: 4 }, { id, k: 'order', seed: 4 }], i: 0, w: 0, won: [], touched: [] }); }, s.id); await p.reload(); await p.click('#go');
      while (await p.$('#nx')) await p.click('#nx'); await shot(s.id + '-watch', true); await p.click('[data-g]'); await p.click('#ok,#nx');
      const right = [...s.fill.code.matchAll(/\{\{(.+?)\|(.+?)\}\}/g)].map(m => m[1]); await shot(s.id + '-fill', true);
      for (const c of right) await p.evaluate(c => [...document.querySelectorAll('[data-c]:not([disabled])')].find(b => b.textContent === c).click(), c); await p.click('#ck'); console.log(s.id, 'fill', await verdict()); await p.click('#ok');
      for (let i = 0; i < s.order.lines.length; i++) await p.click(`[data-l="${i}"]`); await p.click('#ck'); console.log(s.id, 'order', await verdict()); await shot(s.id + '-order', true); }
    await b.close(); process.exit();
  }
  await shot('watch1'); while (await p.$('#nx')) await p.click('#nx'); await shot('watchguess'); await p.click('[data-g="40"]'); await shot('watchok'); await p.click('#ok');
  await shot('fill'); for (const c of ['km', 'return', '/']) await p.click(`[data-c]:text-is("${c}")`); await p.click('#ck'); await p.waitForTimeout(400); console.log('loading label:', await p.textContent('#foot').catch(() => '')); console.log('fill wrong', await verdict()); await shot('fillbad');
  await p.click('[data-a="0"]'); for (const c of ['minutes', 'return', '/']) await p.click(`[data-c]:text-is("${c}")`); await p.click('#ck'); console.log('fill', await verdict()); await p.click('#ok');
  await shot('order'); for (let i = 0; i < 4; i++) await p.click(`[data-l="${i}"]`); await p.click('#ck'); console.log('order', await verdict()); await p.click('#ok');
  // alone: message(name, km) is whichever task is first
  const q = async () => { const t = (await p.textContent('.stage h1')).trim(); return PY_SKILLS.flatMap(s => s.alone).find(a => a.q === t); };
  let a = await q(); console.log('starter', JSON.stringify(await p.inputValue('#sql'))); await shot('alone', true);
  if (name === 'phone') { for (const k of ['return', '(', 'len(', ')']) await p.click(`[data-k="${k}"]`); await p.click('[data-in]'); console.log('keys', JSON.stringify(await p.inputValue('#sql'))); await p.click('[data-out]'); console.log('out', JSON.stringify(await p.inputValue('#sql'))); }
  else { await p.focus('#sql'); await p.keyboard.press('Control+End'); await p.keyboard.type('for i in [1]:\nif i:\npass'); await p.keyboard.press('Enter'); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.type('return 1'); console.log('typed', JSON.stringify(await p.inputValue('#sql'))); await p.keyboard.press('Escape'); await p.keyboard.press('Tab'); console.log('left the box:', await p.evaluate(() => document.activeElement.id !== 'sql')); }
  const F = a.lines[0][0];
  const tryCode = async (c, t) => { await p.fill('#sql', c); await p.click('#ck'); console.log(t, await verdict(), '|', await p.textContent('.foot p')); await shot(t, true); };
  await tryCode(F + '\n    while True:\n        pass', 'forever');
  await tryCode(F + '\n    return 10 ** 10 ** 9', 'hang'); await tryCode(F + '\n    x = 5\n    return x', 'wrong');
  await p.click('#st'); await p.waitForSelector('#sn'); await p.click('#sn'); await p.click('#sn'); await shot('step', true);
  await p.reload(); await p.click('#go'); console.log('draft kept', (await p.inputValue('#sql')).includes('x = 5')); await p.click('#run'); await p.waitForSelector('#side .mono th:nth-child(3)'); await shot('run', true);
  await p.click('#ck'); await verdict(); await p.click('[data-a="0"]'); await p.click('#st'); await p.waitForSelector('#sn'); await shot('solution', true); await p.click('#ck');
  a = await q(); await tryCode(codeOf(a), 'right'); await p.click('#ok'); await shot('end'); await p.click('#ok'); await shot('home2', true); await p.click('[data-track=sql]'); console.log(await p.textContent('h1'));
  await b.close(); process.exit();
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });

// Checks that the installed app has every file it needs offline, and that its version changes with the files. --make saves the version.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const sw = readFileSync('sw.js', 'utf8'), files = eval(sw.match(/const FILES = (\[.*?\]);/s)[1]).map(f => f === './' ? 'index.html' : f);
for (const f of files) assert(existsSync(f), 'missing ' + f);
for (const f of readdirSync('.')) if (f.endsWith('.js') && f !== 'sw.js') assert(files.includes(f), f + ' is not saved for offline use, add it to sw.js');
for (const f of readdirSync('fonts')) if (f.endsWith('.woff2')) assert(files.includes('fonts/' + f), f);
for (const [, f] of readFileSync('index.html', 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) assert(files.includes(f), f + ' is on the page but not saved');
for (const i of JSON.parse(readFileSync('manifest.webmanifest')).icons) assert.equal(readFileSync(i.src).readUInt32BE(16) + 'x' + readFileSync(i.src).readUInt32BE(20), i.sizes);
const h = createHash('sha256'); for (const f of files) h.update(f).update(readFileSync(f)); h.update(readFileSync('vercel.json')).update(sw.replace(/'app-\w+'/, ''));
const id = `'app-${h.digest('hex').slice(0, 12)}'`;
if (process.argv.includes('--make')) writeFileSync('sw.js', sw.replace(/'app-\w+'/, id));
else assert(sw.includes(id), 'the app version is out of date, run npm run make');
console.log('ok: installed app, version ' + id);

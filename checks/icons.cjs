// Draws the app icons from art.js. Run from the app folder after changing the drawing.
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
(async () => {
  const { face } = await import(pathToFileURL(path.resolve('art.js'))), b = await chromium.launch(), p = await b.newPage();
  for (const [name, size, part] of [['180', 180, 82], ['192', 192, 82], ['512', 512, 82], ['mask', 512, 62]]) { // mask leaves room for round icons
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<style>:root{--art-ink:#241b4b;--art-hat:#ff5a45}body{margin:0;height:100vh;display:grid;place-items:center;background:#ffc933}svg{width:${part}%}</style>${face('happy')}`);
    await p.screenshot({ path: `icons/${name}.png` });
  }
  await b.close();
})();

// Malt die App-Symbole aus dem SVG in grafik.js. iOS verlangt PNG. Braucht Playwright.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const G = require('./regeln-laden'); require('../src/oberflaeche/daemonen.js'); require('../src/oberflaeche/grafik.js');
(async () => {
  const ziel = path.join(__dirname, '../symbole'); fs.mkdirSync(ziel, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage();
  for (const g of [180, 192, 512]) {
    await p.setViewportSize({ width: g, height: g });
    await p.setContent('<style>body{margin:0}svg{display:block;width:' + g + 'px;height:' + g + 'px}</style>' + G.Grafik.symbol());
    await p.screenshot({ path: path.join(ziel, 'symbol-' + g + '.png') });
  }
  await b.close(); console.log('symbole/ fertig');
})();

// Genera los iconos PNG de la app a partir de assets/icons/icon.svg (requiere Playwright).
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const dir = join(__dirname, '../assets/icons');
const svg = readFileSync(join(dir, 'icon.svg'), 'utf8');
(async () => {
  const browser = await chromium.launch();
  for (const [name, size, pad] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-maskable-512', 512, 0.1]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const inner = size * (1 - 2 * pad);
    await page.setContent(`<body style="margin:0;background:#1d3557;display:grid;place-items:center;height:${size}px">
      <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`);
    await page.screenshot({ path: join(dir, `${name}.png`) });
    await page.close();
  }
  await browser.close();
})();

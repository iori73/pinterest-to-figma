// Render one Community image (HTML) to PNG with Playwright.
//
//   node scripts/render-asset.cjs assets/bold/cover.html assets/bold/cover.png 960 480 2
//   node scripts/render-asset.cjs assets/bold/icon.html  assets/bold/icon-128.png 128 128 1
//
// Cover / carousel: 960x480 at scale 2 -> 1920x960. Icon: 128x128 at scale 1.
// Playwright is not a dependency of the plugin. Point PLAYWRIGHT at any install:
//   PLAYWRIGHT=/path/to/node_modules/playwright node scripts/render-asset.cjs ...
const path = require('path');
const pw = process.env.PLAYWRIGHT || 'playwright';
const { chromium } = require(pw);

(async () => {
  const [inp, out, w, h, s] = process.argv.slice(2);
  if (!inp || !out) { console.error('usage: render-asset.cjs in.html out.png width height scale'); process.exit(1); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w || 960, height: +h || 480 }, deviceScaleFactor: +s || 2 });
  await page.goto('file://' + path.resolve(inp), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500); // fit.js and layout scripts run after fonts are ready
  const failed = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'error').map(f => f.family));
  if (failed.length) console.warn('fonts failed to load:', [...new Set(failed)].join(', '));
  await page.screenshot({ path: out });
  await browser.close();
  console.log('wrote', out);
})();

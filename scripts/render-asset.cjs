// Render one Community image (HTML) to PNG with Playwright.
//
//   node scripts/render-asset.cjs assets/arrow/cover.html assets/arrow/cover.png 1920 1080 1
//   node scripts/render-asset.cjs assets/arrow/icon.html  assets/arrow/icon-128.png 128 128 1
//
// Figma Community takes covers and carousel images at 1920x1080 and icons at 128x128,
// and crops the sides of any other ratio. Other sizes are refused for those names.
// Playwright is not a dependency of the plugin. Point PLAYWRIGHT at any install:
//   PLAYWRIGHT=/path/to/node_modules/playwright node scripts/render-asset.cjs ...
const path = require('path');
const pw = process.env.PLAYWRIGHT || 'playwright';
const { chromium } = require(pw);

(async () => {
  const [inp, out, w, h, s] = process.argv.slice(2);
  if (!inp || !out) { console.error('usage: render-asset.cjs in.html out.png width height scale'); process.exit(1); }
  const kind = (/^(cover|carousel|icon)/.exec(path.basename(out)) || [])[1];
  const size = `${(+w || 960) * (+s || 2)}x${(+h || 540) * (+s || 2)}`, want = kind === 'icon' ? '128x128' : '1920x1080';
  if (kind && size !== want) { console.error(`${out}: ${size} would be cropped on Figma Community. ${kind} must be ${want}.`); process.exit(1); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w || 960, height: +h || 540 }, deviceScaleFactor: +s || 2 });
  await page.goto('file://' + path.resolve(inp), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500); // fit.js and layout scripts run after fonts are ready
  const failed = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'error').map(f => f.family));
  if (failed.length) console.warn('fonts failed to load:', [...new Set(failed)].join(', '));
  await page.screenshot({ path: out });
  await browser.close();
  console.log('wrote', out);
})();

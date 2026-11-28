// 7.53: the Mac icon is the true 3D wax seal, as the page shows it at the door: the face (inkwellSeal), the wax's own
// thickness below it (inkWaxSide) and the shadow it casts on the paper. The owner's words (28 November 2026): "the app's
// logo in the mac mini is shrunken and does not show the true 3D wax seal design with no white squares around it".
// Until 7.52 the .icns held the face alone (round_1024 from make_icons.mjs).
//
// The door seal (#doorSeal) is drawn by the page itself, alone (everything else hidden, nothing behind it), resting
// (no rise, hover or press), by day, at 12 device pixels to each of its CSS pixels, with room for the whole of its
// shadow. pack_mac3d.py then sets it on its 1024 canvas and writes the Mac's .icns and launcher image.
//
// Run from the repository: node tools/icons/mac_seal3d.mjs   (needs Playwright and Chromium), then
// python3 tools/icons/pack_mac3d.py
import { createRequire } from 'module';
// Playwright is found the way require() finds it (an import of a package outside node_modules is not)
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs';
import path from 'path';
const ROOT = process.cwd(), OUT = path.join(ROOT, 'tools', 'icons', 'out');
fs.mkdirSync(OUT, { recursive: true });
const SCALE = 12, PAD = 40;   // the shadow reaches about 30 CSS px beyond the seal's box; 40 leaves it whole
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: SCALE })).newPage();
await page.route('http://127.0.0.1:8317/**', r => r.abort());
await page.goto('file://' + path.join(ROOT, 'Inkwell.html'), { waitUntil: 'load', timeout: 180000 });
await page.waitForTimeout(3000);
await page.evaluate(() => {
  document.documentElement.removeAttribute('data-theme');
  const s = document.getElementById('doorSeal');
  if (s) ['rise', 'hover', 'down', 'knock'].forEach(c => s.classList.remove(c));
});
await page.addStyleTag({ content: '*{animation:none!important;transition:none!important} html,body{background:transparent!important}'
  + ' body *{visibility:hidden!important} #doorSeal,#doorSeal *{visibility:visible!important}' });
await page.waitForTimeout(500);
const seal = await page.$('#doorSeal');
if (!seal) { console.error('no #doorSeal in Inkwell.html'); process.exit(1); }
const bb = await seal.boundingBox();
await page.screenshot({ path: path.join(OUT, 'mac3d_raw.png'), omitBackground: true,
  clip: { x: bb.x - PAD, y: bb.y - PAD, width: bb.width + 2 * PAD, height: bb.height + 2 * PAD } });
await browser.close();
console.log('the 3D door seal rendered:', path.join(OUT, 'mac3d_raw.png'), JSON.stringify(bb));

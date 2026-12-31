// Inkwell's Tabula room: a page filled past the window's foot, then typed at a person's pace; every painted frame inside the room
// records the paper's height and the grey canvas's foot, counting each dip (a shrink that comes back), which is the pale band
const pw = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http');
const [ROOT, mode] = process.argv.slice(2);
const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await pw.chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/Inkwell.html', { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(2500);
  await p.evaluate((mode) => { try { closeDoor(); } catch (e) {} try { setMode(mode === 'night' ? 'dark' : 'light'); } catch (e) {} }, mode); await p.waitForTimeout(1200);
  await p.evaluate(() => { openTabulaStage(); }); await p.waitForTimeout(4000);
  const fr = p.frames().find((f) => f !== p.mainFrame() && f.url().indexOf('about:') === 0) || p.frames().find((f) => f !== p.mainFrame());
  if (!fr) { console.log(JSON.stringify({ mode, room: false, errs })); await b.close(); srv.close(); return; }
  await fr.waitForSelector('#editor', { timeout: 30000 });
  const dark = await fr.evaluate(() => document.documentElement.classList.contains('cd-dark') || document.documentElement.classList.contains('cd-sdark'));
  await fr.focus('#editor');
  for (let i = 0; i < 26; i++) { await p.keyboard.type('A line written before the test begins, to fill the page past its foot.'); await p.keyboard.press('Enter'); }
  await p.waitForTimeout(1500);
  await fr.evaluate(() => { const pa = document.querySelector('.paper'), cv = document.querySelector('.canvas') || pa.parentElement; window.__f = [];
    (function f() { const cr = cv.getBoundingClientRect(); window.__f.push([Math.round(performance.now()), pa.offsetHeight, Math.round(cr.bottom), Math.round(cr.height)]); requestAnimationFrame(f); })(); });
  for (let i = 0; i < 30; i++) { await p.keyboard.type(i % 10 === 9 ? '\n' : 'word ', { delay: 0 }); await p.waitForTimeout(110); }
  await p.waitForTimeout(500);
  const f = await fr.evaluate(() => window.__f);
  let dips = 0, worst = 0;
  for (let i = 1; i < f.length - 1; i++) { const d = f[i - 1][1] - f[i][1]; if (d > 4) { for (let j = i + 1; j < Math.min(f.length, i + 12); j++) if (f[j][1] >= f[i - 1][1] - 2) { dips++; worst = Math.max(worst, d); break; } } }
  console.log(JSON.stringify({ mode, dark, frames: f.length, dips, worstShrinkPx: worst, errs: errs.slice(0, 2) }));
  await b.close(); srv.close();
});

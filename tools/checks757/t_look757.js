// Tabula in Inkwell: the status bar's and the page prompt's colours by Day and by Night, with a picture of each (for checks only)
const pw = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http');
const [ROOT, OUT] = process.argv.slice(2);
const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); });
function lum(c) { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); }
function ratio(a, b) { const x = lum(a), y = lum(b); return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); }
srv.listen(0, '127.0.0.1', async () => {
  const b = await pw.chromium.launch(); const res = [];
  for (const mode of ['day', 'night']) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/Inkwell.html', { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(2500);
    await p.evaluate((mode) => { try { closeDoor(); } catch (e) {} try { setMode(mode === 'night' ? 'dark' : 'light'); } catch (e) {} }, mode); await p.waitForTimeout(1200);
    await p.evaluate(() => { openTabulaStage(); }); await p.waitForTimeout(4500);
    const fr = p.frames().find((f) => f !== p.mainFrame());
    await fr.waitForSelector('#editor', { timeout: 30000 });
    const st = await fr.evaluate(() => { const g = (s) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e); let bg = c.backgroundColor, n = e;
        while (/rgba\(0, 0, 0, 0\)|transparent/.test(bg) && n.parentElement) { n = n.parentElement; bg = getComputedStyle(n).backgroundColor; } return { color: c.color, bg, shown: e.offsetHeight > 0 }; };
      return { dark: document.documentElement.classList.contains('cd-dark') || document.documentElement.classList.contains('cd-sdark'), bar: g('.statusbar'), prompt: g('.page-prompt'), paper: getComputedStyle(document.querySelector('.paper')).backgroundColor }; });
    for (const k of ['bar', 'prompt']) if (st[k]) st[k].ratio = ratio(st[k].color, st[k].bg);
    await p.screenshot({ path: OUT + '/tabula_' + mode + '.png' });
    res.push(Object.assign({ mode }, st, { errs: errs.slice(0, 2) })); await p.context().close();
  }
  console.log(JSON.stringify(res)); await b.close(); srv.close();
});

// Inkwell 7.57: the Guide's "This copy", read from a page served over http (as the apps serve it), and the page's version marks.
const pw = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = process.argv[2];
const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await pw.chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/Inkwell.html', { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(2500);
  const out = await p.evaluate(async () => { try { closeDoor(); } catch (e) {}
    let el = document.getElementById('thisCopy'); let made = false;
    if (!el) { el = document.createElement('div'); el.id = 'thisCopy'; document.body.appendChild(el); made = true; }
    try { inkThisCopy(); } catch (e) { return { err: String(e) }; }
    for (let i = 0; i < 40 && !/author\u2019s|changed|no checksum/.test(el.textContent); i++) await new Promise((r) => setTimeout(r, 250));
    return { build: BUILD, header: (document.querySelector('header') || {}).textContent ? (document.querySelector('header').textContent.match(/v7\.\d+/) || [''])[0] : '', made, text: el.textContent.replace(/\s+/g, ' ').slice(0, 260) }; });
  console.log(JSON.stringify(Object.assign(out, { errs: errs.slice(0, 3) })));
  await b.close(); srv.close();
});

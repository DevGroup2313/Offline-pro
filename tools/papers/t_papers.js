// Inkwell 7.53: the four wisteria papers, and Gilt's night in champagne taupe (the owner's words, 28 November 2026). Opens the page
// from its file and makes a note. Then:
//   1. the paper menu holds ten swatches in two rows: the six (Foolscap, Gilt, Lapis, Claret, Laurel, Vespers), then Hydrangea,
//      Orchid, Lilac grey and Wisteria, each named
//   2. each new paper, chosen, dresses the note in its own day shade (its top is Clavis's)
//   3. by night each new paper is its own deep night, and Gilt is champagne taupe (#423833), no longer the old brass
//   4. the six papers keep their day shades and their other nights
//   5. no page error
// usage: node tools/papers/t_papers.js Inkwell.html [--expect-bug]   (--expect-bug: the page is 7.52, and the test passes when it shows six papers)
const { chromium } = require('playwright'); const path = require('path');
const [file, flag] = process.argv.slice(2); const bug = flag === '--expect-bug';
if (!file) { console.log('usage: node t_papers.js Inkwell.html [--expect-bug]'); process.exit(2); }
let pass = 0, fail = 0; const ok = (c, m, d) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || d === undefined ? '' : '  ' + JSON.stringify(d).slice(0, 600))); c ? pass++ : fail++; };
const NEW = [['hydrangea', 'Hydrangea', 'rgb(223, 224, 246)', 'rgb(36, 38, 63)'], ['orchid', 'Orchid', 'rgb(241, 220, 239)', 'rgb(56, 33, 58)'],
  ['lilac', 'Lilac grey', 'rgb(232, 227, 238)', 'rgb(44, 40, 51)'], ['wisteria', 'Wisteria', 'rgb(228, 214, 243)', 'rgb(49, 35, 74)']];
const OLD = [['ivory', 'rgb(249, 243, 226)', 'rgb(46, 43, 37)'], ['gold', 'rgb(242, 226, 182)', 'rgb(66, 56, 51)'], ['sky', 'rgb(214, 231, 238)', 'rgb(27, 44, 59)'],
  ['rose', 'rgb(241, 216, 214)', 'rgb(58, 29, 34)'], ['sage', 'rgb(217, 232, 219)', 'rgb(31, 47, 35)'], ['violet', 'rgb(223, 225, 238)', 'rgb(38, 37, 57)']];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  try {
    await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { document.documentElement.removeAttribute('data-theme'); });
    const id = await p.evaluate(() => { const n = newStickyNote(); n.text = 'Read Shannon (1948)'; saveState(); renderStickyPins(); return n.id; });
    await p.waitForTimeout(600);
    await p.evaluate((id) => { const n = state.stickyNotes.find((x) => x.id === id); openStickyMenu(n, document.querySelector('.sticky-note') || document.body); }, id);
    await p.waitForTimeout(500);
    const M = await p.evaluate(() => { const dots = [...document.querySelectorAll('.sticky-card-menu-back [data-sn-col]')];
      return { ids: dots.map((d) => d.getAttribute('data-sn-col')), names: dots.map((d) => d.getAttribute('aria-label')), tops: dots.map((d) => Math.round(d.getBoundingClientRect().top)) }; });
    if (bug) ok(M.ids.length === 6, 'Inkwell 7.52 shows six papers', M);
    else {
      ok(M.ids.join() === 'ivory,gold,sky,rose,sage,violet,hydrangea,orchid,lilac,wisteria', '1. ten papers: the six, then the four wisteria papers', M.ids);
      ok(M.names.join() === 'Foolscap,Gilt,Lapis,Claret,Laurel,Vespers,Hydrangea,Orchid,Lilac grey,Wisteria', '1. each named', M.names);
      ok(new Set(M.tops.slice(0, 6)).size === 1 && new Set(M.tops.slice(6)).size === 1 && M.tops[6] > M.tops[0], '1. in two rows: the six, then the four', M.tops);
    }
    await p.evaluate(() => document.querySelectorAll('.sticky-card-menu-back').forEach((x) => x.remove()));
    const dress = async (col, night) => p.evaluate(async ([id, col, night]) => {
      const n = state.stickyNotes.find((x) => x.id === id); n.color = col;
      if (night) document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme');
      saveState(); renderStickyPins(); await new Promise((r) => setTimeout(r, 450));
      const el = document.querySelector('.sticky-note'); if (!el) return null; const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, img: cs.backgroundImage.slice(0, 90) };
    }, [id, col, night]);
    if (!bug) for (const [col, name, day, nite] of NEW) {
      const d = await dress(col, false), n = await dress(col, true);
      ok(d && (d.bg === day || d.img.includes(day)), '2. ' + name + ' by day: its own shade', d);
      ok(n && (n.bg === nite || n.img.includes(nite)), '3. ' + name + ' by night: its own deep night', n);
    }
    for (const [col, day, nite] of OLD) {
      const d = await dress(col, false), n = await dress(col, true);
      if (bug && col === 'gold') { ok(n && (n.bg === 'rgb(59, 50, 29)' || n.img.includes('rgb(59, 50, 29)')), 'Inkwell 7.52: Gilt by night is the old brass', n); continue; }
      ok(d && (d.bg === day || d.img.includes(day)), '4. ' + col + ' by day as before', d);
      ok(n && (n.bg === nite || n.img.includes(nite)), (col === 'gold' ? '3. Gilt by night: champagne taupe' : '4. ' + col + ' by night as before'), n);
    }
    ok(errs.length === 0, '5. no page error', errs);
  } catch (e) { ok(false, 'the test ran to its end', String(e).slice(0, 300)); }
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); process.exit(fail ? 1 : 0);
})();

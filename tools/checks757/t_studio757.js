/* INKWELL | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Inkwell 7.57: the 7.56 test of: its own Author Studio (ink-studio.js). The entry in the Studio menu; the three rooms; the desk making way; a key
   pressed is chosen and its menu stays shut; Rewrite for Inkwell's own words, and the writer's own work left alone; Add after; the look
   in gold by day with its panel clear of the bar and of the part; a key moved in the top bar; Around it; Delete; Copy and Paste; Undo;
   the changes as data; Changes; Versions kept and come back to; every change taken back; kept over a reload; by Night; the version.
   node t_studio756.js PAGE [OUT]   (PAGE: the built page as a file:// address; OUT: a folder for pictures) */
const PAGE = process.argv[2], OUT = process.argv[3] ? process.argv[3] + "/" : null;
const { chromium } = require("playwright");
const R = {}; let pass = 0, fail = 0; const bad = [];
function ok(c, what) { if (c) pass++; else { fail++; bad.push(what); } }
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", e => errs.push(e.message.slice(0, 200)));
  const W = ms => p.waitForTimeout(ms);
  const shot = n => OUT ? p.screenshot({ path: OUT + n + ".png" }) : Promise.resolve();
  const enter = async () => { await p.goto(PAGE, { timeout: 120000 }); await W(4000); if (await p.locator("#doorOpen").isVisible().catch(() => false)) { await p.click("#doorOpen"); await W(2500); } await p.keyboard.press("Escape"); await W(400); const nn = p.getByText("Not now"); if (await nn.count() && await nn.first().isVisible().catch(() => false)) { await nn.first().click(); await W(400); } };
  const mark = (name, fn) => p.evaluate(({ name, src }) => { document.querySelectorAll('[data-test="' + name + '"]').forEach(x => x.removeAttribute("data-test")); const e = (new Function("return (" + src + ")()"))(); if (e) e.setAttribute("data-test", name); return !!e; }, { name, src: fn.toString() });
  const pick = async sel => { const bx = await p.locator(sel).first().boundingBox(); const x = bx.x + Math.min(bx.width / 2, 60), y = bx.y + Math.min(bx.height / 2, 12); await p.mouse.move(x, y); await W(250); const up = await p.evaluate(s => { const e = document.querySelector(s); return !!(e && (e.classList.contains("ink-au-up") || e.closest(".ink-au-up"))); }, sel); await p.mouse.click(x, y); await W(350); return up; };
  const key = async a => { await p.click('#inkAuBar .ink-au-k[data-a="' + a + '"]'); await W(450); };
  const chosen = () => p.evaluate(() => { const c = document.querySelector(".ink-au-ch"); return c ? c.tagName.toLowerCase() + "." + String(c.className).split(" ")[0] : null; });
  const vis = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const out = []; (function w(n) { for (let c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) out.push(c.nodeValue); else if (c.nodeType === 1 && getComputedStyle(c).display !== "none") w(c); } })(e); return out.join("").replace(/\s+/g, " ").trim(); }, sel);
  await enter(); await p.evaluate(() => localStorage.removeItem("inkwell_author_v1"));
  R.version = await p.evaluate(() => (typeof BUILD !== "undefined" ? BUILD : "") + " | " + (/v7\.57/.test(document.querySelector("header").textContent) ? "v7.57 shown" : "not shown"));
  ok(/^7\.57 · XXXI/.test(R.version) && /v7\.57 shown/.test(R.version), "Inkwell 7.57: " + R.version);
  // the entry in Inkwell's Studio menu
  await p.locator("header button", { hasText: "Studio" }).first().click(); await W(600);
  R.item = await p.evaluate(() => { const i = document.getElementById("inkAuItem"); return i ? i.textContent : null; });
  ok(/Author Studio/.test(R.item || ""), "Inkwell's Studio menu holds the Author Studio: " + R.item);
  await p.click("#inkAuItem"); await W(900);
  R.tabs = await p.$$eval("#inkAu .ink-au-tab", ns => ns.map(n => n.textContent).join(","));
  ok(R.tabs === "The page,Changes,Versions", "three rooms: " + R.tabs);
  R.clear = await p.evaluate(() => document.querySelector("body > main").getBoundingClientRect().right <= document.getElementById("inkAu").getBoundingClientRect().left + 1);
  ok(R.clear, "the desk makes way for the panel");
  // a key pressed is chosen, and its menu does not open
  await mark("coach", () => [...document.querySelectorAll("header button")].find(x => /^Coach/.test(x.textContent.trim()))); R.liftKey = await pick('[data-test="coach"]');
  R.noMenu = await p.evaluate(() => getComputedStyle(document.getElementById("menu")).display === "none" && /Coach/.test((document.querySelector("#inkAuBar .ink-au-what") || {}).textContent || ""));
  ok(R.liftKey && R.noMenu, "Coach lifts under the pointer; pressing it chooses it, and its menu stays shut");
  await p.keyboard.press("Escape"); await W(200);
  // Inkwell's own words, rewritten where they stand
  R.docH = await mark("dochead", () => [...document.querySelectorAll("body > main *")].find(e => e.children.length === 0 && /^documents$/i.test(e.textContent.trim())));
  await pick('[data-test="dochead"]'); await key("rewrite"); await p.keyboard.type("My drafts"); await p.keyboard.press("Enter"); await W(600);
  R.rw = await vis('[data-test="dochead"]');
  ok(R.docH && R.rw === "My drafts", "Rewrite: Inkwell's own heading, where it stands (" + R.rw + ")");
  // the writer's own work is left alone
  await mark("count", () => [...document.querySelectorAll("body > main *")].find(e => e.children.length === 0 && /^\d+ words$/i.test(e.textContent.trim()) && e.getBoundingClientRect().height > 4));
  if (await p.locator('[data-test="count"]').count()) { await pick('[data-test="count"]'); await key("rewrite");
    R.guard = await p.evaluate(() => !document.querySelector(".ink-au-editing") && /your own work/.test((document.querySelector(".ink-au-toast") || {}).textContent || ""));
    ok(R.guard, "a count of the writer's words is left as it is, and the studio says why"); await p.keyboard.press("Escape"); await W(200); }
  R.editorFree = await p.evaluate(() => { const ed = document.querySelector('[contenteditable="true"], textarea'); return !ed || !ed.classList.contains("ink-au-up"); });
  // her own words after a part
  await pick('[data-test="dochead"]'); await key("add"); await p.keyboard.type("Newest first."); await p.keyboard.press("Enter"); await W(600);
  R.added = await p.evaluate(() => { const a = document.querySelector("body > main .ink-au-add"); return a ? a.textContent : null; });
  ok(R.added === "Newest first.", "Add after: your own words after the heading");
  // the look in Inkwell's gold; the panel clear of the bar and of the part
  await pick('[data-test="dochead"]'); await key("look");
  R.place = await p.evaluate(() => { const b = document.getElementById("inkAuBar").getBoundingClientRect(), k = document.getElementById("inkAuLook").getBoundingClientRect(), c = document.querySelector(".ink-au-ch").getBoundingClientRect(); const ov = (x, y) => !(x.bottom <= y.top + 1 || x.top >= y.bottom - 1 || x.right <= y.left + 1 || x.left >= y.right - 1); return { overBar: ov(k, b), overPart: ov(k, c) }; });
  ok(!R.place.overBar && !R.place.overPart, "the look panel covers neither the bar nor the part: " + JSON.stringify(R.place));
  const s0 = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-test="dochead"]')).fontSize));
  await p.click('#inkAuLook .ink-au-k[data-k="size"][data-v="1.15"]'); await W(500); await p.click('#inkAuLook .ink-au-k[data-k="color"][data-v="gold"]'); await W(500);
  R.look = await p.evaluate(() => { const cs = getComputedStyle(document.querySelector('[data-test="dochead"]')); return { size: parseFloat(cs.fontSize), color: cs.color }; });
  ok(Math.abs(R.look.size - s0 * 1.15) < 0.7 && R.look.color === "rgb(138, 100, 32)", "Look: larger, in Inkwell's gold by day: " + JSON.stringify(R.look) + " from " + s0);
  await shot("ink04_day_look");
  await p.keyboard.press("Escape"); await W(150); await p.keyboard.press("Escape"); await W(150);
  // move Rewrite before Coach in the top bar
  await mark("rewr", () => [...document.querySelectorAll("header button")].find(x => /^Rewrite/.test(x.textContent.trim()))); await pick('[data-test="rewr"]'); await key("up");
  R.moved = await p.evaluate(() => { const bs = [...document.querySelectorAll("header button")]; const r = bs.find(x => /^Rewrite/.test(x.textContent.trim())), c = bs.find(x => /^Coach/.test(x.textContent.trim())); return !!(r && c && (r.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  ok(R.moved, "↑: Rewrite moves before Coach in the top bar");
  await p.keyboard.press("Escape"); await W(150);
  // Around it: from the New document key to the part that holds it
  await mark("newdoc", () => [...document.querySelectorAll("body > main button")].find(e => /New document/.test(e.textContent) && e.getBoundingClientRect().height > 4));
  await pick('[data-test="newdoc"]'); const kin = await chosen(); await key("around"); R.around = await chosen();
  ok(/^button/.test(kin || "") && R.around && R.around !== kin, "Around it: from the key to the part that holds it (" + kin + " to " + R.around + ")");
  await p.keyboard.press("Escape"); await W(150);
  // Delete: the hint under the documents, alone
  R.hint = await mark("hint", () => [...document.querySelectorAll("body > main *")].filter(e => /Versioning, export/.test(e.textContent) && e.getBoundingClientRect().height > 4).sort((a, b) => a.textContent.length - b.textContent.length)[0]);
  if (R.hint) { await pick('[data-test="hint"]'); const inner = await chosen(); await key("delete");
    R.hidden = await p.evaluate(() => document.querySelectorAll("body > main [data-ink-hidden]").length);
    R.newdocStill = await p.evaluate(() => { const b = document.querySelector('[data-test="newdoc"]'); return !!b && b.getBoundingClientRect().height > 4; });
    ok(R.hidden === 1 && R.newdocStill, "Delete: the hint alone is gone from the desk (" + inner + ")"); }
  // copy and paste, then Undo
  await pick('[data-test="dochead"]'); await key("copy");
  await mark("outhead", () => [...document.querySelectorAll("body > main *")].find(e => e.children.length <= 3 && /^outline/i.test(e.textContent.trim()) && e.getBoundingClientRect().height > 4));
  await pick('[data-test="outhead"]'); await key("paste");
  R.pasted = await p.evaluate(() => { const c = document.querySelector("body > main .ink-au-copy"); return c ? c.textContent.trim().slice(0, 30) : null; });
  ok(!!R.pasted, "Copy and Paste: a copy of the heading after the outline's (" + R.pasted + ")");
  await p.keyboard.press("Escape"); await W(150); await p.click("#inkAuUndo"); await W(700);
  R.undo = await p.evaluate(() => document.querySelectorAll("body > main .ink-au-copy").length);
  ok(R.undo === 0, "Undo takes back the last change");
  R.ops = await p.evaluate(() => InkAuthor.store().page.map(o => o.t + "@" + o.pg).join(","));
  ok(/text@desk,add@desk,look@desk,move@top/.test(R.ops), "the studio keeps the changes as data, on the top bar and the desk: " + R.ops);
  await p.mouse.move(700, 880); await W(200); await shot("ink05_day_changed");
  // Changes and Versions
  await p.click('#inkAu .ink-au-tab[data-r="changes"]'); await W(400);
  R.changes = await p.evaluate(() => document.querySelectorAll("#inkAu .ink-au-log li .ink-au-lw").length);
  ok(R.changes >= 4, "Changes lists every change (" + R.changes + ")"); await shot("ink06_day_changes");
  await p.click('#inkAu .ink-au-tab[data-r="versions"]'); await W(300); await p.click("#inkAuKeepV"); await W(400);
  await p.click('#inkAu .ink-au-tab[data-r="changes"]'); await W(300); p.once("dialog", d => d.accept()); await p.click("#inkAuTakeAll"); await W(700);
  R.afterAll = await p.evaluate(() => ({ ops: InkAuthor.store().page.length, added: document.querySelectorAll("body > main .ink-au-add").length, hidden: document.querySelectorAll("[data-ink-hidden]").length }));
  R.afterAllH = await vis('[data-test="dochead"]');
  ok(R.afterAll.ops === 0 && R.afterAll.added === 0 && R.afterAll.hidden === 0 && /^documents$/i.test(R.afterAllH), "every change taken back; Inkwell is its own again: " + R.afterAllH + " " + JSON.stringify(R.afterAll));
  await p.click('#inkAu .ink-au-tab[data-r="versions"]'); await W(300); await shot("ink07_day_versions");
  await p.click('#inkAuVersions .ink-au-k:has-text("Come back to it")'); await W(800);
  R.back = await p.evaluate(() => ({ ops: InkAuthor.store().page.length, added: !!document.querySelector("body > main .ink-au-add") }));
  ok(R.back.ops >= 4 && R.back.added, "Come back to it: the version's changes, laid again: " + JSON.stringify(R.back));
  // kept over a reload
  await p.evaluate(() => InkAuthor.stop()); await enter(); await W(1200);
  R.reload = await p.evaluate(() => { const h = [...document.querySelectorAll("body > main *")].find(e => e.getAttribute("data-ink-sig") === "en:Documents"); const bs = [...document.querySelectorAll("header button")]; const r = bs.find(x => /^Rewrite/.test(x.textContent.trim())), c = bs.find(x => /^Coach/.test(x.textContent.trim()));
    return { rw: h ? (h.querySelector(".ink-au-rw") || {}).textContent : null, color: h ? getComputedStyle(h).color : null, added: !!document.querySelector("body > main .ink-au-add"), moved: !!(r && c && (r.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)) }; });
  ok(R.reload.rw === "My drafts" && R.reload.color === "rgb(138, 100, 32)" && R.reload.added && R.reload.moved, "kept on this device over a reload, and laid as Inkwell draws itself: " + JSON.stringify(R.reload));
  // by Night
  await p.locator("header button", { hasText: "☾" }).first().click(); await W(900);
  await p.locator("header button", { hasText: "Studio" }).first().click(); await W(500); await p.click("#inkAuItem"); await W(900);
  await mark("dochead", () => [...document.querySelectorAll("body > main *")].find(e => e.getAttribute("data-ink-sig") === "en:Documents"));
  await pick('[data-test="dochead"]'); await key("look"); await p.mouse.move(700, 880); await W(300);
  R.night = await p.evaluate(() => ({ theme: document.documentElement.getAttribute("data-theme"), panel: getComputedStyle(document.getElementById("inkAu")).backgroundColor, bar: getComputedStyle(document.getElementById("inkAuBar")).backgroundColor, ring: getComputedStyle(document.querySelector(".ink-au-ch")).outlineColor, gold: getComputedStyle(document.querySelector('[data-test="dochead"]')).color }));
  const dark = c => { const m = /rgb\((\d+), (\d+), (\d+)/.exec(c || ""); return !!m && (+m[1] + +m[2] + +m[3]) < 160; };
  ok(R.night.theme === "dark" && dark(R.night.panel) && R.night.panel === R.night.bar && R.night.ring === "rgb(217, 180, 106)" && R.night.gold === "rgb(217, 180, 106)", "by Night: Inkwell's ink-black slabs, the night's gold ring and gold: " + JSON.stringify(R.night));
  await shot("ink08_night_look");
  await p.keyboard.press("Escape"); await W(150); await p.keyboard.press("Escape"); await W(150);
  await p.click('#inkAu .ink-au-tab[data-r="changes"]'); await W(300); await shot("ink09_night_changes");
  await p.locator("header button", { hasText: "☀" }).first().click(); await W(900);
  await p.click('#inkAu .ink-au-tab[data-r="page"]'); await W(300);
  await mark("ins", () => [...document.querySelectorAll("header button")].find(x => /^Insert/.test(x.textContent.trim()))); const hb = await p.locator('[data-test="ins"]').first().boundingBox(); await p.mouse.move(hb.x + 20, hb.y + 10); await W(300); await shot("ink02_day_lift");
  await p.mouse.click(hb.x + 20, hb.y + 10); await W(300); await p.mouse.move(700, 880); await W(200); await shot("ink03_day_bar");
  await p.evaluate(() => InkAuthor.stop());
  R.errors = errs; ok(errs.length === 0, "no page error");
  console.log(JSON.stringify(R, null, 1));
  console.log((fail ? "FAILED: " : "PASSED: ") + pass + " passed, " + fail + " failed" + (bad.length ? "\n  FAILED: " + bad.join("\n  FAILED: ") : ""));
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

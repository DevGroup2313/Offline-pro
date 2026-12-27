/* INKWELL | Copyright (c) 2026 Yannie D. Forest. All rights reserved. NO LICENCE IS GRANTED. See LICENCE.txt.
   Inkwell's own Author Studio (Inkwell 7.56, 27 December 2026, at the owner's word on its preview, "Build Inkwell studio"): its first studio, written for Inkwell alone and kept in its own source,
   working as the owner's other studios do. Opened from Inkwell's own Studio menu. Three rooms: The page (point at a part of the top
   bar or of the desk and it lifts; press it, and a bar beside it rewrites it, copies, cuts or pastes it, deletes it, moves it, adds
   the owner's own words after it, or changes its look in Inkwell's ink, gold and wax red, by day and by night), Changes (each change
   with its time, Undo, Take back) and Versions (keep the studio as it stands, and come back to it). Every change is data, never code:
   a short list kept on this device (localStorage inkwell_author_v1), checked field by field, laid on the top bar and the desk as
   Inkwell draws them. The documents, their outline, the words on the page, the corrector's suggestions and every field are the
   writer's own work: the studio never changes them. No sounds; nothing moves by itself; flat at rest, raised under the pointer, sunk
   when pressed. */
(function () {
  "use strict";
  if (window.InkAuthor) return;
  var D = document, W = window, KEY = "inkwell_author_v1", MAX = 400, VMAX = 12;
  var PART = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,figure,section,article,aside,header,footer,button,[class*="card"],[class*="tile"],.ink-au-add,.ink-au-copy';
  /* what The page goes around, to the part that holds it: fields, pictures drawn live, and the writer's own work (the editor, the documents, the outline, the suggestions) */
  var REC = 'input,textarea,select,option,canvas,video,iframe,svg,[contenteditable="true"],[contenteditable="plaintext-only"],[contenteditable=""],#editor,.editor,.doc-list,#docList,.docs,.outline,#outline,.outline-list,.sug-list,#sugList,.suggestions-list,.sugs,[data-hers]';
  var KINDS = ["heading", "paragraph", "line", "key", "card", "tile", "section", "picture", "addition", "copy", "part"];
  var LOOK = { size: ["0.85", "1.15", "1.3", "1.5"], weight: ["400", "700"], align: ["left", "center", "right"], color: ["ink", "gold", "wax", "soft"] };
  var SNAP = ["div", "span", "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "strong", "em", "b", "i", "small", "section", "article", "header", "footer", "figure", "figcaption", "blockquote"];
  var RX = { page: /^[a-z][a-z0-9-]{1,20}$/, step: /^[a-z][a-z0-9-]{0,20}(#[A-Za-z][A-Za-z0-9_-]{0,59})?:\d{1,4}$/, id: /^[a-z0-9]{6,16}$/, cls: /^[a-z][a-z0-9_-]{0,40}$/ };
  var MARKS = { fr: ["«\u00a0", "\u00a0»"], es: ["«", "»"], pt: ["«", "»"], it: ["«", "»"], de: ["„", "“"] };
  var own = Object.prototype.hasOwnProperty;
  var P = W.InkAuthor = { open: false, room: "page", pg: "", up: null, ch: null, bar: null, look: null, dock: null, clip: null, edit: null, mo: null, moRoot: null, undo: [], toast: null };

  /* ---------- Inkwell speaks English: the studio's words are written as they are said ---------- */
  function L(s, v) { var r = s; if (v) Object.keys(v).forEach(function (k) { r = r.split("{" + k + "}").join(v[k]); }); return r; }
  function enOf(n) { return n.nodeValue || ""; }
  function shownOf(n) { return n.nodeValue || ""; }
  function q(s) { return "“" + s + "”"; }
  function lang() { return "en"; }
  function clip(s, n) { return (typeof s === "string" ? s : "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, n); }
  function short(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function uid() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/g, "").slice(0, 14); }
  function h(spec, attrs, kids) {
    var m = /^([a-z0-9]+)((?:[.#][A-Za-z0-9_-]+)*)$/.exec(spec), el = D.createElement(m ? m[1] : "div");
    if (m && m[2]) m[2].replace(/([.#])([A-Za-z0-9_-]+)/g, function (_, t, v) { if (t === "#") el.id = v; else el.classList.add(v); return ""; });
    if (attrs) Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null) return; if (k === "onclick") el.addEventListener("click", v); else el.setAttribute(k, v); });
    (Array.isArray(kids) ? kids : kids == null ? [] : [kids]).forEach(function (c) { if (c == null) return; el.appendChild(typeof c === "string" ? D.createTextNode(c) : c); });
    return el;
  }
  function svg(path) { var ns = "http://www.w3.org/2000/svg", s = D.createElementNS(ns, "svg"), p = D.createElementNS(ns, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ink-au-ico"); p.setAttribute("d", path); s.appendChild(p); return s; }
  var PEN = "M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4";

  /* ---------- the store, checked field by field: only what the studio knows, only text, within limits ---------- */
  function okPath(p) { return typeof p === "string" && p.length > 0 && p.length <= 900 && p.split("/").length <= 40 && p.split("/").every(function (s) { return RX.step.test(s); }); }
  function cleanSnap(n, depth, count) {
    if (!n || typeof n !== "object" || depth > 8 || ++count.n > 300) return null;
    if (n.g === undefined) { var x = clip(n.x, 600); return x ? { x: x } : null; }
    if (n.g !== "key" && SNAP.indexOf(n.g) < 0) return null;
    var o = { g: n.g };
    if (typeof n.c === "string") { var cs = n.c.split(/\s+/).filter(function (c) { return RX.cls.test(c) && c.indexOf("ink-au-") !== 0; }).slice(0, 8); if (cs.length) o.c = cs.join(" "); }
    if (Array.isArray(n.k)) { var k = []; for (var i = 0; i < n.k.length && i < 80; i++) { var s = cleanSnap(n.k[i], depth + 1, count); if (s) k.push(s); } if (k.length) o.k = k; }
    return o;
  }
  function cleanOps(arr) {
    var out = []; if (!Array.isArray(arr)) return out;
    arr.slice(0, MAX).forEach(function (o) {
      if (!o || typeof o !== "object" || ["text", "hide", "move", "add", "paste", "look"].indexOf(o.t) < 0) return;
      if (typeof o.pg !== "string" || !RX.page.test(o.pg) || !okPath(o.path)) return;
      var c = { t: o.t, pg: o.pg, path: o.path, sig: clip(o.sig, 160), kd: KINDS.indexOf(o.kd) >= 0 ? o.kd : "part", w: clip(o.w, 80), at: typeof o.at === "number" && isFinite(o.at) && o.at > 0 ? Math.round(o.at) : 0 };
      if (o.t === "text") { if (!/^[a-z]{2}$/.test(o.lang || "")) return; c.lang = o.lang; c.to = clip(o.to, 400).replace(/\s+/g, " ").trim(); if (!c.to) return; }
      else if (o.t === "move") { if (o.dir !== 1 && o.dir !== -1) return; c.dir = o.dir; }
      else if (o.t === "add") { if (!RX.id.test(o.id || "")) return; c.id = o.id; c.text = clip(o.text, 2000).trim(); if (!c.text) return; }
      else if (o.t === "paste") { if (!RX.id.test(o.id || "")) return; c.id = o.id; c.snap = cleanSnap(o.snap, 0, { n: 0 }); if (!c.snap || !c.snap.g) return; }
      else if (o.t === "look") { var st = {}, s = o.style && typeof o.style === "object" ? o.style : {}; Object.keys(LOOK).forEach(function (k) { if (LOOK[k].indexOf(s[k]) >= 0) st[k] = s[k]; }); if (!Object.keys(st).length) return; c.style = st; }
      out.push(c);
    });
    return out;
  }
  function load() {
    var raw = null; try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    var o = { v: 1, page: [], versions: [] }; if (!raw || typeof raw !== "object") return o;
    o.page = cleanOps(raw.page);
    if (Array.isArray(raw.versions)) raw.versions.slice(0, VMAX).forEach(function (v) { if (v && typeof v === "object" && typeof v.at === "number" && isFinite(v.at)) o.versions.push({ at: Math.round(v.at), name: clip(v.name, 80), page: cleanOps(v.page) }); });
    return o;
  }
  var S = load();
  function store() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { say(L("This device would not keep the change."), "bad"); return false; } }
  function list() { return copy(S.page); }

  /* ---------- reading a page: its parts, their English words, and the words as shown ---------- */
  var ROOTS = { top: function () { return D.querySelector("body > header"); }, desk: function () { return D.querySelector("body > main"); } };
  function rootOf(pg) { var f = own.call(ROOTS, pg) ? ROOTS[pg] : null; return f ? f() : null; }
  function pgOf(el) { for (var k in ROOTS) { var r = ROOTS[k](); if (r && el && r.contains(el)) return k; } return ""; }
  function root() { return rootOf(P.pg) || rootOf("desk"); }
  function rec(el) { return !!(el && el.closest && el.closest(REC)); }
  /* a part: a heading, a paragraph, a line, a key, a card or a section; and in Inkwell a block that holds words of its own */
  /* its own words, or its own words kept aside by a rewriting */
  function ownText(e) { for (var c = e.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3 && c.nodeValue.trim()) return true; if (c.nodeType === 1 && (c.classList.contains("ink-au-rw") || c.classList.contains("ink-au-was"))) return true; } return false; }
  function isPart(e) { return !!(e && e.nodeType === 1 && (e.matches(PART) || (e.tagName === "DIV" && ownText(e) && !e.querySelector("div,p,section,article,ul,ol,table")))); }
  function closestPart(e, stop) { while (e && e !== stop && e.nodeType === 1) { if (isPart(e)) return e; e = e.parentElement; } return null; }
  function walk(el, fn) { (function w(n) { for (var c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) fn(c); else if (c.nodeType === 1 && c.getAttribute("aria-hidden") !== "true" && !c.hasAttribute("data-ink-hidden") && !c.classList.contains("ink-au-was")) w(c); } })(el); }
  function words(el) { var out = []; walk(el, function (t) { out.push(enOf(t)); }); return out.join(" ").replace(/\s+/g, " ").trim(); }
  function shown(el) { var out = []; walk(el, function (t) { out.push(shownOf(t)); }); return out.join(" ").replace(/\s+/g, " ").trim(); }
  function sig(el) {
    if (!el) return "";
    var a = el.getAttribute("data-ink-sig"); if (a) return a;
    if (el.id && /^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(el.id)) return "#" + el.id;
    var w = words(el); if (!w) return "";
    if (!/\d/.test(w)) return "en:" + w.slice(0, 150);
    /* a part that shows figures or the time is known by the fixed name of a part inside it, or by its heading */
    var inner = el.querySelector("[id]");
    if (inner && /^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(inner.id) && !inner.closest("[data-ink-add]")) return "has:#" + inner.id;
    var hd = el.querySelector("h1,h2,h3,h4,h5,h6,strong"); if (hd) { var hw = words(hd); if (hw && !/\d/.test(hw)) return "in:" + hw.slice(0, 150); }
    return w.slice(0, 80);
  }
  function kind(el) {
    var g = el.tagName.toLowerCase(), c = String(el.getAttribute("class") || "");
    if (el.classList.contains("ink-au-add")) return "addition"; if (el.classList.contains("ink-au-copy")) return "copy";
    if (/^h[1-6]$/.test(g)) return "heading"; if (g === "p") return "paragraph"; if (g === "li") return "line"; if (g === "button") return "key";
    if (/card/.test(c)) return "card"; if (/tile/.test(c)) return "tile"; if (g === "figure") return "picture"; if (g === "div" && ownText(el)) return "paragraph"; return "section";
  }
  var KNAME = { heading: "Heading", paragraph: "Paragraph", line: "Line", key: "Key", card: "Card", tile: "Tile", section: "Section", picture: "Picture", addition: "Your words", copy: "Copy", part: "Part" };
  function partName(el) { var w = shown(el); return L(KNAME[kind(el)]) + (w ? " " + q(short(w, 40)) : ""); }
  function pathOf(el) {
    var v = rootOf(pgOf(el)), a = []; if (!v) return "";
    while (el && el !== v) { var p = el.parentElement; if (!p) return ""; var i = 0, s = el.previousElementSibling; while (s) { i++; s = s.previousElementSibling; } a.unshift(el.tagName.toLowerCase() + (el.id && /^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(el.id) ? "#" + el.id : "") + ":" + i); el = p; }
    var path = el === v ? a.join("/") : ""; return okPath(path) ? path : "";
  }
  function find(path, pg) {
    var el = pg ? rootOf(pg) : root(); if (!el || !okPath(path)) return null;
    var parts = path.split("/");
    for (var i = 0; i < parts.length; i++) { var m = /^([a-z][a-z0-9-]*)(#[^:]*)?:(\d+)$/.exec(parts[i]); if (!m) return null; var c = el.children[+m[3]]; if (!c || c.tagName.toLowerCase() !== m[1] || (m[2] && "#" + c.id !== m[2])) return null; el = c; }
    return el;
  }
  function partOf(target) {
    var pg = pgOf(target), v = rootOf(pg); if (!P.open || !v || !target || !target.closest) return null;
    var e = closestPart(target, v);
    while (e && e !== v && v.contains(e) && (rec(e) || e.hasAttribute("data-ink-hidden"))) e = closestPart(e.parentElement, v);
    return e && e !== v && v.contains(e) ? e : null;
  }
  function textNode(el) { var found = []; walk(el, function (t) { if (t.nodeValue.trim()) found.push(t); }); return found.length === 1 ? found[0] : null; }

  /* ---------- copies: a part's shape and its words, drawn again as data ---------- */
  function snapOf(el, depth, count) {
    depth = depth || 0; count = count || { n: 0 }; if (depth > 8 || count.n > 300) return null;
    if (el.nodeType === 3) { var x = enOf(el).replace(/\s+/g, " "); return x.trim() ? { x: x } : (x ? { x: " " } : null); }
    if (el.nodeType !== 1 || el.hasAttribute("data-ink-hidden") || el.classList.contains("ink-au-was") || rec(el)) return null;
    var g = el.tagName.toLowerCase(); if (g === "button") g = "key"; if (g !== "key" && SNAP.indexOf(g) < 0) return null;
    count.n++;
    var o = { g: g }, cls = String(el.getAttribute("class") || "").split(/\s+/).filter(function (c) { return RX.cls.test(c) && c.indexOf("ink-au-") !== 0; });
    if (cls.length) o.c = cls.slice(0, 8).join(" ");
    var kids = []; for (var c = el.firstChild; c; c = c.nextSibling) { var s = snapOf(c, depth + 1, count); if (s) kids.push(s); }
    if (kids.length) o.k = kids; return o;
  }
  function build(n) {
    if (n.g === undefined) return D.createTextNode(n.x);
    var el = n.g === "key" ? h("span.ink-au-inert") : D.createElement(n.g);
    if (n.c) n.c.split(" ").forEach(function (c) { el.classList.add(c); });
    (n.k || []).forEach(function (m) { el.appendChild(build(m)); });
    return el;
  }

  /* ---------- laying the changes on the top bar and the desk, as Inkwell draws them and as their parts arrive ---------- */
  function unrewrite(el) {
    var was = el.querySelector(":scope > .ink-au-was, .ink-au-was"), mine = el.querySelector(".ink-au-own.ink-au-rw");
    if (mine) mine.remove();
    if (was) { var tn = was.firstChild; if (tn) was.parentNode.replaceChild(tn, was); else was.remove(); }
  }
  function rewriteOn(el, to) {
    var mine = el.querySelector(".ink-au-own.ink-au-rw"), was = el.querySelector(".ink-au-was");
    if (mine && was) {
      /* words Inkwell puts back beside the rewriting go with the words kept aside */
      var stray = []; (function w(n) { for (var c = n.firstChild; c; c = c.nextSibling) { if (c === mine || c === was) continue; if (c.nodeType === 3 && c.nodeValue.trim()) stray.push(c); else if (c.nodeType === 1 && c.getAttribute("aria-hidden") !== "true") w(c); } })(el);
      stray.forEach(function (t) { was.appendChild(t); });
      if (mine.textContent !== to) mine.textContent = to; return true;
    }
    if (mine) mine.remove();
    var tn = textNode(el); if (!tn) return false;
    var was = h("span.ink-au-was"); tn.parentNode.insertBefore(was, tn); was.appendChild(tn);
    was.parentNode.insertBefore(h("span.ink-au-own.ink-au-rw", null, to), was.nextSibling);
    return true;
  }
  function lookOn(el, st) {
    ["font-size", "font-weight", "text-align", "color"].forEach(function (p) { el.style.removeProperty(p); });
    el.removeAttribute("data-ink-look"); if (!st) return;
    if (st.size) { var base = parseFloat(getComputedStyle(el).fontSize) || 16; el.style.setProperty("font-size", (base * parseFloat(st.size)).toFixed(1) + "px", "important"); }
    if (st.weight) el.style.setProperty("font-weight", st.weight, "important");
    if (st.align) el.style.setProperty("text-align", st.align, "important");
    if (st.color) el.style.setProperty("color", "var(--inkau-" + st.color + ")", "important");
    el.setAttribute("data-ink-look", "1");
  }
  function opKey(o) { return o.t + "|" + o.at + "|" + o.path; }
  function one(o) {
    var el = find(o.path, o.pg); if (!el || (o.sig && sig(el) !== o.sig)) return false;
    if (o.t === "text") { if (!el.getAttribute("data-ink-sig")) el.setAttribute("data-ink-sig", o.sig); if (o.lang === lang()) rewriteOn(el, o.to); else unrewrite(el); }
    else if (o.t === "hide") el.setAttribute("data-ink-hidden", "1");
    else if (o.t === "move") {
      var p = el.parentElement, key = opKey(o), done = false;
      Array.prototype.forEach.call(p.children, function (c) { if (c.__inkMv && c.__inkMv[key]) done = true; });
      if (done) return true;
      var s = el; do { s = o.dir < 0 ? s.previousElementSibling : s.nextElementSibling; } while (s && s.hasAttribute("data-ink-hidden"));
      if (!s) return false;
      if (!el.__inkHome) el.__inkHome = { parent: p, next: el.nextElementSibling };
      p.insertBefore(el, o.dir < 0 ? s : s.nextSibling); el.__inkMv = el.__inkMv || {}; el.__inkMv[key] = 1;
    }
    else if (o.t === "add" || o.t === "paste") {
      var ex = rootOf(o.pg).querySelector('[data-ink-add="' + o.id + '"]');
      if (ex) { if (o.t === "add" && ex.textContent !== o.text) ex.textContent = o.text; return true; }
      var n = o.t === "add" ? h("p.ink-au-add.ink-au-own", null, o.text) : build(o.snap);
      if (o.t === "paste") n.classList.add("ink-au-copy");
      n.setAttribute("data-ink-add", o.id); n.setAttribute("data-ink-sig", "add:" + o.id);
      el.parentElement.insertBefore(n, el.nextSibling);
    }
    else if (o.t === "look") lookOn(el, o.style);
    return true;
  }
  function lay() {
    if (P.edit) return;
    S.page.forEach(function (o) { if (rootOf(o.pg)) { try { one(o); } catch (e) { } } });
    if (P.mo) P.mo.takeRecords();
  }
  function watch() {
    var t = rootOf("top"), d = rootOf("desk"); if (!W.MutationObserver || (!t && !d)) return;
    if (P.mo && P.moRoot === d && P.moTop === t) return; if (P.mo) P.mo.disconnect();
    var timer = 0; P.mo = new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(lay, 90); });
    if (t) P.mo.observe(t, { childList: true, subtree: true }); if (d) P.mo.observe(d, { childList: true, subtree: true }); P.moRoot = d; P.moTop = t;
  }

  /* ---------- keeping a change ---------- */
  function say(text, tone) {
    if (P.toast && P.toast.parentNode) P.toast.remove();
    var t = h("div.ink-au-toast" + (tone ? "." + tone : ""), { role: tone === "bad" ? "alert" : "status" }, text); D.body.appendChild(t); P.toast = t;
    setTimeout(function () { if (t.parentNode) t.remove(); }, tone === "bad" ? 6000 : 3200);
  }
  function keep(next, msg) {
    if (next.length > MAX) { say(L("The page holds {n} changes, its most. Take some back to make more.", { n: MAX })); return false; }
    var before = list(); S.page = cleanOps(next);
    if (!store()) { S.page = before; return false; }
    P.undo.push(before); if (P.undo.length > 60) P.undo.shift();
    if (msg) say(msg, "good"); if (P.dock) paint(); return true;
  }
  function base(el, ty) { return { t: ty, pg: pgOf(el), path: pathOf(el), sig: sig(el), kd: kind(el), w: short(words(el), 80), at: Date.now() }; }
  function samePart(a, b) { return a.pg === b.pg && a.path === b.path && a.sig === b.sig; }
  function record(o) {
    if (!o.path) { say(L("The studio cannot change this part.")); return false; }
    var next = list();
    if (o.t === "look") next = next.filter(function (x) { return !(x.t === "look" && samePart(x, o)); });
    if (!(o.t === "look" && !Object.keys(o.style || {}).length)) next.push(o);
    var ok = keep(next, L("Kept on this device.")); if (ok) lay(); return ok;
  }
  function undo() {
    var prev;
    if (P.undo.length) prev = P.undo.pop();
    else { var all = list(); if (!all.length) { say(L("Nothing to undo.")); return; } var last = 0; all.forEach(function (o, i) { if (o.at >= all[last].at) last = i; }); all.splice(last, 1); prev = all; }
    var hadMove = S.page.some(function (o) { return o.t === "move"; });
    S.page = cleanOps(prev); store(); say(L("The last change is taken back."), "good");
    resetPage(hadMove); if (P.dock) paint();
  }
  function takeBack(i) {
    var next = list(); if (i < 0 || i >= next.length) return;
    var hadMove = next[i].t === "move"; next.splice(i, 1);
    S.page = cleanOps(next); store(); say(L("Taken back."), "good"); resetPage(hadMove); if (P.dock) paint();
  }
  function takeAll() {
    if (!S.page.length) return;
    if (!W.confirm(L("Take back every change? Inkwell goes back to how it was built."))) return;
    var hadMove = S.page.some(function (o) { return o.t === "move"; });
    P.undo.push(list()); S.page = []; store(); say(L("Taken back."), "good"); resetPage(hadMove); if (P.dock) paint();
  }
  /* laid again: what the studio added goes, what it set aside comes back, its looks and words are Inkwell's own again, and a part
     moved goes back where it stood */
  function resetPage(hadMove) {
    endEdit(false); unchoose();
    var IN = "body > header, body > main";
    D.querySelectorAll("body > header [data-ink-add], body > main [data-ink-add]").forEach(function (x) { x.remove(); });
    D.querySelectorAll("body > header [data-ink-hidden], body > main [data-ink-hidden]").forEach(function (x) { x.removeAttribute("data-ink-hidden"); });
    D.querySelectorAll("body > header [data-ink-look], body > main [data-ink-look]").forEach(function (x) { lookOn(x, null); });
    D.querySelectorAll("body > header .ink-au-rw, body > main .ink-au-rw").forEach(function (x) { var p = x.parentElement; if (p) unrewrite(p); });
    if (hadMove) {
      D.querySelectorAll("body > header *, body > main *").forEach(function (x) {
        if (!x.__inkMv || !x.__inkHome) return;
        var hm = x.__inkHome; if (hm.parent && hm.parent.isConnected) hm.parent.insertBefore(x, hm.next && hm.next.parentNode === hm.parent ? hm.next : null);
        x.__inkMv = null;
      });
    }
    lay();
  }

  /* ---------- lifting and choosing ---------- */
  function lift(e) { if (P.up === e) return; if (P.up) P.up.classList.remove("ink-au-up"); P.up = e || null; if (e) e.classList.add("ink-au-up"); }
  function choose(e) { if (P.ch) P.ch.classList.remove("ink-au-ch"); P.ch = e || null; closeLook(); if (e) { e.classList.add("ink-au-ch"); bar(); place(); } else if (P.bar) P.bar.hidden = true; }
  function unchoose() { choose(null); }
  var KEYS = [["around", "Around it", "Choose the part around this one"], ["rewrite", "Rewrite"], ["copy", "Copy"], ["cut", "Cut"], ["paste", "Paste"], ["delete", "Delete"],
    ["up", "↑", "Move up"], ["down", "↓", "Move down"], ["add", "Add after"], ["look", "Look"], ["done", "Done"]];
  function bar() {
    if (P.bar && P.bar.getAttribute("data-lang") !== lang()) { P.bar.remove(); P.bar = null; }
    if (!P.bar) {
      P.bar = h("div#inkAuBar.ink-au-bar", { role: "toolbar", "aria-label": L("Change this part"), "data-lang": lang() }, [h("span.ink-au-what")].concat(KEYS.map(function (k) {
        var label = k[1] === "↑" || k[1] === "↓" ? k[1] : L(k[1]), tip = k[2] ? L(k[2]) : label;
        return h("button.ink-au-k", { type: "button", "data-a": k[0], title: tip, "aria-label": tip, onclick: function (ev) { ev.preventDefault(); ev.stopPropagation(); act(k[0]); } }, label);
      })));
      D.body.appendChild(P.bar);
    }
    P.bar.hidden = false; P.bar.querySelector(".ink-au-what").textContent = P.ch ? partName(P.ch) : "";
    return P.bar;
  }
  function right() { return P.dock ? P.dock.getBoundingClientRect().left : W.innerWidth; }
  function place() {
    if (!P.bar || P.bar.hidden || !P.ch || !P.ch.isConnected) return;
    var lim = right(); P.bar.style.maxWidth = Math.max(240, lim - 24) + "px";
    var r = P.ch.getBoundingClientRect(), bh = P.bar.offsetHeight || 48, bw = P.bar.offsetWidth || 520;
    var y = r.top - bh - 12; if (y < 48) y = Math.min(W.innerHeight - bh - 8, r.bottom + 12);
    var v = rootOf(pgOf(P.ch)), left = v ? Math.max(8, v.getBoundingClientRect().left) : 8;
    var x = Math.max(left, Math.min(lim - bw - 12, r.left)); if (x + bw > lim - 4) x = Math.max(8, lim - bw - 12);
    P.bar.style.top = Math.round(y) + "px"; P.bar.style.left = Math.round(x) + "px";
    if (P.look) placeLook();
  }
  function act(a) {
    var el = P.ch; if (!el || !el.isConnected) { unchoose(); return; }
    var v = rootOf(pgOf(el));
    if (a === "done") { unchoose(); return; }
    if (a === "around") {
      var up = closestPart(el.parentElement, v);
      while (up && up !== v && v.contains(up) && rec(up)) up = closestPart(up.parentElement, v);
      if (!up || up === v || !v.contains(up)) { say(L("This is the largest part here.")); return; }
      choose(up); return;
    }
    if (a === "rewrite") { rewrite(el); return; }
    if (a === "copy" || a === "cut") {
      var snap = snapOf(el); if (!snap || !snap.g) { say(L("The studio cannot change this part.")); return; }
      P.clip = { snap: snap };
      if (a === "cut") { if (record(base(el, "hide"))) { say(L("Cut. Choose a part, then press Paste to place it after.")); unchoose(); } }
      else say(L("Copied. Choose a part, then press Paste to place the copy after it."));
      return;
    }
    if (a === "paste") { if (!P.clip) { say(L("Copy or cut a part first.")); return; } var o = base(el, "paste"); o.id = uid(); o.snap = copy(P.clip.snap); record(o); return; }
    if (a === "delete") { if (record(base(el, "hide"))) unchoose(); return; }
    if (a === "up" || a === "down") {
      var s = el; do { s = a === "up" ? s.previousElementSibling : s.nextElementSibling; } while (s && s.hasAttribute("data-ink-hidden"));
      if (!s) { say(L(a === "up" ? "This part is already first." : "This part is already last.")); return; }
      if (!el.__inkHome) el.__inkHome = { parent: el.parentElement, next: el.nextElementSibling };
      var m = base(el, "move"); m.dir = a === "up" ? -1 : 1; record(m); place(); return;
    }
    if (a === "add") { addAfter(el); return; }
    if (a === "look") { if (P.look) closeLook(); else openLook(el); }
  }

  /* ---------- rewriting where it stands, and the owner's own words after a part: Enter keeps them, Escape gives them back ---------- */
  function editKeys(box) {
    box.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); endEdit(true); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); endEdit(false); } });
    setTimeout(function () { try { box.focus(); var r = D.createRange(); r.selectNodeContents(box); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { } }, 20);
  }
  function rewrite(el) {
    var mine = el.classList.contains("ink-au-add");
    var w = words(el);
    if (!mine && (/\d/.test(w) || rec(el))) { say(L("These words come from your own work or from the moment, so the studio leaves them as they are. Inkwell's own words can be rewritten.")); return; }
    var target = mine ? el : (el.querySelector(".ink-au-own.ink-au-rw") || null), path = pathOf(el);
    if (!path) { say(L("The studio cannot change this part.")); return; }
    var start;
    if (!target) { var tn = textNode(el); if (!tn) { say(L("Choose the words themselves to rewrite them.")); return; } start = shownOf(tn).trim(); rewriteOn(el, start); target = el.querySelector(".ink-au-own.ink-au-rw"); }
    else start = target.textContent;
    target.setAttribute("contenteditable", "plaintext-only"); target.setAttribute("spellcheck", "true"); target.classList.add("ink-au-editing");
    P.edit = { el: el, box: target, was: start, sig: sig(el), path: path, kd: kind(el), w: short(w, 80), mine: mine, fresh: !mine && !el.__inkRw };
    if (P.bar) P.bar.hidden = true; editKeys(target);
  }
  function addAfter(el) {
    var anchor = base(el, "add"); if (!anchor.path) { say(L("The studio cannot change this part.")); return; }
    var box = h("p.ink-au-add.ink-au-own.ink-au-new", { contenteditable: "plaintext-only", spellcheck: "true", "data-ph": L("Write your words, then press Enter") });
    el.parentElement.insertBefore(box, el.nextSibling); P.edit = { el: el, box: box, add: anchor }; if (P.bar) P.bar.hidden = true; editKeys(box);
  }
  function endEdit(keepIt) {
    var ed = P.edit; if (!ed) return; P.edit = null;
    var to = ed.box.textContent.replace(/\s+/g, " ").trim();
    ed.box.removeAttribute("contenteditable"); ed.box.classList.remove("ink-au-editing");
    if (ed.add) { if (ed.box.parentNode) ed.box.parentNode.removeChild(ed.box); if (keepIt && to) { var o = ed.add; o.id = uid(); o.text = to; o.at = Date.now(); record(o); } if (P.mo) P.mo.takeRecords(); return; }
    if (P.mo) P.mo.takeRecords();
    if (P.ch === ed.el && P.bar) { P.bar.hidden = false; place(); }
    if (!keepIt || !to || to === ed.was) {
      if (ed.mine) ed.box.textContent = ed.was;
      else { /* the words as they were: Inkwell's own, or the rewriting kept before */ var had = S.page.some(function (x) { return x.t === "text" && x.pg === pgOf(ed.el) && x.path === ed.path && x.lang === lang(); }); if (had) ed.box.textContent = ed.was; else unrewrite(ed.el); }
      return;
    }
    var next = list();
    if (ed.mine) { var id = ed.el.getAttribute("data-ink-add"); next.forEach(function (x) { if (x.t === "add" && x.id === id) x.text = to; }); keep(next, L("Kept on this device.")); return; }
    if (!ed.el.getAttribute("data-ink-sig")) ed.el.setAttribute("data-ink-sig", ed.sig);
    var op = { t: "text", pg: pgOf(ed.el), path: ed.path, sig: ed.sig, kd: ed.kd, w: ed.w, lang: lang(), to: to, at: Date.now() };
    next = next.filter(function (x) { return !(x.t === "text" && samePart(x, op) && x.lang === op.lang); }); next.push(op);
    keep(next, L("Kept on this device.")); lay();
  }

  /* ---------- the look: size, weight, alignment and colour, in Inkwell's ink, gold and wax red, by day and by night ---------- */
  function lookOf(el) { var me = { pg: pgOf(el), path: pathOf(el), sig: sig(el) }, st = {}; S.page.forEach(function (x) { if (x.t === "look" && samePart(x, me)) st = x.style || {}; }); return st; }
  function closeLook() { if (P.look) { P.look.remove(); P.look = null; } }
  function openLook(el) {
    closeLook(); var cur = lookOf(el);
    function row(label, k, opts) {
      return h("div.ink-au-row", null, [h("span.ink-au-lab", null, L(label))].concat(opts.map(function (x) {
        var on = (cur[k] || "") === x[0];
        return h("button.ink-au-k" + (on ? ".on" : ""), { type: "button", "aria-pressed": String(on), "data-k": k, "data-v": x[0], onclick: function (ev) { ev.preventDefault(); ev.stopPropagation(); setLook(el, k, x[0]); } },
          k === "color" && x[0] ? [h("span.ink-au-sw.ink-au-sw-" + x[0], { "aria-hidden": "true" }), L(x[1])] : L(x[1]));
      })));
    }
    P.look = h("div#inkAuLook.ink-au-look", { role: "group", "aria-label": L("Look") }, [
      row("Size", "size", [["0.85", "Smaller"], ["", "As built"], ["1.15", "Larger"], ["1.3", "Larger still"], ["1.5", "Largest"]]),
      row("Weight", "weight", [["", "As built"], ["400", "Regular"], ["700", "Bold"]]),
      row("Alignment", "align", [["", "As built"], ["left", "Left"], ["center", "Centre"], ["right", "Right"]]),
      row("Colour", "color", [["", "As built"], ["ink", "Ink"], ["gold", "Gold"], ["wax", "Wax red"], ["soft", "Soft ink"]])]);
    D.body.appendChild(P.look); placeLook();
  }
  function setLook(el, k, v) {
    var st = copy(lookOf(el)); if (v) st[k] = v; else delete st[k];
    var o = base(el, "look"); o.style = st;
    if (record(o)) { lookOn(el, Object.keys(st).length ? st : null); openLook(el); place(); }
  }
  /* the panel opens on the side of the bar away from the part; where there is no room there, past the part; never over the bar's keys */
  function placeLook() {
    if (!P.look || !P.bar || P.bar.hidden) return;
    var r = P.bar.getBoundingClientRect(), pr = P.ch ? P.ch.getBoundingClientRect() : r, hgt = P.look.offsetHeight, w = P.look.offsetWidth, lim = right(), top = 48, bot = W.innerHeight - 8, y = null;
    var tries = r.bottom <= pr.top + 1 ? [r.top - hgt - 8, pr.bottom + 8, r.bottom + 8] : [r.bottom + 8, pr.top - hgt - 8, r.top - hgt - 8];
    for (var i = 0; i < tries.length && y === null; i++) if (tries[i] >= top && tries[i] + hgt <= bot) y = tries[i];
    if (y === null) y = Math.max(8, bot - hgt);
    P.look.style.top = Math.round(y) + "px"; P.look.style.left = Math.round(Math.max(8, Math.min(lim - w - 12, r.left))) + "px";
  }

  /* ---------- the studio's panel: The page, Changes and Versions, beside the page ---------- */
  function pageName(pg) { return pg === "top" ? L("The top bar") : L("The desk"); }
  function outer(box) {
    var out = [];
    (function scan(n, depth) { for (var c = n.firstElementChild; c && out.length < 40; c = c.nextElementSibling) { if (rec(c) || c.classList.contains("ink-au-was")) continue; if (isPart(c)) { if (words(c) || c.hasAttribute("data-ink-hidden")) out.push(c); } else if (depth < 6) scan(c, depth + 1); } })(box, 0);
    return out;
  }
  function topParts(pg) {
    var v = rootOf(pg); if (!v) return [];
    var parts = outer(v);
    for (var g = 0; g < 4 && parts.length < 4; g++) {
      var big = null; parts.forEach(function (p) { if (!p.hasAttribute("data-ink-hidden") && (!big || p.getBoundingClientRect().height > big.getBoundingClientRect().height)) big = p; });
      var inner = big ? outer(big) : []; if (inner.length < 2) break;
      var i = parts.indexOf(big); parts = parts.slice(0, i).concat(inner, parts.slice(i + 1));
    }
    return parts.slice(0, 40);
  }
  function opPart(o) {
    var sg = o.sig || "", w = "";
    if (/^en:/.test(sg)) w = L(sg.slice(3)); else if (/^in:/.test(sg)) w = L(sg.slice(3));
    else if (/^#/.test(sg)) { var e = D.getElementById(sg.slice(1)); w = e ? shown(e) : L(o.w || ""); }
    else if (/^has:#/.test(sg)) { var e2 = D.getElementById(sg.slice(5)); w = e2 ? shown(e2) : (o.w || ""); }
    else w = o.w || "";
    return L(KNAME[o.kd || "part"]) + (w ? " " + q(short(String(w), 40)) : "");
  }
  function opWhat(o) {
    var part = opPart(o);
    if (o.t === "text") return L("Rewritten: {part}", { part: part });
    if (o.t === "move") return L(o.dir < 0 ? "Moved up: {part}" : "Moved down: {part}", { part: part });
    return L({ hide: "Deleted: {part}", add: "Your words after {part}", paste: "A copy after {part}", look: "A new look: {part}" }[o.t], { part: part });
  }
  function when(at) { try { return new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function partsBlock(pg, title) {
    var ol = h("ol.ink-au-parts", { id: "inkAuParts-" + pg });
    topParts(pg).forEach(function (p) {
      var hidden = p.hasAttribute("data-ink-hidden");
      ol.appendChild(h("li" + (hidden ? ".off" : ""), null, [
        h("button.ink-au-name", { type: "button", disabled: hidden ? "" : null, onclick: function () { try { p.scrollIntoView({ block: "center" }); } catch (e) { } choose(p); } }, partName(p)),
        h("span.ink-au-pk", null, hidden ? h("button.ink-au-k.sm", { type: "button", onclick: function () { bringBack(p); } }, L("Bring back")) : [
          h("button.ink-au-k.sm", { type: "button", title: L("Move up"), "aria-label": L("Move up"), onclick: function () { choose(p); act("up"); } }, "↑"),
          h("button.ink-au-k.sm", { type: "button", title: L("Move down"), "aria-label": L("Move down"), onclick: function () { choose(p); act("down"); } }, "↓"),
          h("button.ink-au-k.sm", { type: "button", onclick: function () { choose(p); act("delete"); } }, L("Delete"))])]));
    });
    return h("section.ink-au-blk", null, [h("h3", null, title), ol]);
  }
  function changesList(id) {
    var cl = h("ol.ink-au-log", id ? { id: id } : null);
    S.page.forEach(function (o, i) { cl.insertBefore(h("li", null, [h("span.ink-au-lw", null, opWhat(o)), h("span.ink-au-lt", null, o.at ? when(o.at) : ""), h("button.ink-au-k.sm", { type: "button", onclick: function () { takeBack(i); } }, L("Take back"))]), cl.firstChild); });
    if (!S.page.length) cl.appendChild(h("li.ink-au-none", null, L("No change yet: Inkwell is as it was built.")));
    return cl;
  }
  function paint() {
    var d = P.dock; if (!d) return; U(d);
    d.appendChild(h("div.ink-au-dh", null, [h("span.ink-au-seal", { "aria-hidden": "true" }, svg(PEN)), h("div.ink-au-dt", null, [h("h2", null, L("Author Studio")), h("p.ink-au-pg", null, L("Inkwell"))]),
      h("button.ink-au-k.primary#inkAuDone", { type: "button", onclick: close }, L("Done"))]));
    d.appendChild(h("div.ink-au-tabs", { role: "tablist" }, [["page", "The page"], ["changes", "Changes"], ["versions", "Versions"]].map(function (x) {
      return h("button.ink-au-tab", { type: "button", role: "tab", "aria-selected": String(P.room === x[0]), "data-r": x[0], onclick: function () { P.room = x[0]; paint(); } }, L(x[1]));
    })));
    if (P.room === "page") {
      d.appendChild(h("p.ink-au-hint", null, L("Point at a part of the top bar or the desk to lift it; press it to choose it. The bar beside it holds every change. Your documents, their words and the suggestions stay as they are.")));
      d.appendChild(h("div.ink-au-dk", null, [h("button.ink-au-k#inkAuUndo", { type: "button", disabled: P.undo.length || S.page.length ? null : "", onclick: undo }, L("Undo"))]));
      d.appendChild(partsBlock("top", L("Parts of the top bar")));
      d.appendChild(partsBlock("desk", L("Parts of the desk")));
      d.appendChild(h("section.ink-au-blk", null, [h("h3", null, L("Changes")), changesList("inkAuLog")]));
    } else if (P.room === "changes") {
      d.appendChild(h("p.ink-au-hint", null, L("Every change made on the page, newest first. Each can be taken back.")));
      d.appendChild(h("section.ink-au-blk", null, [h("h3", null, L("Changes")), changesList()]));
      d.appendChild(h("div.ink-au-dk", null, [h("button.ink-au-k#inkAuUndoLast", { type: "button", disabled: S.page.length ? null : "", onclick: undo }, L("Undo the last change")),
        h("button.ink-au-k.danger#inkAuTakeAll", { type: "button", disabled: S.page.length ? null : "", onclick: takeAll }, L("Take back every change"))]));
    } else {
      d.appendChild(h("p.ink-au-hint", null, L("Keep the studio as it stands, to come back to it later. Inkwell keeps the last twelve.")));
      d.appendChild(h("div.ink-au-dk", null, [h("button.ink-au-k.primary#inkAuKeepV", { type: "button", onclick: keepVersion }, L("Keep this version"))]));
      var vl = h("ol.ink-au-log#inkAuVersions");
      if (!S.versions.length) vl.appendChild(h("li.ink-au-none", null, L("No version kept yet.")));
      S.versions.forEach(function (v, i) {
        vl.appendChild(h("li", null, [h("span.ink-au-lw", null, (v.name || when(v.at)) + " · " + L(v.page.length === 1 ? "1 change" : "{n} changes", { n: v.page.length })),
          h("button.ink-au-k.sm", { type: "button", onclick: function () { comeBack(i); } }, L("Come back to it")), h("button.ink-au-k.sm", { type: "button", onclick: function () { S.versions.splice(i, 1); store(); paint(); } }, L("Remove"))]));
      });
      d.appendChild(h("section.ink-au-blk", null, [h("h3", null, L("Versions")), vl]));
    }
  }
  function U(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function keepVersion() { S.versions.unshift({ at: Date.now(), name: when(Date.now()), page: list() }); S.versions = S.versions.slice(0, VMAX); store(); say(L("This version is kept."), "good"); paint(); }
  function comeBack(i) {
    var v = S.versions[i]; if (!v) return;
    var hadMove = S.page.some(function (o) { return o.t === "move"; });
    S.versions.unshift({ at: Date.now(), name: L("Before coming back") + " · " + when(Date.now()), page: list() }); S.versions = S.versions.slice(0, VMAX);
    P.undo.push(list()); S.page = cleanOps(v.page); store(); say(L("The studio is as it was in that version."), "good"); resetPage(hadMove || v.page.some(function (o) { return o.t === "move"; })); paint();
  }
  function bringBack(p) { var me = { pg: pgOf(p), path: pathOf(p), sig: sig(p) }, i = -1; S.page.forEach(function (x, j) { if (x.t === "hide" && samePart(x, me)) i = j; }); if (i >= 0) takeBack(i); }

  /* ---------- opening and closing ---------- */
  function over(e) { if (!P.edit) lift(partOf(e.target)); }
  function out(e) { if (!e.relatedTarget || !pgOf(e.relatedTarget)) lift(null); }
  function hold(e) { if (!pgOf(e.target) || (P.edit && P.edit.box.contains(e.target))) return; e.preventDefault(); e.stopPropagation(); }
  function press(e) {
    if (!pgOf(e.target)) return;
    if (P.edit && P.edit.box.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation(); if (e.type !== "click") return;
    if (P.edit) { endEdit(true); return; }
    var p = partOf(e.target); if (p) choose(p); else unchoose();
  }
  function key(e) { if (e.key !== "Escape" || P.edit) return; if (P.look) closeLook(); else if (P.ch) unchoose(); else return; e.preventDefault(); e.stopPropagation(); }
  var EV = [["mouseover", over], ["mouseout", out], ["mousedown", hold], ["click", press], ["dblclick", press], ["submit", hold], ["keydown", key]];
  function open() {
    if (P.open) return; P.open = true; D.documentElement.classList.add("ink-au-on");
    EV.forEach(function (x) { D.addEventListener(x[0], x[1], true); });
    W.addEventListener("scroll", place, { passive: true }); W.addEventListener("resize", place);
    P.dock = h("aside#inkAu.ink-au", { "aria-label": L("Author Studio") }); D.body.appendChild(P.dock);
    P.pg = "desk"; lay(); watch(); paint();
  }
  function close() {
    if (!P.open) return; endEdit(false); unchoose(); lift(null);
    P.open = false; D.documentElement.classList.remove("ink-au-on");
    EV.forEach(function (x) { D.removeEventListener(x[0], x[1], true); });
    W.removeEventListener("scroll", place); W.removeEventListener("resize", place);
    if (P.dock) { P.dock.remove(); P.dock = null; } if (P.bar) { P.bar.remove(); P.bar = null; }
  }
  P.start = open; P.stop = close; P.list = list; P.undoLast = undo; P.takeBack = takeBack; P.store = function () { return copy(S); };

  /* ---------- joining Inkwell: an entry in its own Studio menu, and the top bar and the desk as Inkwell draws them ---------- */
  function menuItem(menu) {
    if (!menu || menu.querySelector("#inkAuItem")) return;
    var items = Array.prototype.filter.call(menu.querySelectorAll("button"), function (b) { return /welcome door/i.test(b.textContent); });
    if (!items.length) return;   /* only Inkwell's Studio menu holds the welcome door */
    var like = items[0], item = D.createElement("button");
    item.type = "button"; item.id = "inkAuItem"; item.className = like.className;
    item.appendChild(D.createTextNode("✎ Author Studio: change Inkwell's own words and look"));
    item.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); try { D.body.click(); } catch (x) { } try { D.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); } catch (x) { } setTimeout(open, 60); });
    like.parentNode.insertBefore(item, like);
  }
  function join() {
    var menu = D.getElementById("menu");
    if (menu && W.MutationObserver) new MutationObserver(function () { menuItem(menu); }).observe(menu, { childList: true, subtree: true });
    lay(); watch();
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { setTimeout(join, 400); }); else setTimeout(join, 400);
})();

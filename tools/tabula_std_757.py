"""Inkwell 7.57 (31 December 2026): Inkwell's own Tabula brought up to the family's standard. Inkwell's own copy of the fix, applied
to its own room (src/rooms/tabula.html); it reads no other app's files.

The owner's words (30 December 2026): "There is white chunk or light grey almost white section area that flashes at the bottom of
Tabula's page when I am typing on the paper inside of the page", to be fixed in every app that carries Tabula. Inkwell's Tabula
room carries the same real-pages script (here id="cd-realpages"): Tabula's own layout wrote the paper's minimum height on every key,
and the real-pages script set it back 50 ms later, so the grey around the page shrank for a moment and a pale band flashed at its
foot. A stylesheet rule marked important now holds the real-pages height, which a plain inline value cannot override. Also: the
sheets follow a change of theme at once; by Night the status bar is dark with light words; the page prompt is readable by Day and by
Night. Each part is applied only where its anchor stands exactly once; the tool says what it did, and changes nothing twice.
    python3 tools/tabula_std_757.py src/rooms/tabula.html
tools/make757.py imports fix() to apply it to the room the released page carries."""
import sys

OLD_SET = "paper.style.setProperty('min-height',(lastBottom+BOTTOM_PAD)+'px','important');"
NEW_SET = ("paper.style.setProperty('--cd-real-min',(lastBottom+BOTTOM_PAD)+'px');"
           "paper.style.setProperty('min-height',(lastBottom+BOTTOM_PAD)+'px','important');")
OLD_CSS = "'.cd-realpaper{background:transparent !important;box-shadow:none !important;border-radius:0 !important;}',"
NEW_CSS = OLD_CSS + "\n    '.paper.cd-realpaper{min-height:var(--cd-real-min,0px) !important;}',"
HOOK = "  if(d.readyState!=='loading') hook(); else d.addEventListener('DOMContentLoaded',hook);"
WATCH = ("\n  try{ if(!window.__cdRealThemeWatch){ window.__cdRealThemeWatch=1; /*cd-real-theme-watch*/ new MutationObserver(schedule)"
         ".observe(d.documentElement,{attributes:true,attributeFilter:['class','data-theme']}); var _wb=function(){ if(d.body) new "
         "MutationObserver(schedule).observe(d.body,{attributes:true,attributeFilter:['data-theme']}); }; if(d.body) _wb(); else "
         "d.addEventListener('DOMContentLoaded',_wb); } }catch(e){}")
STYLE_ID = "ink-rooms-std-757"
NIGHT = "html.cd-dark %s,html.cd-sdark %s"


def night(sel):
    return ",".join(NIGHT % (s, s) for s in sel.split(","))


def day(sel):
    return ",".join("html:not(.cd-dark):not(.cd-sdark) %s" % s for s in sel.split(","))


CSS = (night(".statusbar") + "{background:#1f2226 !important;color:#e8ecf1 !important;border-top-color:#343a41 !important;box-shadow:none !important;}"
       + night(".statusbar span,.statusbar b,.statusbar label") + "{color:#e8ecf1 !important;}"
       + day(".page-prompt") + "{color:#4d5560 !important;}"
       + night(".page-prompt") + "{color:#c3cad3 !important;}")


def fix(h):
    notes = []
    a = h.find('<script id="cd-realpages">')
    if a < 0:
        raise SystemExit("no real-pages script")
    b = h.find("</script>", a)
    seg = h[a:b]
    if "--cd-real-min" in seg:
        notes.append("page height: already held")
    else:
        if seg.count(OLD_SET) != 1 or seg.count(OLD_CSS) != 1:
            raise SystemExit("the real-pages script differs (set %d, css %d)" % (seg.count(OLD_SET), seg.count(OLD_CSS)))
        seg = seg.replace(OLD_SET, NEW_SET).replace(OLD_CSS, NEW_CSS)
        notes.append("page height held at once")
    if "cd-real-theme-watch" in seg:
        notes.append("theme watch: already there")
    else:
        if seg.count(HOOK) != 1:
            raise SystemExit("the real-pages hook is not there once")
        seg = seg.replace(HOOK, HOOK + WATCH)
        notes.append("sheets follow the theme at once")
    h = h[:a] + seg + h[b:]
    if 'id="%s"' % STYLE_ID in h:
        notes.append("style: already there")
    else:
        i, bd = h.find("</head>"), h.find("<body")
        if i < 0 or (bd >= 0 and i > bd):
            raise SystemExit("no head of its own")
        h = h[:i] + '<style id="%s">%s</style>' % (STYLE_ID, CSS) + h[i:]
        notes.append("status bar by Night; prompt readable")
    return h, notes


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    p = sys.argv[1]
    h = open(p, encoding="utf-8").read()
    out, notes = fix(h)
    open(p, "w", encoding="utf-8").write(out)
    print("Tabula (%s): %s; %d bytes (was %d)" % (p, "; ".join(notes), len(out.encode("utf-8")), len(h.encode("utf-8"))))

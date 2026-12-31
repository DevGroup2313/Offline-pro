"""Inkwell 7.57 (31 December 2026): the page of 7.56 with Tabula's pale band gone, its two version marks set, and its own
fingerprint written again.   python3 tools/make757.py <the 7.56 page> <the 7.57 page>

The owner's words (30 December 2026): "There is white chunk or light grey almost white section area that flashes at the bottom of
Tabula's page when I am typing on the paper inside of the page", to be fixed in every app that carries Tabula; and (31 December
2026): "Release 7.53 with both" (the corrector's Stage G8, already in every Inkwell since 7.53, and this fix). The page released as
7.56 is the base, as 7.56 was made from the page 7.55 released, so 7.55's door and 7.56's Author Studio are kept.

1. Tabula: the room the page carries (window.__TABULA_B64) is decoded, given tools/tabula_std_757.py's fix and encoded again.
2. BUILD: const BUILD becomes 7.57, and so does the mark at the top of the head that the Windows launcher reads to choose the
   newest page (it read 7.53 from 7.54 to 7.56, because the pages of 7.54, 7.55 and 7.56 changed only const BUILD).
3. PAGE_SHA: written again over the finished page, as tools/build_inkwell.py's stamp_sha does, so the Guide's "This copy" says
   "the text is the author's" (from 7.54 to 7.56 the pages were changed after their fingerprint was written).
Reads only this page and Inkwell's own tool; no other app's files."""
import base64
import hashlib
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tabula_std_757  # noqa: E402

PREV_BUILD = "const BUILD='7.56 · XXVII · DECEMBRIS · MMXXVI';"
BUILD = "const BUILD='7.57 · XXXI · DECEMBRIS · MMXXVI';"
MARK = re.compile(r"<!-- BUILD='[0-9.]+': read by the desktop launchers to choose the newest page -->")
NEW_MARK = "<!-- BUILD='7.57': read by the desktop launchers to choose the newest page -->"
TAB = re.compile(r"(window\.__TABULA_B64\s*=\s*)(['\"])([A-Za-z0-9+/=]+)\2")
BLANK = "const PAGE_SHA='@@PAGE_SHA@@';"
SHA = re.compile(r"const PAGE_SHA='([0-9a-f]{64})';")


def stamp(page):
    m = SHA.search(page)
    if not m or len(SHA.findall(page)) != 1:
        raise SystemExit("the page must hold const PAGE_SHA once")
    blank = page.replace(m.group(0), BLANK, 1)
    return blank.replace(BLANK, "const PAGE_SHA='%s';" % hashlib.sha256(blank.encode("utf-8")).hexdigest(), 1)


def holds(page):
    m = SHA.search(page)
    return bool(m) and hashlib.sha256(page.replace(m.group(0), BLANK, 1).encode("utf-8")).hexdigest() == m.group(1)


def make(s):
    notes = []
    if s.count(PREV_BUILD) != 1:
        raise SystemExit("the page given is not Inkwell 7.56 (its BUILD line stands %d times)" % s.count(PREV_BUILD))
    tabs = list(TAB.finditer(s))
    if len(tabs) != 1:
        raise SystemExit("the page must carry Tabula once (found %d)" % len(tabs))
    m = tabs[0]
    room = base64.b64decode(m.group(3)).decode("utf-8")
    fixed, tn = tabula_std_757.fix(room)
    notes.append("Tabula: " + "; ".join(tn) + " (%d bytes, was %d)" % (len(fixed.encode("utf-8")), len(room.encode("utf-8"))))
    enc = base64.b64encode(fixed.encode("utf-8")).decode("ascii")
    s = s[:m.start()] + m.group(1) + m.group(2) + enc + m.group(2) + s[m.end():]
    s = s.replace(PREV_BUILD, BUILD)
    marks = MARK.findall(s)
    if len(marks) != 1 or s.find(marks[0]) > 2000:
        raise SystemExit("the launchers' mark must stand once at the top of the head (found %d)" % len(marks))
    notes.append("the launchers' mark: %s to 7.57" % re.search(r"'([0-9.]+)'", marks[0]).group(1))
    s = s.replace(marks[0], NEW_MARK, 1)
    s = stamp(s)
    notes.append("PAGE_SHA written again")
    return s, notes


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src = open(sys.argv[1], encoding="utf-8").read()
    print("the 7.56 page: %d bytes, its own check %s" % (len(src.encode("utf-8")), "holds" if holds(src) else "fails"))
    out, notes = make(src)
    if not holds(out):
        raise SystemExit("the new page's own check fails")
    open(sys.argv[2], "w", encoding="utf-8").write(out)
    print("the 7.57 page: %d bytes, sha256 %s; its own check holds" % (len(out.encode("utf-8")), hashlib.sha256(out.encode("utf-8")).hexdigest()))
    for n in notes:
        print("  " + n)

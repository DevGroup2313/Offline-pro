"""Inkwell 7.56 (27 December 2026): Inkwell's own Author Studio, written into the page Inkwell 7.55 released.

The owner's words (27 December 2026): "I want each app to have their own independant Author Studio that just works and behaves in the
same manner as the one from the Author Studio", and "I want my apps to not have any dependencies on any other apps". Inkwell had none.
Of the preview (nine pictures, by Day and by Night): "Build Inkwell studio".

The page 7.55 released (web/Inkwell.html, and its copy in "Build on this Mac (Python)") is the base: 7.55's door was written into the
released page, not into the source, so a page made again from the source would lose it. This adds, before the page's last </body>,
ink-studio.css and ink-studio.js (beside this file: Inkwell's own studio, opened from its Studio menu: The page, Changes and Versions;
its changes kept on the device as data; the writer's documents, words, outline, suggestions and fields never changed), and sets BUILD.

usage: python3 make756.py <Inkwell.html 7.55> <Inkwell.html 7.56>
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PREV_BUILD = "const BUILD='7.55 · XXV · DECEMBRIS · MMXXVI';"
BUILD = "const BUILD='7.56 · XXVII · DECEMBRIS · MMXXVI';"


def make(s):
    js = open(os.path.join(HERE, "ink-studio.js"), encoding="utf-8").read()
    css = open(os.path.join(HERE, "ink-studio.css"), encoding="utf-8").read()
    if "</script" in js.lower() or "</style" in css.lower():
        raise SystemExit("the studio's files would end the page's script or style")
    if 'id="ink-au-js"' in s:
        raise SystemExit("the page already has the studio")
    if s.count(PREV_BUILD) != 1:
        raise SystemExit("the page given is not Inkwell 7.55 (its BUILD line stands %d times)" % s.count(PREV_BUILD))
    s = s.replace(PREV_BUILD, BUILD)
    i = s.rfind("</body>")
    if i < 0:
        raise SystemExit("the page has no end of its body")
    s = s[:i] + '<!-- Inkwell 7.56: its own Author Studio (ink-studio.css, ink-studio.js), at the owner\'s word of 27 December 2026 -->\n<style id="ink-au-css">\n' + css + '</style>\n<script id="ink-au-js">\n' + js + '</script>\n' + s[i:]
    if not s.rstrip().endswith("</html>"):
        raise SystemExit("the page is not whole after the step")
    return s


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src = open(sys.argv[1], encoding="utf-8").read()
    out = make(src)
    open(sys.argv[2], "w", encoding="utf-8").write(out)
    print("Inkwell 7.56: %d bytes (was %d): its own Author Studio" % (len(out.encode("utf-8")), len(src.encode("utf-8"))))

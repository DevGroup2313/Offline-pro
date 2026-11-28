"""7.53: the Mac's icon code (show_seal_in_dock, give_bundle_its_seal, _seal_shortcuts), run here without a Mac.

AppKit and Foundation are stand-ins that record what they are asked; the app is a folder Inkwell.app in a temporary
home, on a pretend macOS 26 (Darwin 25). Checks: 1. the Dock is given the round seal (inkwell.png); 2. the bundle is
given the seal (inkwell.icns) as its own icon, once: a copy that has one is left alone; 3. a link to the app on the
Desktop gets the seal once, and is remembered; other files on the Desktop are left alone; 4. on macOS 15 (Darwin 24)
the bundle and shortcuts are left alone; 5. on Windows nothing is tried; 6. the engine road never reaches either.
usage: python3 tools/mac/t_dock_seal.py"""
import os, sys, types, tempfile, importlib.util
sys.dont_write_bytecode = True   # no __pycache__ beside the app (it would travel in the kits)
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "..", "Inkwell-Mac", "inkwell_app.py")
passed = failed = 0
def ok(c, m):
    global passed, failed
    print(("PASS " if c else "FAIL ") + m); passed += bool(c); failed += (not c)

calls = []
class Img:
    def __init__(self, path): self.path = path
class NSImage:
    @staticmethod
    def alloc(): return NSImage()
    def initWithContentsOfFile_(self, p): return Img(p) if os.path.isfile(p) else None
class _App:
    def setApplicationIconImage_(self, img): calls.append(("dock", os.path.basename(img.path)))
class NSApplication:
    @staticmethod
    def sharedApplication(): return _App()
class _WS:
    def setIcon_forFile_options_(self, img, path, opts):
        calls.append(("icon", path, os.path.basename(img.path)))
        if path.endswith(".app"): open(os.path.join(path, "Icon\r"), "w").close()
        return True
    def noteFileSystemChanged_(self, p): pass
class NSWorkspace:
    @staticmethod
    def sharedWorkspace(): return _WS()
class _B:
    def __init__(self, p): self.p = p
    def bundleIdentifier(self): return "studio.inkwell.desk" if self.p.endswith(".app") else None
class NSBundle:
    @staticmethod
    def bundleWithPath_(p): return _B(p)
class NSURL:
    @staticmethod
    def fileURLWithPath_(p): return p
    @staticmethod
    def URLByResolvingAliasFileAtURL_options_error_(u, o, e): return (None, None)
sys.modules["AppKit"] = types.SimpleNamespace(NSImage=NSImage, NSApplication=NSApplication, NSWorkspace=NSWorkspace)
sys.modules["Foundation"] = types.SimpleNamespace(NSURL=NSURL, NSBundle=NSBundle)

home = tempfile.mkdtemp(); os.environ["HOME"] = home
app = os.path.join(home, "Applications", "Inkwell.app"); res = os.path.join(app, "Contents", "Resources")
os.makedirs(os.path.join(app, "Contents", "MacOS")); os.makedirs(res)
for n in ("inkwell.png", "inkwell.icns"): open(os.path.join(res, n), "w").close()
os.makedirs(os.path.join(home, "Desktop"))
os.symlink(app, os.path.join(home, "Desktop", "Inkwell"))
open(os.path.join(home, "Desktop", "notes.txt"), "w").close()

spec = importlib.util.spec_from_file_location("inkwell_app", SRC); ink = importlib.util.module_from_spec(spec); spec.loader.exec_module(ink)
ink.log_problem = lambda *a, **k: None
ink.resource_path = lambda f: os.path.join(res, f)
ink.storage_dir = lambda: os.path.join(home, "Library", "Application Support", "Inkwell", "webview")
os.makedirs(ink.storage_dir())
real_platform, real_uname, real_exe = sys.platform, os.uname, sys.executable
U = lambda rel: (lambda: types.SimpleNamespace(release=rel))
try:
    sys.platform = "darwin"; os.uname = U("25.1.0"); sys.executable = os.path.join(app, "Contents", "MacOS", "Inkwell")
    ink.show_seal_in_dock("inkwell.png")
    ok(calls == [("dock", "inkwell.png")], "1. the Dock is given the round seal: %s" % calls)
    calls.clear(); ink.give_bundle_its_seal("inkwell.icns")
    icons = [c for c in calls if c[0] == "icon"]
    ok(("icon", app, "inkwell.icns") in icons, "2. the bundle is given the seal as its own icon")
    ok(("icon", os.path.join(home, "Desktop", "Inkwell"), "inkwell.icns") in icons, "3. the link on the Desktop gets the seal")
    ok(not any("notes.txt" in c[1] for c in icons), "3. other files on the Desktop are left alone")
    rec = os.path.join(home, "Library", "Application Support", "Inkwell", "seal_shortcuts.json")
    ok(os.path.isfile(rec), "3. the shortcut is remembered (seal_shortcuts.json)")
    calls.clear(); ink.give_bundle_its_seal("inkwell.icns")
    ok(calls == [], "2 and 3. a second opening gives nothing again: %s" % calls)
    os.remove(os.path.join(app, "Icon\r")); calls.clear(); os.uname = U("24.6.0"); ink.give_bundle_its_seal("inkwell.icns")
    ok(calls == [], "4. on macOS 15 the bundle and shortcuts are left alone")
    sys.platform = "win32"; os.uname = U("25.1.0"); calls.clear(); ink.show_seal_in_dock(); ink.give_bundle_its_seal()
    ok(calls == [], "5. on Windows nothing is tried")
finally:
    sys.platform, os.uname, sys.executable = real_platform, real_uname, real_exe
src = open(SRC, encoding="utf-8").read()
main = src[src.index("def main():"):]
road = main[:main.index("sys.exit(_run_engine_child())")]
ok("show_seal_in_dock" not in road and "give_bundle_its_seal" not in road and main.index("sys.exit(_run_engine_child())") < main.index("show_seal_in_dock("),
   "6. the engine road leaves before either is called")
print("%d passed, %d failed" % (passed, failed)); sys.exit(1 if failed else 0)

"""7.53: documents that reach the Mac app's delegate are handed to the page off the main thread, only once it is up.

Runs here without a Mac: inkwell_app is imported as a module, a stand-in window records what evaluate_js receives.
Checks: 1. nothing is handed while the page is not up; 2. once it is up, every document is handed, once, in order;
3. a document the page cannot take yet goes back to the head of the queue; 4. a page that never comes up leaves the
documents for its next boot; 5. the delegate's code starts a thread and never calls evaluate_js itself.
usage: python3 tools/mac/t_open_documents.py"""
import os, sys, tempfile, threading, time, importlib.util, re
sys.dont_write_bytecode = True   # no __pycache__ beside the app (it would travel in the kits)
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("inkwell_app", os.path.join(HERE, "..", "..", "Inkwell-Mac", "inkwell_app.py"))
ink = importlib.util.module_from_spec(spec); spec.loader.exec_module(ink)
ink.log_problem = lambda *a, **k: None
passed = failed = 0
def ok(c, m):
    global passed, failed
    print(("PASS " if c else "FAIL ") + m); passed += bool(c); failed += (not c)

class Win:
    def __init__(self, takes=True): self.calls = []; self.takes = takes
    def evaluate_js(self, js):
        self.calls.append((threading.current_thread().name, js)); return self.takes
class Api: pass
d = tempfile.mkdtemp()
docs = []
for i, name in enumerate(("one.txt", "two.md")):
    p = os.path.join(d, name); open(p, "w").write("document %d" % i); docs.append(p)

# 1 and 2
ink._PENDING_OPEN.clear(); ink._PAGE_MARK.clear()
api = Api(); api.main_window = Win()
t = threading.Thread(target=ink._documents_arrived, args=(api, docs), name="opener", daemon=True); t.start()
time.sleep(0.8)
ok(api.main_window.calls == [] and len(ink._PENDING_OPEN) == 2, "1. nothing is handed while the page is not up (the two wait)")
ink._PAGE_MARK.set(); t.join(5)
names = [re.search(r'"name": "([^"]+)"', js).group(1) for _, js in api.main_window.calls]
ok(names == ["one.txt", "two.md"] and not ink._PENDING_OPEN, "2. once it is up, each is handed once, in order: %s" % names)
ok(all(th == "opener" for th, _ in api.main_window.calls), "2. handed from the thread, never the caller's")
# 3
ink._PENDING_OPEN.clear(); api.main_window = Win(takes=False)
n = ink._documents_arrived(api, docs[:1], wait_s=1)
ok(n == 0 and len(ink._PENDING_OPEN) == 1, "3. a document the page cannot take yet goes back to the queue")
# 4
ink._PENDING_OPEN.clear(); ink._PAGE_MARK.clear(); api.main_window = Win()
t0 = time.time(); n = ink._documents_arrived(api, docs, wait_s=0.6)
ok(n == 0 and len(ink._PENDING_OPEN) == 2 and api.main_window.calls == [] and time.time() - t0 < 3,
   "4. a page that never comes up leaves the documents for its next boot (pending_open)")
ok(ink.take_pending_open() and len(ink._PENDING_OPEN) == 1, "4. the page's boot takes one from the same queue")
# 5
src = open(os.path.join(HERE, "..", "..", "Inkwell-Mac", "inkwell_app.py"), encoding="utf-8").read()
body = src[src.index("def application_openFiles_"):src.index("app.replyToOpenOrPrint_")]
code = "\n".join(l for l in body.splitlines() if not l.strip().startswith("#"))   # its comments may name what it must not do
ok("threading.Thread(target=_documents_arrived" in code and "evaluate_js" not in code and "open_files_now(" not in code,
   "5. the delegate starts a thread and never calls evaluate_js itself")
print("%d passed, %d failed" % (passed, failed)); sys.exit(1 if failed else 0)

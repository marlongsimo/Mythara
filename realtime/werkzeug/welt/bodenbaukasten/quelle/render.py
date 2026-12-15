import base64, json, sys, threading, functools, http.server, os
from playwright.sync_api import sync_playwright
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
class Leise(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(Leise, directory=WEB))
threading.Thread(target=srv.serve_forever, daemon=True).start()
ANSICHTEN = json.loads(sys.argv[1]); ziel = sys.argv[2]; g = sys.argv[3] if len(sys.argv) > 3 else "512"
os.makedirs(ziel, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    log = []
    pg.on("console", lambda m: log.append(f"{m.type}: {m.text}"))
    pg.on("pageerror", lambda e: log.append(f"pageerror: {e}"))
    pg.goto(f"http://127.0.0.1:8765/index.html?g={g}")
    pg.wait_for_function("window.bereit !== undefined", timeout=60000)
    pg.evaluate("window.bereit")
    for name, o in ANSICHTEN.items():
        url = pg.evaluate("o => window.zeige(o)", o)
        open(os.path.join(ziel, name + ".jpg"), "wb").write(base64.b64decode(url.split(",")[1]))
    for l in log:
        if "GPU stall" not in l: print(l[:2000])
    b.close()
srv.shutdown()

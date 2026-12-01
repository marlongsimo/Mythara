#!/usr/bin/env python3
"""Prüf-Server: liefert probe/ aus und schreibt jeden Aufruf von /bericht als Zeile in bericht.log."""
import http.server, os, sys, urllib.parse
HIER = os.path.dirname(os.path.abspath(__file__)); LOG = os.path.join(HIER, 'bericht.log')
D = os.path.join(HIER, 'probe', 'daten.bin')
if not os.path.exists(D):
    with open(D, 'wb') as f: f.write(os.urandom(20 * 1024 * 1024))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=HIER, **k)
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(s, *a): pass
    def do_GET(s):
        u = urllib.parse.urlparse(s.path)
        if u.path == '/bericht':
            with open(LOG, 'a') as f: f.write(u.query + '\n')
            print('BERICHT', urllib.parse.unquote_plus(u.query), flush=True)
            s.send_response(204); s.end_headers(); return
        super().do_GET()
http.server.ThreadingHTTPServer(('0.0.0.0', int(sys.argv[1]) if len(sys.argv) > 1 else 8765), H).serve_forever()

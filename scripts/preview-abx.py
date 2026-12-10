"""Serve only the built review site on loopback. No publishing or scoring."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import webbrowser

base = Path(__file__).resolve().parent
root = (base if (base / 'site-dist').is_dir() else base.parent) / 'site-dist'
if not (root / 'assets/abx-equipment.js').is_file():
    raise SystemExit('Build the review site with node scripts/build-public-site.mjs first.')
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server:
    url = f'http://127.0.0.1:{server.server_port}/labs/abx/?test=equipment-thd-05-v1&mode=training#abx-tests'
    print(url, flush=True)
    print('Keep this window open while listening. Press Ctrl+C to stop.')
    if '--no-browser' not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass

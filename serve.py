#!/usr/bin/env python3
"""Local dev server. Serves app/ at http://127.0.0.1:8888/ and tests/ at /tests/."""
import http.server, os, functools

ROOT = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = super().translate_path(path)  # relative to app/
        rel = os.path.relpath(p, os.path.join(ROOT, "app"))
        if rel == "tests" or rel.startswith("tests" + os.sep):
            return os.path.join(ROOT, rel)
        return p
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

if __name__ == "__main__":
    handler = functools.partial(Handler, directory=os.path.join(ROOT, "app"))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8888), handler)
    print("Serving on http://127.0.0.1:8888/  (tests at /tests/)")
    srv.serve_forever()

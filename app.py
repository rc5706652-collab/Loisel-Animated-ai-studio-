from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import json, os

ROOT = Path(__file__).resolve().parent
ROUTES = {"/": ("index.html", "text/html; charset=utf-8"), "/style.css": ("style.css", "text/css; charset=utf-8"), "/studio.js": ("studio.js", "text/javascript; charset=utf-8"), "/engine.js": ("engine.js", "text/javascript; charset=utf-8"), "/director-core.js": ("director-core.js", "text/javascript; charset=utf-8"), "/director-ui.js": ("director-ui.js", "text/javascript; charset=utf-8"), "/director-worker.js": ("director-worker.js", "text/javascript; charset=utf-8")}
class Handler(BaseHTTPRequestHandler):
    def respond(self, code, body, content_type, head=False):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        if urlsplit(self.path).path == "/director-worker.js" and code == 200:
            self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co; worker-src blob:; base-uri 'none'")
        else:
            self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; media-src 'self' blob:; worker-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        self.end_headers()
        if not head:
            self.wfile.write(body)
    def serve(self, head=False):
        path = urlsplit(self.path).path
        if path == "/api/health":
            return self.respond(200, json.dumps({"status":"ok","version":"0.3.0","director_experimental":True,"director_inference_verified":False,"mode":"local-procedural-draft","generation_enabled":True,"neural_generation_verified":False,"narration_enabled":False}).encode(), "application/json", head)
        if path not in ROUTES:
            return self.respond(404, b"Not found", "text/plain", head)
        name, kind = ROUTES[path]
        return self.respond(200, (ROOT / name).read_bytes(), kind, head)
    def do_GET(self):
        self.serve()
    def do_HEAD(self):
        self.serve(True)
if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8000"))), Handler).serve_forever()

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import json, os
from urllib.parse import parse_qs
import auth

ROOT = Path(__file__).resolve().parent
ROUTES = {"/": ("index.html", "text/html; charset=utf-8"), "/style.css": ("style.css", "text/css; charset=utf-8"), "/account.css": ("account.css", "text/css; charset=utf-8"), "/studio.js": ("studio.js", "text/javascript; charset=utf-8"), "/engine.js": ("engine.js", "text/javascript; charset=utf-8"), "/director-core.js": ("director-core.js", "text/javascript; charset=utf-8"), "/director-ui.js": ("director-ui.js", "text/javascript; charset=utf-8"), "/director-worker.js": ("director-worker.js", "text/javascript; charset=utf-8")}
class Handler(BaseHTTPRequestHandler):
    def respond(self, code, body, content_type, head=False, extra=()):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        if urlsplit(self.path).path == "/director-worker.js" and code == 200:
            self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co; worker-src blob:; base-uri 'none'")
        else:
            self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; media-src 'self' blob:; worker-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        for key,value in extra:
            self.send_header(key,value)
        self.end_headers()
        if not head:
            self.wfile.write(body)
    def log_message(self, fmt, *args):
        # Never log OAuth query strings, codes or cookies.
        pass
    def redirect(self, destination, head=False, cookies=()):
        return self.respond(303,b"", "text/plain", head, [("Location",destination), *[("Set-Cookie",v) for v in cookies]])
    def login_notice(self, head=False, error=False):
        ready=auth.configured()
        if not ready:
            message="Google sign-in is not configured yet. Please check back after account setup."
            action='<button class="google-button" disabled>Continue with Google</button>'
        else:
            message="Google sign-in could not be completed. Please try again." if error else ""
            action='<a class="google-button" href="/auth/google">Continue with Google <span aria-hidden="true">↗</span></a>'
        page=(ROOT/"account.html").read_text().replace("{{ACTION}}",action).replace("{{STATUS}}",message)
        return self.respond(200 if ready else 503,page.encode(),"text/html; charset=utf-8",head)
    def serve(self, head=False):
        path = urlsplit(self.path).path
        if path == "/auth/google":
            if head or not auth.configured(): return self.login_notice(head)
            destination,flow=auth.start()
            return self.redirect(destination,head,(flow,))
        if path == "/auth/google/callback":
            if head or not auth.configured(): return self.login_notice(head)
            q=parse_qs(urlsplit(self.path).query)
            try:
                session_cookie=auth.finish(q.get("code",[""])[0],q.get("state",[""])[0],auth.read_cookie(self.headers,auth.FLOW))
            except Exception:
                return self.redirect("/signin?error=1",head,(auth.cookie(auth.FLOW,"",0),))
            return self.redirect("/services",head,(session_cookie,auth.cookie(auth.FLOW,"",0)))
        if path in ("/","/signin"):
            if auth.session(self.headers): return self.redirect("/services",head)
            return self.login_notice(head,"error=1" in urlsplit(self.path).query)
        if path == "/services":
            if not auth.session(self.headers): return self.redirect("/signin",head)
            return self.respond(200,(ROOT/"services.html").read_bytes(),"text/html; charset=utf-8",head)
        if path == "/studio":
            if not auth.session(self.headers): return self.redirect("/signin",head)
            page=(ROOT/"index.html").read_text()
            page=page.replace("Continue with Google","Enter the studio").replace('>Sign in <span','>Studio <span')
            return self.respond(200,page.encode(),"text/html; charset=utf-8",head)
        if path == "/welcome":
            page=(ROOT/"index.html").read_text()
            start=page.index("<!--PRIVATE-BEGIN-->");end=page.index("<!--PRIVATE-END-->")+len("<!--PRIVATE-END-->")
            page=page[:start]+page[end:]
            for asset in ("engine.js","studio.js","director-core.js","director-ui.js"):
                page=page.replace(f'<script defer src="/{asset}"></script>',"")
            page=page.replace('<button type="button" class="motion-toggle" id="motion" aria-pressed="false">Pause motion</button>','')
            return self.respond(200,page.encode(),"text/html; charset=utf-8",head)
        if path == "/api/policy":
            return self.respond(200,json.dumps(auth.POLICY).encode(),"application/json",head)
        if path == "/api/health":
            return self.respond(200, json.dumps({"status":"ok","version":"0.5.0","separate_signin_page":True,"google_auth_configured":auth.configured(),"credits_enforced":False,"director_experimental":True,"director_inference_verified":False,"mode":"local-procedural-draft","generation_enabled":True,"neural_generation_verified":False,"narration_enabled":False}).encode(), "application/json", head)
        if path not in ROUTES:
            return self.respond(404, b"Not found", "text/plain", head)
        name, kind = ROUTES[path]
        return self.respond(200, (ROOT / name).read_bytes(), kind, head)
    def do_GET(self):
        self.serve()
    def do_HEAD(self):
        self.serve(True)
    def do_POST(self):
        if urlsplit(self.path).path!="/auth/logout":
            return self.respond(404,b"Not found","text/plain")
        if self.headers.get("Origin")!=auth.ORIGIN:
            return self.respond(403,b"Forbidden","text/plain")
        return self.redirect("/signin",cookies=(auth.cookie(auth.SESSION,"",0),auth.cookie(auth.FLOW,"",0)))
if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8000"))), Handler).serve_forever()

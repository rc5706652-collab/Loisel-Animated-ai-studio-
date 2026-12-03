from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import json, os, base64, zlib
from urllib.parse import parse_qs
import auth
import neural_jobs as nj

ROOT = Path(__file__).resolve().parent
ROUTES = {"/": ("index.html", "text/html; charset=utf-8"), "/style.css": ("style.css", "text/css; charset=utf-8"), "/account.css": ("account.css", "text/css; charset=utf-8"), "/mobile-studio.css": ("mobile-studio.css", "text/css; charset=utf-8"), "/mobile-studio.js": ("mobile-studio.js", "text/javascript; charset=utf-8"), "/demo-studio.js": ("demo-studio.js", "text/javascript; charset=utf-8"), "/studio.js": ("studio.js", "text/javascript; charset=utf-8"), "/engine.js": ("engine.js", "text/javascript; charset=utf-8"), "/puppet.js": ("puppet.js", "text/javascript; charset=utf-8"), "/heritage.js": ("heritage.js", "text/javascript; charset=utf-8"), "/comedy.js": ("comedy.js", "text/javascript; charset=utf-8"), "/anime.js": ("anime.js", "text/javascript; charset=utf-8"), "/action-core.js": ("action-core.js", "text/javascript; charset=utf-8"), "/layered.js": ("layered.js", "text/javascript; charset=utf-8"), "/director-core.js": ("director-core.js", "text/javascript; charset=utf-8"), "/director-ui.js": ("director-ui.js", "text/javascript; charset=utf-8"), "/director-worker.js": ("director-worker.js", "text/javascript; charset=utf-8"), "/narration.js": ("narration.js", "text/javascript; charset=utf-8"), "/narration-worker.js": ("narration-worker.js", "text/javascript; charset=utf-8")}
class Handler(BaseHTTPRequestHandler):
    def respond(self, code, body, content_type, head=False, extra=()):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        if urlsplit(self.path).path in ("/director-worker.js", "/narration-worker.js") and code == 200:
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
    def json_response(self, code, value, head=False):
        return self.respond(code,json.dumps(value).encode(),"application/json",head)
    def read_json(self, limit):
        if self.headers.get("Content-Type","").split(";")[0]!="application/json": raise ValueError("Expected JSON.")
        try: size=int(self.headers.get("Content-Length","0"))
        except ValueError: raise ValueError("Invalid length.")
        if not 0<size<=limit: raise ValueError("Request too large or empty.")
        return json.loads(self.rfile.read(size))
    def serve(self, head=False):
        path = urlsplit(self.path).path
        if path in ("/signin","/auth/google","/auth/google/callback","/draft"):
            return self.redirect("/studio",head)
        if path in ("/","/studio"):
            return self.respond(200,(ROOT/"mobile-studio.html").read_bytes(),"text/html; charset=utf-8",head)
        if path == "/services":
            return self.respond(200,(ROOT/"services.html").read_bytes(),"text/html; charset=utf-8",head)
        if path.startswith("/api/neural/"):
            if path == "/api/neural/availability":
                return self.json_response(200,{"enabled":False,"inference_verified":False,"reason":"Public demo only."},head)
            return self.json_response(503,{"error":"Private neural generation is disabled in public demo mode."},head)
        if path == "/welcome":
            page=(ROOT/"index.html").read_text()
            start=page.index("<!--PRIVATE-BEGIN-->");end=page.index("<!--PRIVATE-END-->")+len("<!--PRIVATE-END-->")
            page=page[:start]+page[end:]
            page=page.replace("Continue with Google","Enter demo studio").replace(">Sign in <span",">Open demo <span")
            for asset in ("engine.js","studio.js","director-core.js","director-ui.js"):
                page=page.replace(f'<script defer src="/{asset}"></script>',"")
            page=page.replace('<button type="button" class="motion-toggle" id="motion" aria-pressed="false">Pause motion</button>','')
            return self.respond(200,page.encode(),"text/html; charset=utf-8",head)
        if path == "/api/policy":
            return self.respond(200,json.dumps(auth.POLICY).encode(),"application/json",head)
        if path == "/artwork.json":
            raw=zlib.decompress(base64.b64decode((ROOT/"artwork.pack").read_text(),validate=True))
            return self.respond(200,raw,"application/json",head)
        if path == "/api/health":
            return self.respond(200, json.dumps({"status":"ok","version":"0.21.3","anime_rig_preview":True,"grounded_comedy_rig":True,"basic_action_batch":True,"shared_action_engine":True,"comedy_prompt_parser":True,"comedy_clock_reveal":True,"comedy_object_actions":True,"prompt_style_routing":True,"comedy_2d_preview":True,"dynamic_character_physics":True,"cinematic_camera_engine":True,"narration_required_guard":True,"scene_narration_mixer":True,"local_english_tts_experimental":True,"tts_inference_verified":False,"heritage_jump_motion":True,"heritage_fast_motion":True,"heritage_cast_variants":True,"heritage_duel_preview":True,"heritage_action_timeline":True,"layered_heritage":True,"aspect_ratios":["9:16","16:9"],"heritage_battlefield":True,"traditional_puppet_rig":True,"illustrated_demo_v2":True,"neural_pilot_configured":False,"separate_signin_page":False,"google_auth_configured":False,"authentication_required":False,"public_demo":True,"credits_enforced":False,"director_experimental":True,"director_inference_verified":False,"mode":"local-procedural-draft","generation_enabled":True,"neural_generation_verified":False,"narration_enabled":True}).encode(), "application/json", head)
        if path not in ROUTES:
            return self.respond(404, b"Not found", "text/plain", head)
        name, kind = ROUTES[path]
        return self.respond(200, (ROOT / name).read_bytes(), kind, head)
    def do_GET(self):
        self.serve()
    def do_HEAD(self):
        self.serve(True)
    def do_POST(self):
        path=urlsplit(self.path).path
        if path.startswith("/api/neural/"):
            return self.json_response(503,{"error":"Private neural generation is disabled in public demo mode."})
        if path == "/auth/logout":
            if self.headers.get("Origin")!=auth.ORIGIN:
                return self.respond(403,b"Forbidden","text/plain")
            return self.redirect("/studio",cookies=(auth.cookie(auth.SESSION,"",0),auth.cookie(auth.FLOW,"",0)))
        return self.respond(404,b"Not found","text/plain")
if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8000"))), Handler).serve_forever()

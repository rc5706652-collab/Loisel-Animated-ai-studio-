import base64, hashlib, hmac, json, os, secrets, time
from http.cookies import SimpleCookie
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ORIGIN = "https://loisel-mobile-studio.onrender.com"
CALLBACK = ORIGIN + "/auth/google/callback"
SESSION = "__Host-loisel-session"
FLOW = "__Host-loisel-flow"
POLICY = {"normal":{"videos":5,"hours":24},"creator":{"videos":30,"hours":48,"minimum_followers":10},"quality_rejections":5,"quality_rejection_hours":48,"enforced":False}

def configured():
    return bool(os.getenv("GOOGLE_CLIENT_ID") and os.getenv("GOOGLE_CLIENT_SECRET") and len(os.getenv("SESSION_SECRET","")) >= 32)

def b64(value):
    return base64.urlsafe_b64encode(value).decode().rstrip("=")

def sign(data, purpose, seconds):
    key = os.environ["SESSION_SECRET"].encode()
    payload = b64(json.dumps({"purpose":purpose,"exp":int(time.time())+seconds,**data},separators=(",",":")).encode())
    sig = b64(hmac.new(key,payload.encode(),hashlib.sha256).digest())
    return payload+"."+sig

def verify(value, purpose):
    if not configured() or not isinstance(value,str) or len(value)>4096:
        return None
    try:
        payload,sig=value.split(".")
        correct=b64(hmac.new(os.environ["SESSION_SECRET"].encode(),payload.encode(),hashlib.sha256).digest())
        if not hmac.compare_digest(sig,correct): return None
        obj=json.loads(base64.urlsafe_b64decode(payload+"="*(-len(payload)%4)))
        if obj["purpose"]!=purpose or obj["exp"]<=int(time.time()): return None
        return obj
    except (ValueError,KeyError,TypeError):
        return None

def cookie(name,value,max_age):
    return f"{name}={value}; Path=/; Max-Age={max_age}; Secure; HttpOnly; SameSite=Lax"

def read_cookie(headers,name):
    try:
        jar=SimpleCookie();jar.load(headers.get("Cookie",""))
        return jar[name].value if name in jar else ""
    except Exception:
        return ""

def start():
    state=secrets.token_urlsafe(32);verifier=secrets.token_urlsafe(64)
    signed=sign({"state":state,"verifier":verifier},"oauth",600)
    query=urlencode({"client_id":os.environ["GOOGLE_CLIENT_ID"],"redirect_uri":CALLBACK,"response_type":"code","scope":"openid email","state":state,"code_challenge":b64(hashlib.sha256(verifier.encode()).digest()),"code_challenge_method":"S256","prompt":"select_account"})
    return "https://accounts.google.com/o/oauth2/v2/auth?"+query,cookie(FLOW,signed,600)

def fetch_json(request):
    with urlopen(request,timeout=15) as response:
        return json.loads(response.read(65536))

def finish(code,state,flow_cookie):
    flow=verify(flow_cookie,"oauth")
    if not flow or not isinstance(state,str) or not hmac.compare_digest(flow["state"],state) or not code or len(code)>4096:
        raise ValueError("Invalid sign-in state.")
    body=urlencode({"code":code,"client_id":os.environ["GOOGLE_CLIENT_ID"],"client_secret":os.environ["GOOGLE_CLIENT_SECRET"],"redirect_uri":CALLBACK,"grant_type":"authorization_code","code_verifier":flow["verifier"]}).encode()
    tokens=fetch_json(Request("https://oauth2.googleapis.com/token",data=body,headers={"Content-Type":"application/x-www-form-urlencoded"}))
    info=fetch_json(Request("https://openidconnect.googleapis.com/v1/userinfo",headers={"Authorization":"Bearer "+tokens["access_token"]}))
    sub=info.get("sub")
    if info.get("email_verified") is not True or not isinstance(sub,str) or not sub or len(sub)>255:
        raise ValueError("Google account verification failed.")
    return cookie(SESSION,sign({"sub":sub},"session",43200),43200)

def session(headers):
    data=verify(read_cookie(headers,SESSION),"session")
    return data if data and isinstance(data.get("sub"),str) and data["sub"] else None

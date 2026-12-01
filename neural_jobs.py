"""Opt-in private GPU pilot. Bounded, ephemeral, single-job queue."""
import base64,binascii,hmac,os,re,secrets,threading,time
LOCK=threading.RLock()
JOB=None
TTL=7200
MAX_REF=2*1024*1024
MAX_VIDEO=8*1024*1024
STYLES=("puppet","cinematic","horror")
def enabled():
    return len(os.getenv("NEURAL_WORKER_TOKEN",""))>=32 and bool(os.getenv("NEURAL_ALLOWED_SUBS","").strip())
def allowed(sub):
    return enabled() and sub in [s.strip() for s in os.getenv("NEURAL_ALLOWED_SUBS","").split(",") if s.strip()]
def worker_ok(header):
    return enabled() and hmac.compare_digest(header or "", "Bearer "+os.environ["NEURAL_WORKER_TOKEN"])
def decode(value,limit):
    if not isinstance(value,str) or len(value)>((limit+2)//3)*4:
        raise ValueError("File exceeds limit.")
    try: result=base64.b64decode(value,validate=True)
    except (binascii.Error,ValueError): raise ValueError("Invalid file encoding.")
    if len(result)>limit: raise ValueError("File exceeds limit.")
    return result
def request_data(data):
    if not isinstance(data,dict): raise ValueError("Invalid request.")
    prompt=data.get("prompt")
    if not isinstance(prompt,str) or not 1<=len(prompt.strip())<=1200: raise ValueError("Enter 1–1200 characters.")
    style=data.get("style")
    if style not in STYLES: raise ValueError("Choose an animation style.")
    ref=data.get("reference")
    if ref is not None:
        if data.get("consent") is not True: raise ValueError("Approve sending your reference to the private GPU.")
        ref_bytes=decode(ref,MAX_REF)
        if not (ref_bytes.startswith(b"\x89PNG\r\n\x1a\n") or ref_bytes.startswith(b"\xff\xd8\xff") or (ref_bytes.startswith(b"RIFF") and ref_bytes[8:12]==b"WEBP")): raise ValueError("Unsupported reference.")
    if data.get("consent") is not True: raise ValueError("Approve private GPU processing.")
    return {"prompt":prompt.strip(),"style":style,"reference":ref}
def expire():
    global JOB
    if JOB and time.monotonic()-JOB["created"]>TTL: JOB=None
def submit(sub,data):
    global JOB
    cleaned=request_data(data)
    with LOCK:
        expire()
        if JOB and JOB["state"] in ("queued","running"): raise RuntimeError("GPU queue is busy.")
        JOB={"id":secrets.token_hex(16),"owner":sub,"created":time.monotonic(),"state":"queued","input":cleaned,"video":None}
        return public(JOB)
def public(job):
    return {"id":job["id"],"state":job["state"],"duration_target":5}
def status(sub,job_id):
    with LOCK:
        expire()
        if JOB and JOB["owner"]==sub and JOB["id"]==job_id: return public(JOB)
def video(sub,job_id):
    with LOCK:
        expire()
        if JOB and JOB["owner"]==sub and JOB["id"]==job_id and JOB["state"]=="complete": return JOB["video"]
def claim():
    with LOCK:
        expire()
        if not JOB or JOB["state"]!="queued": return None
        JOB["state"]="running"
        JOB["claim"]=secrets.token_hex(32)
        result={"id":JOB["id"],"claim":JOB["claim"],**JOB["input"]}
        JOB["input"]=None
        return result
def finish(data):
    if not isinstance(data,dict): raise ValueError("Invalid completion.")
    with LOCK:
        expire()
        if not JOB or JOB["state"]!="running" or JOB["id"]!=data.get("id") or not isinstance(data.get("claim"),str) or not hmac.compare_digest(JOB["claim"],data["claim"]): raise RuntimeError("Job not claimed.")
        if data.get("success") is True:
            raw=decode(data.get("video"),MAX_VIDEO)
            if len(raw)<24 or raw[4:8]!=b"ftyp": raise ValueError("Invalid MP4 container.")
            JOB["video"]=raw
            JOB["state"]="complete"
        else: JOB["state"]="failed"
        JOB.pop("claim",None)
        return public(JOB)

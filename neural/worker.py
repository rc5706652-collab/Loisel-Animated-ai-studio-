"""Opt-in private GPU worker for the mobile Loisel website. No inbound port."""
import argparse,base64,json,os,re,subprocess,sys,tempfile,time
from pathlib import Path
from urllib.request import Request,build_opener,HTTPRedirectHandler
ORIGIN="https://loisel-mobile-studio.onrender.com"
ROOT=Path(__file__).resolve().parent.parent
MAX_VIDEO=8*1024*1024
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise RuntimeError("Unexpected server redirect.")
def post(endpoint,token,data=None):
    if endpoint not in ("claim","finish"): raise ValueError("Invalid endpoint.")
    request=Request(ORIGIN+"/api/neural/"+endpoint,method="POST",data=json.dumps(data or {}).encode(),headers={"Content-Type":"application/json","Authorization":"Bearer "+token})
    with build_opener(NoRedirect()).open(request,timeout=45) as response:
        return json.loads(response.read(4*1024*1024))
def validate(job):
    if not isinstance(job,dict): raise ValueError("Invalid job.")
    if not isinstance(job.get("id"),str) or not re.fullmatch("[a-f0-9]{32}",job["id"]): raise ValueError("Invalid id.")
    if not isinstance(job.get("claim"),str) or not re.fullmatch("[a-f0-9]{64}",job["claim"]): raise ValueError("Invalid claim.")
    if not isinstance(job.get("prompt"),str) or not 1<=len(job["prompt"])<=1200: raise ValueError("Invalid prompt.")
    if job.get("style") not in ("cinematic","puppet","horror"): raise ValueError("Invalid style.")
def reference_file(value,folder):
    if value is None:return None
    if not isinstance(value,str) or len(value)>2796204: raise ValueError("Reference too large.")
    raw=base64.b64decode(value,validate=True)
    if len(raw)>2*1024*1024: raise ValueError("Reference too large.")
    if raw.startswith(b"\x89PNG\r\n\x1a\n"): suffix=".png"
    elif raw.startswith(b"\xff\xd8\xff"): suffix=".jpg"
    elif raw.startswith(b"RIFF") and raw[8:12]==b"WEBP": suffix=".webp"
    else: raise ValueError("Invalid reference.")
    path=folder/("reference"+suffix);path.write_bytes(raw);return path
def build_command(job,folder,ltx_dir,ltx_python,reference=None):
    cmd=[sys.executable,"-m","neural.runner","--prompt",job["prompt"],"--style",job["style"],"--ltx-dir",str(ltx_dir),"--ltx-python",str(ltx_python),"--out",str(folder/"output"),"--profile","benchmark","--accept-model-licenses"]
    if reference:cmd.extend(["--reference",str(reference)])
    return cmd
def execute(job,ltx_dir,ltx_python):
    validate(job)
    with tempfile.TemporaryDirectory(prefix="loisel-private-") as directory:
        folder=Path(directory)
        ref=reference_file(job.get("reference"),folder)
        # Worker token is not needed by model subprocesses.
        env=os.environ.copy();env.pop("NEURAL_WORKER_TOKEN",None)
        subprocess.run(build_command(job,folder,ltx_dir,ltx_python,ref),cwd=ROOT,env=env,check=True,timeout=6000)
        candidates=list((folder/"output").glob("*/video.mp4"))
        if len(candidates)!=1:raise RuntimeError("Unexpected runner output.")
        path=candidates[0]
        if path.stat().st_size>MAX_VIDEO:raise RuntimeError("Video exceeds pilot limit.")
        raw=path.read_bytes()
        if raw[4:8]!=b"ftyp":raise RuntimeError("Invalid video.")
        return base64.b64encode(raw).decode()
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ltx-dir",type=Path,required=True)
    p.add_argument("--ltx-python",type=Path,required=True)
    p.add_argument("--accept-model-licenses",action="store_true")
    p.add_argument("--once",action="store_true",help="Claim at most one job, then exit.")
    args=p.parse_args()
    token=os.environ.get("NEURAL_WORKER_TOKEN","")
    if not args.accept_model_licenses or len(token)<32:p.error("Model license acceptance and private worker token required.")
    if not (args.ltx_dir/"inference.py").is_file() or not args.ltx_python.is_file():p.error("Install LTX first.")
    from neural.runner import preflight
    preflight()
    while True:
        job=post("claim",token).get("job")
        if job:
            validate(job)
            result={"id":job["id"],"claim":job["claim"],"success":False}
            try:
                result["video"]=execute(job,args.ltx_dir.resolve(),args.ltx_python.absolute())
                result["success"]=True
            except Exception as e:
                print("Generation failed:",type(e).__name__,file=sys.stderr)
            post("finish",token,result)
            print("Job completed" if result["success"] else "Job failed")
        if args.once:return
        time.sleep(5)
if __name__=="__main__":main()

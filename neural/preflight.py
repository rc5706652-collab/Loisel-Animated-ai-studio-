"""Read-only hardware report; no model download and no third-party dependency."""
import json, os, platform, shutil, subprocess, sys
def command(args):
    try:
        result=subprocess.run(args,capture_output=True,text=True,timeout=15)
        return {"ok":result.returncode==0,"output":(result.stdout or result.stderr).strip()[:4000]}
    except (OSError,subprocess.TimeoutExpired) as e:
        return {"ok":False,"output":str(e)}
def main():
    info={"os":platform.system(),"python":sys.version.split()[0],"free_disk_gib":round(shutil.disk_usage(".").free/1024**3,1),
          "gpu":command(["nvidia-smi","--query-gpu=name,memory.total,memory.free,driver_version","--format=csv"]),
          "ffmpeg":bool(shutil.which("ffmpeg")),"ffprobe":bool(shutil.which("ffprobe"))}
    try:
        import torch
        info["torch"]={"version":torch.__version__,"cuda":torch.cuda.is_available(),"bf16":torch.cuda.is_bf16_supported() if torch.cuda.is_available() else False}
    except ImportError:
        info["torch"]={"installed":False}
    print(json.dumps(info,indent=2))
if __name__=="__main__": main()

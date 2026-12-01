"""Private-GPU research runner. Never invoked by the public Render service."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import time
import uuid

STYLES = {
    "puppet": "traditional Indian flat 2D puppet illustration, articulated limbs, muted warm palette, layered scenic silhouettes, thin ink outlines",
    "cinematic": "hand-drawn cinematic 2D animation, natural proportions, expressive faces, detailed costumes, clean ink outlines, rich cel shading",
    "horror": "dark Indian folklore 2D illustration, textured stone, stark silhouettes, dramatic warm torchlight, expressive supernatural shapes",
}
NEGATIVE = "text, watermark, logo, photorealistic, glossy 3D, distorted anatomy, extra limbs, duplicated subjects, blurry"
WIDTH, HEIGHT, FPS, FRAMES = 320, 576, 24, 121
PROFILES = {'smoke': (256,448,24,49), 'benchmark': (WIDTH,HEIGHT,FPS,FRAMES)}

def prompts(brief, style):
    brief = brief.strip()
    if not 1 <= len(brief) <= 1200 or style not in STYLES:
        raise ValueError("Provide a 1–1200 character scene brief and a known style.")
    direction = STYLES[style]
    artwork = f"{brief}. {direction}. Wide establishing shot, all requested subjects visible, sufficient room for interaction, coherent anatomy, original artwork."
    motion = f"{brief}. {direction}. Continuous meaningful subject movement, natural joint articulation and reactions, preserve character identity and costume, keep both interacting subjects in view when applicable, coherent temporal motion. No static slideshow or repeated idle pose."
    return artwork, motion

def motion_command(python, ltx_dir, first_frame, output_dir, motion, seed, config, profile=PROFILES['benchmark']):
    width,height,fps,frames=profile
    return [str(python), str(ltx_dir / "inference.py"), "--prompt="+motion,
            "--negative_prompt="+NEGATIVE+", frozen pose, flicker, jitter",
            "--conditioning_media_paths", str(first_frame),
            "--conditioning_start_frames", "0", "--output_path", str(output_dir),
            "--pipeline_config", str(config), "--height", str(height), "--width", str(width),
            "--num_frames", str(frames), "--frame_rate", str(fps), "--seed", str(seed),
            "--offload_to_cpu", "true"]

def preflight():
    import torch
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA unavailable; refusing CPU or cloud fallback.")
    if not torch.cuda.is_bf16_supported():
        raise RuntimeError("Selected LTX configuration requires bfloat16 support.")
    return {"gpu":torch.cuda.get_device_name(0),
            "vram_gib":round(torch.cuda.get_device_properties(0).total_memory/1024**3,2)}

def artwork_stage(prompt, reference, output, seed):
    import torch
    from PIL import Image, ImageOps
    from diffusers import AutoPipelineForText2Image
    pipe = AutoPipelineForText2Image.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0", torch_dtype=torch.float16, variant="fp16", use_safetensors=True)
    kwargs = {}
    if reference:
        if reference.stat().st_size > 10*1024*1024:
            raise ValueError("Reference exceeds 10 MiB")
        with Image.open(reference) as im:
            if im.format not in ("PNG","JPEG","WEBP") or im.width*im.height > 20_000_000:
                raise ValueError("Unsupported reference image.")
            ref = ImageOps.exif_transpose(im).convert("RGB")
            ref.thumbnail((1024,1024))
        pipe.load_ip_adapter("h94/IP-Adapter",subfolder="sdxl_models",weight_name="ip-adapter_sdxl.bin")
        pipe.set_ip_adapter_scale({"up":{"block_0":[0.0,0.7,0.0]}})
        kwargs["ip_adapter_image"] = ref
    pipe.enable_model_cpu_offload()
    pipe.vae.enable_slicing()
    image=pipe(prompt=prompt,negative_prompt=NEGATIVE,width=WIDTH*2,height=HEIGHT*2,
               num_inference_steps=25,guidance_scale=5.0,
               generator=torch.Generator(device="cpu").manual_seed(seed),**kwargs).images[0]
    image.save(output)

def inspect_video(path, profile=PROFILES['benchmark']):
    width,height,fps,frames=profile
    result=subprocess.run(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=width,height,nb_frames:format=duration","-of","json",str(path)],check=True,capture_output=True,text=True,timeout=30)
    meta=json.loads(result.stdout)
    stream=meta["streams"][0]
    duration=float(meta["format"]["duration"])
    if abs(duration-frames/fps)>0.3 or (stream["width"],stream["height"])!=(width,height):
        raise RuntimeError("Unexpected video duration or dimensions.")
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(path),"-f","null","-"],check=True,timeout=60)
    return {"duration_seconds":duration,"width":stream["width"],"height":stream["height"],"frames":stream.get("nb_frames")}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prompt",required=True)
    parser.add_argument("--style",choices=STYLES,default="cinematic")
    parser.add_argument("--reference",type=Path)
    parser.add_argument("--ltx-dir",type=Path,required=True)
    parser.add_argument("--ltx-python",type=Path,required=True,help="Interpreter in the separately installed LTX environment")
    parser.add_argument("--out",type=Path,default=Path("local-renders"))
    parser.add_argument("--seed",type=int,default=42)
    parser.add_argument("--profile",choices=PROFILES,default="smoke")
    parser.add_argument("--accept-model-licenses",action="store_true")
    args=parser.parse_args()
    if not args.accept_model_licenses:
        parser.error("Review model terms in neural/README.md and explicitly accept them.")
    if not 0<=args.seed<2**32:
        parser.error("Seed outside uint32 range.")
    art,motion=prompts(args.prompt,args.style)
    ltx=args.ltx_dir.resolve()
    python=args.ltx_python.absolute()
    cfg=ltx/"configs"/"ltxv-2b-0.9.6-distilled.yaml"
    if not (ltx/"inference.py").is_file() or not cfg.is_file() or not python.is_file():
        parser.error("Install the official LTX runtime first.")
    if args.reference and not args.reference.is_file():
        parser.error("Reference file not found.")
    gpu=preflight()
    subprocess.run([str(python), "-c", "import torch; assert torch.cuda.is_available() and torch.cuda.is_bf16_supported(), 'LTX CUDA/BF16 unavailable'"],check=True,timeout=60)
    subprocess.run([str(python), str(ltx/"inference.py"), "--help"],cwd=ltx,check=True,timeout=120,stdout=subprocess.DEVNULL)
    profile=PROFILES[args.profile]
    directory=args.out.resolve()/uuid.uuid4().hex
    directory.mkdir(parents=True,exist_ok=False)
    keyframe=directory/"original-keyframe.png"
    config=directory/"ltx-config.yaml"
    # Skip additional large prompt-enhancement models; the supplied motion brief is authoritative.
    import yaml
    config_data=yaml.safe_load(cfg.read_text())
    if config_data.get("checkpoint_path")!="ltxv-2b-0.9.6-distilled-04-25.safetensors":
        raise RuntimeError("Unexpected LTX checkpoint; review upstream configuration.")
    config_data["prompt_enhancement_words_threshold"]=0
    config.write_text(yaml.safe_dump(config_data))
    started=time.monotonic()
    # Separate process releases SDXL VRAM and CPU memory before LTX starts.
    cmd=[sys.executable,str(Path(__file__).resolve()),"--artwork-stage",art,str(keyframe),str(args.seed)]
    if args.reference: cmd.append(str(args.reference.resolve()))
    subprocess.run(cmd,check=True,timeout=3600)
    art_seconds=round(time.monotonic()-started,2)
    raw=directory/"motion";raw.mkdir()
    subprocess.run(motion_command(python,ltx,keyframe,raw,motion,args.seed,config,profile),cwd=ltx,check=True,timeout=3600)
    candidates=list(raw.rglob("*.mp4"))
    if len(candidates)!=1: raise RuntimeError("Expected exactly one generated MP4; inspect motion folder.")
    final=directory/"video.mp4"
    subprocess.run(["ffmpeg","-v","error","-i",str(candidates[0]),"-map","0:v:0","-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart","-an",str(final)],check=True,timeout=120)
    meta=inspect_video(final,profile)
    report={"status":"technical_output_validated","creative_quality":"unreviewed","models":{"art":"SDXL base 1.0","motion":"LTX 2B 0.9.6 distilled","style":"IP-Adapter style-only" if args.reference else "text"},"gpu":gpu,"art_seconds":art_seconds,"total_seconds":round(time.monotonic()-started,2),"seed":args.seed,"profile":args.profile,"style":args.style,"video":meta}
    (directory/"report.json").write_text(json.dumps(report,indent=2))
    print(directory)

if __name__=="__main__":
    if len(sys.argv)>1 and sys.argv[1]=="--artwork-stage":
        if len(sys.argv) not in (5,6): raise SystemExit("Invalid internal arguments.")
        artwork_stage(sys.argv[2],Path(sys.argv[5]) if len(sys.argv)==6 else None,Path(sys.argv[3]),int(sys.argv[4]))
    else:
        main()

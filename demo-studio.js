"use strict";
(()=>{const $=id=>document.getElementById(id);let active=null,referenceURL=null,videoURL=null;
const status=t=>$("job-status").textContent=t;
function validateReference(f){return f&&f.size>0&&f.size<=10*1024*1024&&["image/png","image/jpeg","image/webp"].includes(f.type)}
function controls(){for(const id of ["prompt","duration","style","orientation","reference","generate"])$(id).disabled=!!active;$("cancel").hidden=!active;SceneNarration.lock(!!active)}
$("reference").onchange=()=>{if(referenceURL)URL.revokeObjectURL(referenceURL);referenceURL=null;$("preview").hidden=true;$("preview").removeAttribute("src");const f=$("reference").files[0];if(!f)return;if(!validateReference(f)){status("Choose a PNG, JPEG or WebP up to 10 MB.");$("reference").value="";return}referenceURL=URL.createObjectURL(f);$("preview").src=referenceURL;$("preview").hidden=false;status("Reference preview only. This demo does not apply the image style.")};
$("preview").onerror=()=>{$("preview").hidden=true;$("reference").value="";if(referenceURL)URL.revokeObjectURL(referenceURL);referenceURL=null;status("Unable to read this image.")};
SceneNarration.init();$("cancel").onclick=()=>active?.abort();
if(typeof LayeredHeritage!=="undefined")LayeredHeritage.prepare().catch(()=>{});
$("brief").onsubmit=async e=>{e.preventDefault();if(active)return;const script=$("prompt").value.trim(),duration=Number($("duration").value);if(!script||script.length>6000||!Number.isInteger(duration)||duration<1||duration>119){status("Enter a prompt and a duration from 1 to 119 seconds.");return}
let narration;try{narration=SceneNarration.collect()}catch(e){status(e.message);return}
active=new AbortController();controls();$("render-canvas").hidden=false;$("result-video").hidden=true;$("download-video").hidden=true;status("Preparing local demo animation…");
try{const result=await recordLocal({script,duration,narration,style:$("style").value,orientation:$("orientation").value,canvas:$("render-canvas"),signal:active.signal,onProgress:(p,s,n)=>status("Generating demo "+p+"% · Scene "+s+" of "+n)});
if(videoURL)URL.revokeObjectURL(videoURL);videoURL=URL.createObjectURL(result.blob);$("result-video").src=videoURL;$("result-video").hidden=false;$("download-video").href=videoURL;$("download-video").download="loisel-demo."+(result.blob.type.includes("mp4")?"mp4":"webm");$("download-video").hidden=false;status("Demo video ready · "+result.width+" × "+result.height+" · "+(result.narrated?result.narrated+" narrated scene(s) mixed into video.":"Ambient audio only."))}catch(e){status("Demo stopped: "+e.message);if(videoURL){$("result-video").hidden=false;$("download-video").hidden=false}}finally{active=null;$("render-canvas").hidden=true;controls()}};
})();
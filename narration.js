"use strict";
const SceneNarration=(()=>{
 const $=id=>document.getElementById(id),MAX=8*1024*1024;
 let signature="",rows=[],worker=null,busy=false,serial=0,rejectVoice=null,locked=false;
 const key=()=>JSON.stringify([$("prompt").value.trim(),Number($("duration").value),$("style").value,$("orientation").value]);
 function fit(start,end,seconds){
  if(![start,end,seconds].every(Number.isFinite)||start<0||end<=start||seconds<=0)throw Error("Invalid narration timing.");
  if(seconds>end-start-.12+.001)throw Error("Narration exceeds the scene. Shorten the line or increase video duration.");
  return {start:start+.06,end:start+.06+seconds};
 }
 function status(s){$("voice-status").textContent=s}
 function stopWorker(){if(rejectVoice)rejectVoice(Error("Voice generation cancelled."));else if(worker){worker.terminate();worker=null}}
 function setBusy(v){busy=v;sync()}
 function sync(){$("voice-prepare").disabled=busy||locked;$("voice-consent").disabled=busy||locked;$("voice-required").disabled=busy||locked;$("generate").disabled=busy||locked;$("voice-cancel").hidden=!busy;for(const r of rows){for(const e of [r.make,r.input,r.pace,r.file,r.clear])e.disabled=busy||locked;if(locked)r.audio.pause()}}
 function invalidate(){serial++;stopWorker();busy=false;signature="";for(const r of rows){r.audio.pause();if(r.url)URL.revokeObjectURL(r.url)}rows=[];$("voice-scenes").replaceChildren();sync();status("Prepare narration scenes after changing the visual prompt or timing.")}
 function wave(samples,rate){const bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes);const word=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};word(0,"RIFF");v.setUint32(4,bytes.byteLength-8,true);word(8,"WAVE");word(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,"data");v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++){const x=Number.isFinite(samples[i])?Math.max(-1,Math.min(1,samples[i])):0;v.setInt16(44+i*2,x<0?x*32768:x*32767,true)}return new Blob([bytes],{type:"audio/wav"})}
 function synth(text,speed){return new Promise((resolve,reject)=>{
  if(!worker)worker=new Worker("/narration-worker.js",{type:"module"});
  let timer;
  const finish=(error,result)=>{clearTimeout(timer);rejectVoice=null;if(worker){worker.onmessage=null;worker.onerror=null}if(error){if(worker)worker.terminate();worker=null;reject(error)}else resolve(result)};
  rejectVoice=e=>finish(e);timer=setTimeout(()=>finish(Error("Local voice timed out. Try a shorter line or import audio.")),240000);
  worker.onerror=e=>finish(Error("Local voice model could not load: "+(e.message||"browser blocked the model or worker")+". Import audio instead."));
  worker.onmessage=({data})=>{if(data.type==="progress")status("Downloading local model: "+data.percent+"% (first use).");else if(data.type==="error")finish(Error(data.message));else if(data.type==="audio"){try{if(!data.samples?.some(x=>Number.isFinite(x)&&Math.abs(x)>.005))throw Error("Voice model returned silent audio.");finish(null,wave(data.samples,data.rate))}catch(e){finish(e)}}};
  worker.postMessage({text,speed});
 })}
 function el(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e}
 function clearClip(r){if(r.url)URL.revokeObjectURL(r.url);r.url=null;r.clip=null;r.audio.pause();r.audio.removeAttribute("src");r.audio.hidden=true;r.clear.hidden=true;r.note.textContent="No audio attached."}
 function setClip(r,blob){if(!blob.size||blob.size>MAX)throw Error("Audio must be 1 byte–8 MB per scene.");clearClip(r);r.clip=blob;r.url=URL.createObjectURL(blob);r.audio.src=r.url;r.audio.hidden=false;r.clear.hidden=false;r.note.textContent="Audio attached; duration will be checked before export."}
 function prepare(){
  invalidate();
  try{
   const scenes=compileScenes($("prompt").value.trim(),Number($("duration").value),$("style").value,$("orientation").value);
   signature=key();
   rows=scenes.map((s,i)=>{
    const box=el("fieldset"),legend=el("legend","Scene "+(i+1)+" · "+s.start.toFixed(1)+"–"+s.end.toFixed(1)+" s");box.append(legend);
    const label=el("label","Narration text (English voice preview)"),input=el("textarea");input.rows=2;input.maxLength=350;input.placeholder="Enter only spoken words";label.append(input);
    const paceLabel=el("label","Pace"),pace=el("select");for(const [v,t] of [["0.9","Calm"],["1","Normal"],["1.12","Energetic"]]){const opt=el("option",t);opt.value=v;pace.append(opt)}pace.value="1";paceLabel.append(pace);
    const make=el("button","Generate local male voice");make.type="button";
    const fileLabel=el("label","Or import narration audio (any language)"),file=el("input");file.type="file";file.accept="audio/*,.wav,.mp3,.m4a,.ogg";fileLabel.append(file);
    const audio=el("audio");audio.controls=true;audio.hidden=true;
    const clear=el("button","Remove audio");clear.type="button";clear.hidden=true;
    const note=el("p","No audio attached.");note.className="studio-intro";
    const r={start:s.start,end:s.end,clip:null,url:null,audio,input,pace,make,file,clear,note};
    input.oninput=()=>{if(r.clip&&r.generated){clearClip(r);r.generated=false}};pace.onchange=input.oninput;
    clear.onclick=()=>{clearClip(r);file.value=""};
    file.onchange=()=>{try{if(file.files[0]){setClip(r,file.files[0]);r.generated=false;status("Imported audio stays in your browser.")}}catch(e){status(e.message);file.value=""}};
    make.onclick=async()=>{if(busy||locked)return;if(!$("voice-consent").checked){status("Approve the optional model download first.");return}const text=input.value.trim();if(!text||text.length>350||!/^[\x20-\x7e\u2013\u2014\u2018-\u201d]+$/u.test(text)){status("Enter English narration or import audio for other languages.");return}const token=serial;setBusy(true);status("Preparing local speech…");try{const blob=await synth(text,Number(pace.value));if(token!==serial)return;setClip(r,blob);r.generated=true;file.value="";status("Scene "+(i+1)+" voice ready. Preview before export.")}catch(e){if(token===serial)status(e.message)}finally{if(token===serial)setBusy(false)}};
    box.append(label,paceLabel,make,fileLabel,audio,clear,note);$("voice-scenes").append(box);return r;
   });status("Add narration to each scene. Empty scenes use ambience only.");
  }catch(e){invalidate();status(e.message)}
 }
 function collect(){if(busy)throw Error("Finish or cancel voice generation first.");if(rows.some(r=>r.input.value.trim()&&!r.clip))throw Error("Narration text has no audio. Generate its voice first or import audio.");if($("voice-required").checked&&(!rows.length||rows.some(r=>!r.clip)))throw Error("Narrated export requires audio for every scene. Prepare scenes and generate or import each voice.");if(!rows.some(r=>r.clip))return [];if(signature!==key())throw Error("Prepare narration again after changing scene layout.");if(rows.reduce((n,r)=>n+(r.clip?.size||0),0)>24*1024*1024)throw Error("24 MB total audio limit exceeded.");return rows.map((r,i)=>({index:i,blob:r.clip,start:r.start,end:r.end})).filter(r=>r.blob)}
 function lock(v){locked=v;sync()}
 function init(){$("voice-prepare").onclick=prepare;$("voice-cancel").onclick=stopWorker;for(const id of ["prompt","duration","style","orientation"])$(id).addEventListener("change",()=>{if(signature&&signature!==key())invalidate()});}
 return {init,collect,lock,fit,wave};
})();
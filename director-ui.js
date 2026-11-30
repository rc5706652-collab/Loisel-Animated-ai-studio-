"use strict";
(function(){
 const el=id=>document.getElementById(id);let worker=null,timer=null,busy=false,plan=null;
 const status=m=>el("director-status").textContent=m;
 function stop(){clearTimeout(timer);if(worker)worker.terminate();worker=null;busy=false;el("director-run").disabled=false;el("director-cancel").hidden=true}
 function fail(m){stop();status(m)}
 el("director-cancel").onclick=()=>fail("AI planning cancelled. No cloud fallback.");
 el("director-check").onclick=async()=>{try{const adapter=await navigator.gpu?.requestAdapter();status(adapter?"WebGPU adapter detected. Actual model inference is not yet verified.":"No WebGPU adapter available. This device cannot run this experimental director.")}catch{status("WebGPU check failed.")}};
 el("director-run").onclick=()=>{
 if(busy)return;if(!el("director-consent").checked){status("Approve the local model download first.");return}
 let input;try{input=directorInput(el("script").value,Number(el("duration").value),el("language").value)}catch(e){status(e.message);return}
 plan=null;el("director-output").textContent="";el("director-save").hidden=true;busy=true;el("director-run").disabled=true;el("director-cancel").hidden=false;
 status("Preparing local AI model…");try{worker=new Worker("/director-worker.js",{type:"module"});worker.onerror=()=>fail("Local model worker failed. No external inference attempted.");worker.onmessage=({data})=>{
 if(data.type==="progress")status("Downloading model file: "+data.percent+"%");else if(data.type==="ready"||data.type==="working")status("Local neural model is writing your storyboard…");
 else if(data.type==="error")fail("Local AI unavailable: "+data.message);
 else if(data.type==="result"){try{plan=parseDirector(data.content,input.duration);el("director-output").textContent=JSON.stringify(plan,null,2);el("director-save").hidden=false;stop();status("Neural storyboard received and structurally validated. Review the creative accuracy; no video or audio has been generated.")}catch(e){fail(e.message)}}};
 timer=setTimeout(()=>fail("Local AI timed out after 15 minutes."),900000);worker.postMessage({messages:directorMessages(input)});
 }catch(e){fail("Could not start local model: "+e.message)}
 };
 el("director-save").onclick=()=>{if(!plan)return;const url=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="loisel-storyboard.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)};
})();
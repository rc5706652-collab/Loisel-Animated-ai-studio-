import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";
env.allowLocalModels=false;
env.useBrowserCache=true;
env.backends.onnx.wasm.numThreads=1;
let pipe=null,busy=false;
self.onmessage=async ({data})=>{
 if(busy)return;busy=true;
 try{
 if(!self.navigator.gpu||!await self.navigator.gpu.requestAdapter())throw Error("WebGPU adapter unavailable.");
 if(!pipe)pipe=await pipeline("text-generation","onnx-community/Qwen2.5-0.5B-Instruct",{revision:"516c8d04add8a80c5228f32102b57953b8d421a9",dtype:"q4",device:"webgpu",progress_callback:p=>{if(p.status==="progress")self.postMessage({type:"progress",percent:Math.floor(p.progress||0)});else if(p.status==="ready")self.postMessage({type:"ready"})}});
 self.postMessage({type:"working"});
 const result=await pipe(data.messages,{max_new_tokens:850,do_sample:false,return_full_text:false});
 const generated=result?.[0]?.generated_text;
 const content=typeof generated==="string"?generated:Array.isArray(generated)?generated.at(-1)?.content:null;
 if(typeof content!=="string")throw Error("Unexpected text output.");
 self.postMessage({type:"result",content});
 }catch(e){self.postMessage({type:"error",message:String(e?.message||e).slice(0,200)})}finally{busy=false}
};
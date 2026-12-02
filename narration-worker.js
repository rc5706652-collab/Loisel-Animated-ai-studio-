import { KokoroTTS } from "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";
let tts=null,busy=false;
self.onmessage=async({data})=>{
 if(busy)return;busy=true;
 try{
  if(typeof data.text!=="string"||!data.text.trim()||data.text.length>350||!/^[\x20-\x7e\u2013\u2014\u2018-\u201d]+$/u.test(data.text))throw Error("Enter up to 350 English characters.");
  if(![.9,1,1.12].includes(data.speed))throw Error("Invalid pace.");
  if(!tts)tts=await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX",{dtype:"q8",device:"wasm",progress_callback:p=>{if(p.status==="progress")self.postMessage({type:"progress",percent:Math.round(p.progress||0)})}});
  const audio=await tts.generate(data.text,{voice:"am_michael",speed:data.speed});
  const samples=new Float32Array(audio.audio),rate=audio.sampling_rate;
  if(!samples.length||!Number.isFinite(rate)||rate<8000||rate>48000||samples.length>rate*125)throw Error("Unexpected speech output.");
  self.postMessage({type:"audio",samples,rate},[samples.buffer]);
 }catch(e){self.postMessage({type:"error",message:String(e?.message||e).slice(0,250)})}finally{busy=false}
};
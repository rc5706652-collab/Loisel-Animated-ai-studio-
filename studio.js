"use strict";
const $=id=>document.getElementById(id);
const KEY="loisel-creative-brief-v1";
function validateBrief(v){return !!v&&typeof v.script==="string"&&v.script.trim().length>0&&v.script.length<=6000&&Number.isInteger(v.duration)&&v.duration>=1&&v.duration<=119&&["Hindi","English","Kannada"].includes(v.language)}
function validateReference(file){return !!file&&["image/png","image/jpeg","image/webp"].includes(file.type)&&file.size>0&&file.size<=10*1024*1024}
function init(){
let referenceURL=null;const status=message=>$("brief-status").textContent=message;
function releaseReference(){if(referenceURL)URL.revokeObjectURL(referenceURL);referenceURL=null;$("ref-preview").hidden=true;$("ref-preview").removeAttribute("src");$("ref-status").textContent="No reference selected."}
$("motion").onclick=()=>{const disabled=document.body.classList.toggle("motion-off");$("motion").setAttribute("aria-pressed",String(disabled));$("motion").textContent=disabled?"Resume motion":"Pause motion"};
if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.body.classList.add("motion-off");$("motion").hidden=true}
$("reference").onchange=()=>{releaseReference();const file=$("reference").files[0];if(!file)return;if(!validateReference(file)){$("reference").value="";$("ref-status").textContent="Choose a PNG, JPEG or WebP file up to 10 MB.";return}referenceURL=URL.createObjectURL(file);$("ref-preview").onerror=()=>{releaseReference();$("reference").value="";$("ref-status").textContent="Unable to decode this image."};$("ref-preview").src=referenceURL;$("ref-preview").hidden=false;$("ref-status").textContent="Style reference selected. Not uploaded or saved."};
$("brief").onsubmit=e=>{e.preventDefault();const brief={script:$("script").value.trim(),duration:Number($("duration").value),language:$("language").value};if(!validateBrief(brief)){status("Enter a valid script and duration from 1 to 119 seconds.");return}try{localStorage.setItem(KEY,JSON.stringify(brief));status("Creative brief saved locally. No generation or credit deduction occurred.")}catch{status("Browser storage unavailable.")}};
$("restore").onclick=()=>{try{const brief=JSON.parse(localStorage.getItem(KEY)||"null");if(!validateBrief(brief)){status("No saved creative brief.");return}$("script").value=brief.script;$("duration").value=String(brief.duration);$("language").value=brief.language;status("Draft restored. Style reference must be selected again.")}catch{status("Could not restore draft.")}};
$("clear").onclick=()=>{try{localStorage.removeItem(KEY)}catch{status("Could not delete saved draft.");return}$("brief").reset();releaseReference();status("Draft cleared.")};
}
if(typeof document!=="undefined")init();
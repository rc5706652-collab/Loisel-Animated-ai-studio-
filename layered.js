/* Original approved heritage artwork; bounded reusable 2D scene renderer. */
const LayeredHeritage=(()=>{
 let loading=null,atlas=null;
 const palettes={original:{},blue:{'#8e4948':'#456b83','#713e42':'#354f69','#a7635e':'#7798b0','#784345':'#3b5c76','#ad6c61':'#8ba5bd','#c4a052':'#527c94','#a6564a':'#466880','#a75c50':'#466880','#a85d52':'#537e97'},green:{'#8e4948':'#59734e','#713e42':'#344d37','#a7635e':'#8d9d6a','#784345':'#4b6546','#ad6c61':'#a2ad7c','#c4a052':'#78935c','#a6564a':'#59734e','#a75c50':'#59734e','#a85d52':'#688355'},red:{'#c4a052':'#9d5650','#a6564a':'#873f40','#a75c50':'#873f40','#a85d52':'#9d5650'},ochre:{'#8e4948':'#b48749','#713e42':'#8d6034','#a7635e':'#cfac70','#784345':'#9f713e','#ad6c61':'#dfbd84','#c4a052':'#b88945','#a6564a':'#a4703d','#a75c50':'#a4703d','#a85d52':'#b88945'}};
 function recolor(svg,palette){const colors=palettes[palette]||palettes.original;return svg.replace(/#[0-9a-f]{6}\b/gi,c=>colors[c.toLowerCase()]||c);}
 const ink='#49302a',gold='#d9af63',light='#fae0a0';
 function layout(w,h,n){if(![1,2,3].includes(n))throw Error('Heritage supports one to three characters.');const wide=w>h,scale=Math.min(h*(wide?.68:.38)/480,w/(n*235+30));return {wide,scale,foot:h*(wide?.84:.80),horizon:h*(wide?.60:.64),xs:Array.from({length:n},(_,i)=>n===1?w*.5:n===2?w*(wide?.36:.28)+(wide?.28:.44)*w*i:w*.18+w*.64*i/(n-1))}}
 async function prepare(){if(atlas)return atlas;if(!loading)loading=(async()=>{const response=await fetch('/artwork.json',{cache:'force-cache'});if(!response.ok)throw Error('Heritage artwork unavailable.');const data=await response.json(),out={};
 async function decode(a,svg){const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const im=new Image();im.src=url;await im.decode();const canvas=document.createElement('canvas');canvas.width=a.w*2;canvas.height=a.h*2;canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);return {...a,im:canvas}}finally{URL.revokeObjectURL(url)}}
 // Decode serially to limit peak memory. Only allocate variants when the SVG actually changes.
 for(const [key,a] of Object.entries(data)){if(Array.isArray(a)){out[key]=a;continue}out[key]=await decode(a,a.svg);for(const color of Object.keys(palettes)){if(color==='original')continue;const svg=recolor(a.svg,color);if(svg!==a.svg)out[key+'@'+color]=await decode(a,svg)}}
 atlas=out;return out})().catch(e=>{loading=null;throw e});return loading}
 function characterKind(role){return /^(sage|hermit|priest)$/.test(role.label)?'sage':role.label==='messenger'?'messenger':role.role==='woman'?'queen':'warrior'}
 function supported(p){return !!p&&p.roles.length>=1&&p.roles.length<=3&&p.roles.every(r=>r.role==='woman'&&r.royal||r.role==='warrior'||r.role==='royal'||['sage','messenger'].includes(characterKind(r)))&&['battlefield','palace','forest','field'].includes(p.setting)}
 function castPlan(text,p,registry){
  const count={},used=new Set();
  const roles=p.roles.map((r,i)=>{
   const label=r.label,ordinal=(count[label]||0)+1;count[label]=ordinal;
   const id=label+'-'+ordinal,kind=characterKind(r),old=registry.get(id);
   const defaultColor=kind==='sage'?'ochre':kind==='messenger'?'green':i===0?'original':kind==='warrior'&&ordinal===1&&p.roles[0].role==='woman'?'original':i===1?'blue':'green';
   return {...r,id,kind,color:old?.color||defaultColor,prop:old?.prop||null};
  });
  // Costume and prop instructions are explicit subject/action clauses, not free-form design synthesis.
  const clauses=text.split(/[.!?;\n]+/);
  for(const clause of clauses){
   const m=clause.match(/\b(?:(first|second|third)\s+)?(queen|princess|king|prince|warrior|soldier|sage|hermit|priest|messenger)\s+(?:wears?|wearing|dressed in|carries|carrying|holds?|holding)\s+([^.!?;]+)/i);
   if(!m)continue;
   const ordinal=m[1]?['first','second','third'].indexOf(m[1].toLowerCase()):0;
   const candidates=roles.filter(r=>r.label===m[2].toLowerCase());const r=candidates[ordinal];if(!r)continue;
   const color=m[3].match(/\b(blue|green|red|ochre|maroon|golden)\b/i);
   if(color&&/\b(?:wears?|wearing|dressed in)\b/i.test(m[0]))r.color=/maroon|golden/i.test(color[1])?'original':color[1].toLowerCase();
   const prop=m[3].match(/\b(scroll|staff|walking stick|lantern)\b/i);
   if(prop&&/\b(?:carries|carrying|holds?|holding)\b/i.test(m[0]))r.prop=prop[1].toLowerCase()==='walking stick'?'staff':prop[1].toLowerCase();
  }
  for(const r of roles){registry.set(r.id,{color:r.color,prop:r.prop});used.add(r.id)}
  return roles;
 }
 /* A bounded, deterministic action timeline for the approved royal rigs. */
 function motionPlan(text,p){
  const rules=[["jump",/\b(?:jump(?:s|ed|ing)?|leap(?:s|ed|ing)?|leapt)(?:\s+(?:forward|upward|up|backward|backwards|back))?\b/gi],["run",/\b(?:run(?:s|ning)?|ran|sprint(?:s|ed|ing)?|rush(?:es|ed|ing)?|dash(?:es|ed|ing)?)(?:\s+(?:forward|closer))?\b/gi],["lunge",/\b(?:lung(?:e|es|ed|ing))(?:\s+forward)?\b/gi],["dodge",/\b(?:dodg(?:e|es|ed|ing)|sidestep(?:s|ped|ping)?)(?:\s+(?:backwards?|away|back))?\b/gi],["retreat",/\b(?:step(?:s|ped|ping)?\s+(?:back(?:ward[s]?)?|away)|retreat(?:s|ed|ing)?|recoil(?:s|ed|ing)?)\b/gi],["advance",/\b(?:step(?:s|ped|ping)?\s+(?:forward|closer)|approach(?:es|ed|ing)?|walk(?:s|ed|ing)?(?:\s+forward)?|advanc(?:e|es|ed|ing))\b/gi],["bow",/\b(?:bow(?:s|ed|ing)?|nod(?:s|ded|ding)?|lower(?:s|ed|ing)?\s+(?:(?:his|her|their|the)\s+)?head)\b/gi],["guard",/\b(?:defensive\s+(?:pose|stance)|block(?:s|ed|ing)?|guard(?:s|ed|ing)?|defend(?:s|ed|ing)?)\b/gi],["raise",/\b(?:rais(?:e|es|ed|ing)|lift(?:s|ed|ing)?)\s+(?:(?:his|her|their|the)\s+)?(?:(?:right|left)\s+)?(?:hand|arm)s?\b/gi],["point",/\b(?:point(?:s|ed|ing)?|gestur(?:e|es|ed|ing)|speak(?:s|ing)?|talk(?:s|ed|ing)?|bless(?:es|ed|ing)?|curs(?:e|es|ed|ing))\b/gi],["react",/\b(?:react(?:s|ed|ing)?|startl(?:e|es|ed|ing)|flinch(?:es|ed|ing)?)\b/gi]];
  const matches=[];
  for(const [kind,re] of rules)for(const m of text.matchAll(re))matches.push({kind,at:m.index,len:m[0].length,dir:/\bback(?:ward[s]?)?\b/i.test(m[0])?-1:/\b(?:up|upward)\b/i.test(m[0])?0:1});
  matches.sort((a,b)=>a.at-b.at||b.len-a.len);
  const filtered=matches.filter((m,i)=>!i||m.at>=matches[i-1].at+matches[i-1].len).slice(0,8);
  const subject=/\b(queen|princess|woman|king|prince|warrior|soldier|sage|hermit|priest|messenger|she|he|both|they|two warriors)\b/gi;
  const resolve=(value,last)=>{
   const s=value.toLowerCase();
   if(s==="both"||s==="they"||s==="two warriors")return p.roles.map((_,i)=>i);
   if(s==="she"||s==="he"){const wanted=s==="she"?r=>r.role==="woman":r=>r.role!=="woman";return last.length===1&&wanted(p.roles[last[0]])?last:[Math.max(0,p.roles.findIndex(wanted))]}
   const exact=p.roles.findIndex(r=>r.label===s);
   if(exact>=0)return [exact];
   const i=p.roles.findIndex(r=>/queen|princess|woman/.test(s)?r.role==="woman":/king|prince/.test(s)?r.role==="royal":r.role==="warrior");
   return i<0?last:[i];
  };
  let last=[0],previousEnd=0;const events=[];
  for(const m of filtered){
   const before=text.slice(previousEnd,m.at);const boundary=Math.max(before.lastIndexOf("."),before.lastIndexOf(";"),before.lastIndexOf("\n"));
   const clause=before.slice(boundary+1),subjects=[...clause.matchAll(subject)];
   if(subjects.length)last=resolve(subjects.at(-1)[0],last);
   // A subject followed by "and" and another role can specify both.
   if(subjects.length>=2&&/\band\b/i.test(clause.slice(subjects[0].index,subjects[1].index))&&!/\b(?:while|then|after|before)\b/i.test(clause))last=[...new Set(subjects.flatMap(s=>resolve(s[0],last)))];
   events.push({kind:m.kind,dir:m.dir,actors:[...last],overlap:/\b(?:while|as|simultaneously)\b/i.test(clause)&&events.length>0});
   previousEnd=m.at+m.len;
  }
  if(!events.length&&p.gesture)events.push({kind:"point",actors:[0],overlap:false});
  const groups=[];for(const event of events){if(event.overlap&&groups.length)groups.at(-1).push(event);else groups.push([event])}
  return groups.flatMap((group,i)=>group.map(e=>({kind:e.kind,dir:e.dir??1,actors:e.actors,start:.06+.88*i/groups.length,end:.06+.88*(i+1)/groups.length})));
 }
 function duelPlan(text,p){
  if(!/\b(?:fight(?:s|ing)?|duel(?:s|ing)?|spar(?:s|ring)?|attack(?:s|ing)?|strike(?:s|ing)?|clash(?:es|ing)?)\b/i.test(text))return null;
  if(p.roles.length!==2||!p.roles.every(r=>r.role==="warrior"||r.role==="royal"))throw Error("The current duel mode supports exactly two royal warriors or kings.");
  if(/\b(?:swords?|shields?|spears?|bows?|arrows?|knives|axes|weapons?|daggers?)\b/i.test(text))throw Error("Weapon artwork is not supported in this version. Try an unarmed sparring scene.");
  return {kind:"sparring",fast:/\b(?:fast|faster|quick|quickly|rapid|rapidly|intense|heavy|energetic)\b/i.test(text),beats:[{name:"approach",start:0,end:.25},{name:"first_exchange",start:.25,end:.48},{name:"reset",start:.48,end:.56},{name:"counter_exchange",start:.56,end:.79},{name:"separate",start:.79,end:1}]};
 }
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 function duelPose(i,t,duration,fast=false){
  const q=clamp(t/Math.max(.01,duration)),face=i===0?1:-1;
  const local=(a,b)=>clamp((q-a)/(b-a));
  const pulse=(a,b)=>Math.sin(Math.PI*local(a,b))**2;
  const first=fast?pulse(.29,.44):pulse(.25,.48),second=fast?pulse(.60,.75):pulse(.56,.79);
  const attack=i===0?first:second,block=i===0?second:first;
  const approach=ease(local(0,.25)),separate=ease(local(.79,1));
  const travel=.52*approach*(1-separate)+.10*attack-.04*block;
  const step=Math.sin(4*Math.PI*local(0,.25))*pulse(0,.25)-Math.sin(4*Math.PI*local(.79,1))*pulse(.79,1);
  return {q,face,travel:0,g:attack*.94,walk:clamp(step+.35*attack-.25*block,-1,1),tilt:attack*-5+block*8,lean:attack*(fast?13:7)-block*(fast?10:6),guard:block,point:attack*.25,bob:Math.abs(step)*(fast?9:4),duelTravel:travel,attack,block,energy:fast?Math.max(attack,block):0,legSwing:fast?.55:.38};
 }
 function duelPositions(L,w,poses){
  const mid=(L.xs[0]+L.xs[1])/2,baseGap=L.xs[1]-L.xs[0];
  const minimum=Math.min(baseGap,155*L.scale);
  return poses.map((m,i)=>mid+(i===0?-1:1)*(baseGap/2-(baseGap-minimum)*clamp(m.duelTravel/.62)/2));
 }
 function pose(p,i,t,duration){
  if(p.duel)return duelPose(i,t,duration,p.duel.fast);
  const q=clamp(t/Math.max(.01,duration)),face=i===0?1:-1;
  if(!p.motion){const g=p.gesture?Math.sin(Math.PI*q)**2*(i===0?1:.38):0,walk=p.walking?Math.sin(t*5.5+i*.7)*Math.min(1,Math.max(0,(1-q)*6)):0;return {g,walk,q,tilt:g*(i===0?-3:3),face,travel:p.walking?.035*(q-1):0,lean:0,guard:0,point:0,bob:0}}
  let g=0,walk=0,tilt=0,travel=0,lean=0,guard=0,point=0,bob=0,energy=0,legSwing=.38,air=0,crouch=0,landing=0,tuck=0;
  for(const e of p.motion){
   if(!e.actors.includes(i))continue;
   const z=clamp((q-e.start)/Math.max(.001,e.end-e.start)),active=q>=e.start&&q<=e.end;
   const envelope=active?Math.sin(Math.PI*z)**2:0;
   if(e.kind==="jump"){
    // Anticipation, a ballistic-shaped arc, and a short landing/recovery.
    const seconds=Math.max(.01,(e.end-e.start)*duration),burst=Math.min(seconds,1.35);
    const elapsed=(q-e.start)*duration,offset=(seconds-burst)*.18;
    const k=clamp((elapsed-offset)/Math.max(.01,burst));
    const prep=clamp(k/.20),flight=clamp((k-.20)/.56),recover=clamp((k-.76)/.24);
    const lift=k>.20&&k<.76?4*flight*(1-flight):0;
    const pre=k<.20?Math.sin(Math.PI*prep):0;
    const land=k>=.76?Math.sin(Math.PI*recover):0;
    travel+=(e.dir??1)*.085*ease(flight);
    air=Math.max(air,96*lift);crouch=Math.max(crouch,12*pre+15*land);
    tuck=Math.max(tuck,lift);landing=Math.max(landing,land);
    energy=Math.max(energy,lift*.8+land*.9);
    walk+=.55*lift*(e.dir===-1?-1:1);legSwing=Math.max(legSwing,.38+.22*lift);
    g=Math.max(g,.62*lift);lean+=8*lift*(e.dir??1)-3*land;
    tilt-=5*lift;guard=Math.max(guard,.35*land);
   }else if(["run","lunge","dodge"].includes(e.kind)){
    const seconds=Math.max(.01,(e.end-e.start)*duration),burst=Math.min(seconds,e.kind==="run"?1.6:.62);
    const offset=(seconds-burst)*.22,elapsed=(q-e.start)*duration;
    const k=clamp((elapsed-offset)/Math.max(.01,burst)),moving=elapsed>=offset&&elapsed<=offset+burst;
    const a=moving?Math.sin(Math.PI*k)**2:0,dir=e.kind==="dodge"?-1:1;
    const distance=e.kind==="run"?.10:e.kind==="lunge"?.075:.07;
    travel+=dir*distance*ease(k);
    if(moving){
     energy=Math.max(energy,a);
     if(e.kind==="run"){const stride=Math.sin(k*Math.PI*2*Math.max(1,Math.round(burst*3)));walk+=stride*Math.sin(Math.PI*k);legSwing=.38+.32*a;bob+=12*Math.abs(stride)*a;lean+=12*a;tilt-=5*a;}
     else if(e.kind==="lunge"){walk+=.85*a;legSwing=.38+.26*a;g=Math.max(g,.83*a);lean+=15*a;tilt-=5*a;bob+=4*a;}
     else{walk-=.75*a;legSwing=.38+.22*a;guard=Math.max(guard,.85*a);lean-=12*a;tilt-=8*a;bob+=5*a;}
    }
   }else if(e.kind==="advance"||e.kind==="retreat"){
    const dir=e.kind==="advance"?1:-1;
    travel+=dir*.055*ease(z);
    if(active){walk+=dir*Math.sin(z*Math.PI*4)*Math.sin(Math.PI*z);bob+=Math.abs(Math.sin(z*Math.PI*4))*envelope*5;lean+=dir*2.5*envelope;}
   }else if(e.kind==="raise"){g=Math.max(g,envelope);tilt+=-3*envelope;lean+=1.8*envelope}
   else if(e.kind==="point"){point=Math.max(point,envelope);g=Math.max(g,.62*envelope);tilt+=2*envelope}
   else if(e.kind==="bow"){tilt+=20*envelope;lean+=6*envelope;g=Math.max(g,.12*envelope)}
   else if(e.kind==="guard"){guard=Math.max(guard,envelope);g=Math.max(g,.65*envelope);lean-=4*envelope;tilt-=4*envelope}
   else if(e.kind==="react"){tilt-=10*envelope;lean-=5*envelope;guard=Math.max(guard,.45*envelope)}
  }
  return {g:clamp(g),walk:clamp(walk,-1,1),q,tilt:clamp(tilt,-14,24),face,travel:clamp(travel,p.roles.length===3?-.055:-.115,p.roles.length===3?.055:.115),lean:clamp(lean,-13,16),guard:clamp(guard),point:clamp(point),bob:Math.min(14,bob),energy,legSwing,air,crouch,landing,tuck};
 }
 // Bounded secondary dynamics driven by delayed primary poses, not a mutable simulation.
 function secondary(p,i,t,duration){
  const now=pose(p,i,t,duration),past=dt=>pose(p,i,clamp(t-dt,0,duration),duration);
  const a=past(.10),b=past(.23),c=past(.40),d=past(.64);
  const power=m=>m.energy||Math.max(Math.abs(m.walk)*.22,m.g*.12);
  const wind=p.physics?.wind??.22;
  const idle=wind*Math.sin(t*2.2+i*.9),flutter=Math.sin(t*8.6+i*1.8);
  const speed=clamp((now.travel-a.travel)*35,-1,1);
  const trailing=clamp(.18*speed+.40*(a.lean||0)/16+.28*(b.lean||0)/16+.14*(c.lean||0)/16,-1,1);
  const lag=clamp(.5*power(a)+.3*power(b)+.15*power(c)+.05*power(d),0,1);
  const hit=m=>Math.max(m.landing||0,m.block||0);
  const settle=clamp(.48*hit(a)+.34*hit(b)-.18*hit(c)+.08*hit(d),-.25,1);
  const lift=clamp(((a.air||0)*.55+(b.air||0)*.45)/96);
  const cloth=clamp(-39*trailing-15*lag+8*idle+5*lag*flutter,-65,25);
  const hem=clamp(-55*trailing-20*lag+12*idle+8*lag*flutter,-85,35);
  const hair=clamp(-15*trailing+6*idle+4*lag*Math.sin(t*7),-24,14);
  const beard=clamp(-8*trailing+3*idle+3*settle,-13,10);
  const recoil=clamp(-3.2*settle+1.8*(b.lean-now.lean)/16,-5,4);
  return {cloth,hem,hair,beard,lift,settle,recoil,shoulder:clamp((a.g-now.g)*7+(a.walk-now.walk)*3,-8,8),head:clamp((b.tilt-now.tilt)*.18+recoil*.45,-6,6),lag};
 }
 function physicsPlan(text){return {wind:/\b(?:strong wind|windy|gusts?|stormy|flowing wind)\b/i.test(text)?.72:/\b(?:no wind|still air)\b/i.test(text)?0:.22};}
 // Deterministic camera: time-based, independent of frame rate or render order.
 function cameraPlan(text,p){
  const close=/\b(?:close[- ]?up|close shot)\b/i.test(text),out=/\b(?:zoom[- ]out|pull[- ]back)\b/i.test(text),inside=/\b(?:zoom[- ]in|push[- ]in)\b/i.test(text);
  const track=/\b(?:camera track(?:s|ing)?|tracking shot|camera follows?|smooth pan|follow shot)\b/i.test(text)||p.motion.some(e=>["run","jump"].includes(e.kind));
  const targetText=text.match(/\b(?:close[- ]?up (?:of|on)|camera (?:follows?|tracks?)|focus on)\s+(?:the\s+)?(?:(first|second|third)\s+)?(queen|princess|king|prince|warrior|soldier|messenger|sage|hermit|priest)\b/i);
  let target=targetText?p.roles.map((r,i)=>({r,i})).filter(v=>v.r.label===targetText[2].toLowerCase())[['first','second','third'].indexOf((targetText[1]||'first').toLowerCase())]?.i:undefined;
  if(target===undefined)target=p.motion.find(e=>["run","jump"].includes(e.kind))?.actors[0]??p.motion.find(e=>["raise","bow","react"].includes(e.kind))?.actors[0]??0;
  const wide=/\b(?:static camera|wide shot|locked camera)\b/i.test(text)&&!close&&!inside&&!out&&!track;
  const shake=!/\b(?:no (?:camera )?shake|steady camera|static camera|locked camera)\b/i.test(text)&&(!!p.duel||p.motion.some(e=>e.kind==="jump"));
  return {close,out,inside,track,target,wide,shake};
 }
 function cameraAt(p,L,w,h,t,duration){
  const c=p.camera||{wide:true},q=clamp(t/Math.max(.01,duration));
  const sample=time=>{const poses=p.roles.map((_,i)=>pose(p,i,clamp(time,0,duration),duration));return {poses,xs:p.duel?duelPositions(L,w,poses):poses.map((m,i)=>L.xs[i]+m.face*w*m.travel)}};
  const current=sample(t),i=clamp(c.target||0,0,p.roles.length-1);
  // Symmetric temporal smoothing avoids lag, frame-dependent state and discontinuities.
  let tx=0,ty=0;for(const [dt,weight] of [[-.12,.2],[0,.6],[.12,.2]]){const s=sample(t+dt);tx+=s.xs[i]*weight;ty+=(L.foot-((s.poses[i].air||0)+330)*L.scale)*weight;}
  const motion=c.track?1:0,progress=ease(q),closeMix=c.close?ease(q/.32):0;
  let zoom=c.wide?1:1.025;
  if(c.track)zoom=Math.max(zoom,1.14);
  if(c.inside)zoom=Math.max(zoom,1.03+.30*progress);
  if(c.out)zoom=1.32-.30*progress;
  if(c.close){const subjectHeight=480*L.scale;const desired=clamp(h/Math.max(1,subjectHeight*.55),1.65,3.8);zoom=zoom+(desired-zoom)*closeMix}
  let focusX=w/2+(tx-w/2)*Math.max(motion*.82,closeMix),focusY=h*.56;
  focusY+=(ty+h*.08-focusY)*Math.max(motion*.28,closeMix);
  let impact=0;
  if(c.shake){
   for(const e of p.motion){if(e.kind!=="jump")continue;const seconds=(e.end-e.start)*duration,burst=Math.min(seconds,1.35),hit=e.start*duration+(seconds-burst)*.18+burst*.76;const dt=t-hit;if(dt>=0&&dt<.28)impact=Math.max(impact,Math.sin(Math.PI*dt/.28)**2)}
   if(p.duel){for(const peak of [.365,.675]){const dt=t-duration*peak;if(dt>=0&&dt<.23)impact=Math.max(impact,Math.sin(Math.PI*dt/.23)**2)}}
  }
  // Fit the viewport within the painted world; shake uses available overscan only.
  zoom=Math.max(zoom,1+impact*.025);
  const mx=w/(2*zoom),my=h/(2*zoom),amp=Math.min(w,h)*.005*impact;
  focusX=clamp(focusX+Math.sin(t*83)*amp,mx,w-mx);
  focusY=clamp(focusY+Math.cos(t*67)*amp*.65,my,h-my);
  return {zoom,x:focusX,y:focusY,impact,target:i};
 }
 function draw(ctx,w,h,b,t){if(!atlas)throw Error('Artwork not loaded.');const p=b.puppet,L=layout(w,h,p.roles.length),{wide,scale,foot,horizon,xs}=L,u=Math.min(w,h),q=Math.min(1,t/Math.max(.01,b.duration));
 const rnd=i=>{let z=Math.imul((i+1)^(b.seed||144),1597334677);z=Math.imul(z^(z>>>16),73244475);return ((z^(z>>>15))>>>0)/4294967296};
 function path(d,f,s=null,l=1){const a=new Path2D(d);if(f){ctx.fillStyle=f;ctx.fill(a)}if(s){ctx.strokeStyle=s;ctx.lineWidth=l;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(a)}}
 function ell(x,y,rx,ry,f,s=null,l=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fillStyle=f;ctx.fill();if(s){ctx.strokeStyle=s;ctx.lineWidth=l;ctx.stroke()}}
 function line(x,y,X,Y,c=gold,l=1){path("M"+x+" "+y+"L"+X+" "+Y,null,c,l)}
 function grad(y,Y,colors){const g=ctx.createLinearGradient(0,y,0,Y);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
 ctx.fillStyle=grad(0,h,b.lighting==='night'?['#25242e','#594345','#a87b58']:['#34282b','#8c5143','#e1ab66']);ctx.fillRect(0,0,w,h);
 ctx.save();const camera=cameraAt(p,L,w,h,t,b.duration);ctx.translate(w/2,h/2);ctx.scale(camera.zoom,camera.zoom);ctx.translate(-camera.x,-camera.y);
 for(let l=0;l<3;l++){const base=h*(.30+l*.105),step=w/7;let d="M"+(-w*.2)+" "+(h*1.2)+"V"+base;for(let j=-1;j<9;j++)d+=" Q"+((j+.5)*step)+" "+(base-h*(.025+.018*Math.sin(j*2+l)))+" "+((j+1)*step)+" "+(base+h*.012*Math.sin(j*1.8+l));path(d+"L"+(w*1.2)+" "+(h*1.2)+"Z",['#49332f','#6d4639','#8e5f45'][l]);line(-w*.1,base+h*.045,w*1.1,base+h*.045,'#d0a16b',1)}
 if(p.setting==='battlefield'||p.setting==='palace'){const n=wide?17:10;for(let i=0;i<n;i++){const x=i*w/(n-1),bw=w*.025,by=horizon-h*(.035+.07*rnd(i));path("M"+(x-bw)+" "+horizon+"V"+(by+bw)+"H"+(x-bw*.5)+"V"+by+"L"+x+" "+(by-bw*.9)+"L"+(x+bw*.5)+" "+by+"V"+(by+bw)+"H"+(x+bw)+"V"+horizon+"Z",'#493532')}}
 if(p.setting==='forest'){for(let i=0;i<9;i++){const x=i*w/8,s=u*(.12+.08*rnd(i));path("M"+(x-s*.08)+" "+(horizon+15)+"Q"+(x+s*.02)+" "+(horizon-s)+" "+(x-s*.1)+" "+(horizon-s*2)+"L"+(x+s*.1)+" "+(horizon-s*2)+"L"+(x+s*.10)+" "+(horizon+15)+"Z",'#4d3a31');ell(x,horizon-s*1.8,s*.8,s*.6,'#605843')}}
 ctx.fillStyle=grad(horizon,h,['#9b7151','#634538','#36282a']);ctx.fillRect(-w*.2,horizon,w*1.4,h*1.3-horizon);
 for(let i=0;i<11;i++){const y=horizon+(h-horizon)*(i/10)**1.6;line(-w*.1,y,w*1.1,y+h*.008,'#b28b6033',1.1)}
 function wheel(x,y,r,flat=1){ctx.save();ctx.translate(x,y);ctx.scale(1,flat);ell(0,0,r,r,'#5d4133',gold,3);ell(0,0,r*.86,r*.86,'#70503c','#bd965d',1.5);for(let j=0;j<14;j++){const z=j*Math.PI/7;line(0,0,r*.85*Math.cos(z),r*.85*Math.sin(z),gold,1.3);ell(r*.93*Math.cos(z),r*.93*Math.sin(z),1.6,1.6,light)}ell(0,0,r*.12,r*.12,gold,ink);ctx.restore()}
 if(p.setting==='battlefield'){for(const x of [w*.12,w*.84]){ctx.save();ctx.translate(x,horizon+28);ctx.scale(scale*.85,scale*.85);line(0,0,0,-155,ink,3);ell(0,-155,3,3,gold);path("M1 -151Q35 "+(-162+Math.sin(t*3)*8)+" 72 -140Q38 "+(-142+Math.sin(t*3)*7)+" 1 -132Z",'#827d64',ink,.8);ctx.restore()}
 ctx.save();ctx.translate(w*(wide?.77:.79),foot-h*.055);ctx.scale(scale*.82,scale*.82);ctx.rotate(-.14);wheel(-35,0,51);path('M-81 -95L91 -107L90 -30L-75 -25Z','#8a5940',ink,3);path('M-71 -84L80 -95L80 -40L-68 -35Z','#5f3f33',gold,3);for(const x of [-30,41]){for(let k=0;k<8;k++)ell(x+13*Math.cos(k*Math.PI/4),-65+13*Math.sin(k*Math.PI/4),1.5,1.5,light);ell(x,-65,4,4,gold)}wheel(117,18,43,.35);ctx.restore()}
 if(p.fire){for(const x of [w*.06,w*.94]){ctx.save();ctx.translate(x,foot-h*.09);ctx.scale(scale*.9,scale*.9);const glow=ctx.createRadialGradient(0,-20,2,0,-20,105);glow.addColorStop(0,'#ffda8266');glow.addColorStop(1,'#ffbf6300');ell(0,-14,90,110,glow);path('M-40 0H40L30 15H-30Z','#8c6c48',ink,2);ell(0,0,40,6,'#47312a',gold,1.2);for(let i=0;i<6;i++){const dx=(i-2.5)*11,height=36+18*(1+Math.sin(t*5+i));path("M"+(dx-7)+" -1Q"+(dx-17)+" "+(-height*.4)+" "+(dx+3*Math.sin(t*4+i))+" "+(-height)+"Q"+(dx+17)+" "+(-height*.45)+" "+(dx+8)+" -1Z",i%2?'#e6a85a':'#f8d58b')}ctx.restore()}}
 for(let i=0;i<30;i++){const x=rnd(i+100)*w,y=foot+rnd(i+170)*(h-foot)*.92;line(x,y,x+5*scale,y-14*scale,'#c9aa7a',1.2);line(x,y,x-6*scale,y-9*scale,'#c9aa7a',1.1)}
 function sprite(name,color='original'){const a=atlas[name+'@'+color]||atlas[name];if(!a)throw Error('Artwork layer unavailable.');ctx.drawImage(a.im,a.x,a.y,a.w,a.h)}
 function supportingHead(kind,color,s){
  const skin='#c3a16e',hair='#433630';
  path('M-19 13L-18 43Q0 48 11 38L8 13Z',skin,ink,1.5);
  path('M-25 -27Q-27 -52 -2 -56Q24 -56 29 -35L30 -20L42 -8Q45 -5 34 -1L31 5L35 9L30 14Q33 24 17 26L-6 23L-21 12Q-29 -2 -25 -27Z',skin,ink,1.7);
  path('M-20 -36Q-29 -58 -8 -64Q17 -68 31 -45L22 -38L10 -41L0 -30L-2 12L-22 28L-29 15Z',hair,ink,1.2);
  ell(-5,-3,8,10,skin,ink,1);path('M12 -24Q22 -29 29 -24',null,ink,1.7);path('M11 -20Q21 -25 29 -20Q20 -15 11 -20Z','#eee0c0',ink,1);ell(23,-20,2,2.5,ink);
  if(kind==='sage'){
   const z=s.beard;path('M-10 10Q4 13 15 6L30 9Q'+(33+z*.4)+' 36 '+(12+z)+' 57Q'+(-10+z*.7)+' 50 -16 29Z','#bfb8a5',ink,1.3);path('M-4 19Q'+(9+z*.4)+' 34 '+(12+z*.85)+' 48M7 17Q'+(16+z*.4)+' 30 '+(19+z*.7)+' 38',null,'#877e70',1.1);
   ell(-6,-67,16,15,hair,ink,1.4);path('M-16 -70Q-6 -77 6 -69M-16 -65Q-6 -72 8 -64',null,'#948172',1.2);line(25,-33,25,-26,'#ead6aa',2.8);
  }else{
   const fabric={blue:'#527c94',green:'#78935c',red:'#9d5650',ochre:'#b88945'}[color]||'#78935c';
   path('M-29 -42Q-36 -70 -8 -78Q23 -85 34 -58L28 -39Q4 -48 -29 -42Z',fabric,ink,1.6);
   path('M-26 -58Q0 -80 26 -59M-28 -48Q0 -67 30 -48',null,gold,2.5);ell(6,-56,4,5,gold,ink,1);
   path('M-31 -48Q'+(-40+s.hair*.6)+' -37 '+(-43+s.hair)+' -27L'+(-32+s.hair)+' -20Q-29 -35 -24 -46Z',fabric,ink,1.1);ell(-5,9,3,4,gold,ink,.8);
  }
 }
 // Original additional vector attachments. Anchors stay on shoulder/head; tips lag.
 function flowingCloth(kind,color,s){
  const queen=kind==='queen',sage=kind==='sage',colors={original:'#a85d52',blue:'#527c94',green:'#78935c',red:'#9d5650',ochre:'#b88945'};
  const fabric=queen?'#e6cf9c':colors[color]||colors.original;
  const anchorX=queen?-30:-29,anchorY=queen?-325:-264,base=queen?206:sage?163:130;
  const x=anchorX+s.cloth,y=anchorY+base-35*s.lift;
  const tip=x+s.hem*.46,tipY=y+15-14*s.lag;
  path('M'+anchorX+' '+anchorY+'Q'+(anchorX-25+s.cloth*.24)+' '+(anchorY+55)+' '+(x-23)+' '+(y-22)+'Q'+(tip-8)+' '+(tipY-6)+' '+tip+' '+tipY+'L'+(tip+23)+' '+(tipY-9)+'Q'+(x+11)+' '+(y-53)+' '+(anchorX+12)+' '+(anchorY+9)+'Z',fabric,ink,1.5);
  path('M'+(anchorX-2)+' '+(anchorY+9)+'Q'+(anchorX-16+s.cloth*.28)+' '+(anchorY+64)+' '+(tip+5)+' '+(tipY-5),null,gold,2);
  path('M'+(anchorX+6)+' '+(anchorY+15)+'Q'+(anchorX+1+s.cloth*.42)+' '+(anchorY+77)+' '+(tip+14)+' '+(tipY-9),null,queen?'#b29b72':'#e2bc7c',1);
 }
 function hairTail(kind,s){
  if(kind!=='queen'&&kind!=='sage')return;
  const z=s.hair,sy=kind==='queen'?-25:-37,length=kind==='queen'?85:50;
  path('M-21 '+sy+'Q'+(-35+z*.35)+' '+(sy+22)+' '+(-25+z)+' '+(sy+length)+'Q'+(-12+z)+' '+(sy+length-6)+' -11 '+(sy+10)+'Z','#433630',ink,1.1);
  path('M-23 '+(sy+8)+'Q'+(-27+z*.5)+' '+(sy+35)+' '+(-21+z)+' '+(sy+length-7),null,'#80664c',.9);
 }
 function heldProp(kind){
  // Props use the forearm/hand transform, so they follow the grip.
  ctx.save();ctx.translate(2,58);
  if(kind==='scroll'){ctx.rotate(-.6);path('M-12 -25Q-15 -30 -9 -33L12 -33Q17 -30 13 -24L13 24Q17 30 11 32H-10Q-15 29 -12 24Z','#e5cb91',ink,1.5);ell(0,-28,12,5,'#b78c57',ink,1);ell(0,28,12,4,'#b78c57',ink,1);line(-12,2,12,2,'#92564b',4)}
  else if(kind==='staff'){path('M-3 -142L4 -142L4 135L-3 135Z','#8c6745',ink,1.3);ell(.5,-143,7,8,gold,ink,1);line(-1,-127,-1,125,'#d2a776',1.4)}
  else if(kind==='lantern'){path('M-10 0Q-10 -16 0 -16Q10 -16 10 0',null,ink,2);path('M-13 0H13L17 10H-17Z',gold,ink,1.4);path('M-12 10H12L14 37H-14Z','#edbb65',ink,1.5);line(0,10,0,37,ink,1.3);path('M-16 37H16L12 43H-12Z',gold,ink,1.4)}
  ctx.restore();
 }
 const poses=p.roles.map((_,i)=>pose(p,i,t,b.duration));const positions=p.duel?duelPositions(L,w,poses):poses.map((m,i)=>xs[i]+m.face*w*m.travel);
 for(let i=0;i<p.roles.length;i++){const role=p.roles[i],kind=role.kind||characterKind(role),key=kind==='queen'?'queen':'warrior',color=role.color||'original',m=poses[i];const s=secondary(p,i,t,b.duration);const x=positions[i];const air=m.air||0,crouch=m.crouch||0;ctx.save();ctx.globalAlpha=1-.38*Math.min(1,air/96);ell(x,foot+5,(64-14*Math.min(1,air/96))*scale,8*scale,'#36252277');ctx.restore();ctx.save();ctx.translate(x,foot-(Math.abs(m.walk)*4+m.bob+air-crouch)*scale);ctx.scale(scale*m.face,scale);ctx.translate(0,-94);ctx.rotate((m.lean+s.recoil)*Math.PI/180);ctx.translate(0,94);flowingCloth(kind,color,s);
 for(const layer of atlas[key+'_layers']){if(layer.startsWith('arm')){const front=layer==='arm1',queen=key==='queen',sx=queen?(front?28:-23):(front?34:-29),sy=queen?-280:-281;ctx.save();ctx.translate(sx,sy);ctx.rotate((s.shoulder*(front?1:-.45)+(front?(p.duel?-15-82*m.attack-42*m.block:-9-(queen?74:68)*m.g-12*m.point+(10+22*(m.energy||0))*m.walk):14-(8+22*(m.energy||0))*m.walk-46*m.guard))*Math.PI/180);sprite(key+'_upper',color);ctx.translate(0,55);ctx.rotate((front?(p.duel?-32+27*m.attack-50*m.block:-12-30*m.g+15*m.point-32*m.guard):-7-45*m.guard)*Math.PI/180);sprite(key+'_fore',color);if(front&&role.prop&&!p.duel)heldProp(role.prop);ctx.restore()}else if(layer==='head'){ctx.save();ctx.translate(0,-330);ctx.rotate((m.tilt+s.head)*Math.PI/180);hairTail(kind,s);if(kind==='sage'||kind==='messenger')supportingHead(kind,color,s);else sprite(key==='queen'&&!p.blindfold?'queen_head_visible':key+'_head',color);ctx.restore()}else if(layer.startsWith('leg')){const side=layer==='leg0'?-1:1;ctx.save();ctx.translate(side*20,-132);ctx.rotate(side*(-.09+(m.legSwing||.38)*m.walk+(m.tuck||0)*.24+(m.crouch||0)*.012));sprite('warrior_leg',color);ctx.restore()}else sprite(layer,color)}ctx.restore()}
 for(let i=0;i<poses.length;i++){const m=poses[i],power=(m.air||0)>5?0:Math.max(m.energy||0,m.landing||0);if(power>.15){for(let k=0;k<9;k++){const dx=(8+k*7)*scale*power,dy=(3+(k%3)*4)*scale*power;ell(positions[i]-m.face*dx,foot-dy,Math.max(.5,(5-k*.35)*scale*power),Math.max(.5,2*scale*power),"#e5c49a66")}}}
 if(p.duel){const intensity=Math.max(...poses.map(m=>m.attack||0));if(intensity>.4){const x=(positions[0]+positions[1])/2,y=foot-25*scale;for(let k=0;k<8;k++){const a=k*Math.PI/7;ell(x+Math.cos(a)*intensity*36*scale,y-Math.sin(a)*intensity*18*scale,Math.max(.5,3*scale),Math.max(.5,1.5*scale),'#d9b78c66')}}}
 for(let i=0;i<48;i++){const x=rnd(i+300)*w+5*Math.sin(t+i),y=h*((rnd(i+400)-t*.018+4)%1),r=(.7+1.5*rnd(i+500))*Math.max(1,scale);ell(x,y,r,r*.85,'#f5dfad99')}
 ctx.restore();const v=ctx.createRadialGradient(w*.5,h*.56,u*.28,w*.5,h*.56,Math.max(w,h)*.7);v.addColorStop(0,'#1f172100');v.addColorStop(1,'#20171f77');ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
 }
 return {prepare,supported,draw,layout,pose,motionPlan,duelPlan,duelPositions,castPlan,recolor,cameraPlan,cameraAt,secondary,physicsPlan};
})();

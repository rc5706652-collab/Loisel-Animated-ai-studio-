/* Shared deterministic action timeline; visual rigs remain separate. */
const ActionCore=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 function sequence(events,{margin=0,weighted=false}={}){
  if(!Array.isArray(events)||events.length>32||!Number.isFinite(margin)||margin<0||margin>=.5)throw Error("Invalid action timeline.");
  const groups=[];
  for(const event of events){
   if(!event||typeof event.kind!=="string"||!event.kind||!Array.isArray(event.actors)||!event.actors.length||event.actors.some(i=>!Number.isInteger(i)||i<0))throw Error("Invalid action event.");
   const weight=event.weight??1;if(!Number.isFinite(weight)||weight<=0)throw Error("Invalid action weight.");
   const e={...event,actors:[...event.actors],weight};
   if(e.overlap&&groups.length)groups.at(-1).push(e);else groups.push([e]);
  }
  const weights=groups.map(g=>weighted?Math.max(...g.map(e=>e.weight)):1),total=weights.reduce((a,b)=>a+b,0);let offset=0;
  return groups.flatMap((g,i)=>{const start=margin+(1-2*margin)*offset/total;offset+=weights[i];const end=margin+(1-2*margin)*offset/total;return g.map(e=>({kind:e.kind,dir:e.dir??1,actors:e.actors,start,end}));});
 }
 function sample(event,q){const z=clamp((q-event.start)/Math.max(.001,event.end-event.start)),active=q>=event.start&&q<=event.end;return {z,active,envelope:active?Math.sin(Math.PI*z)**2:0};}
 function current(events,q){if(!events.length)throw Error("Empty action timeline.");q=clamp(q);let index=events.findIndex(e=>q<e.end);if(index<0)index=events.length-1;return {index,event:events[index],z:sample(events[index],q).z};}
 function burst(kind,event,q,duration){
  const seconds=Math.max(.01,(event.end-event.start)*duration),length=Math.min(seconds,kind==="run"?1.6:.62),offset=(seconds-length)*.22,elapsed=(q-event.start)*duration;
  const k=clamp((elapsed-offset)/Math.max(.01,length)),moving=elapsed>=offset&&elapsed<=offset+length;
  return {k,moving,energy:moving?Math.sin(Math.PI*k)**2:0,stride:Math.sin(k*Math.PI*2*Math.max(1,Math.round(length*3))),progress:ease(k)};
 }
 function jump(event,q,duration){
  const seconds=Math.max(.01,(event.end-event.start)*duration),length=Math.min(seconds,1.35),offset=(seconds-length)*.18;
  const k=clamp(((q-event.start)*duration-offset)/Math.max(.01,length)),prep=clamp(k/.20),flight=clamp((k-.20)/.56),recover=clamp((k-.76)/.24);
  return {lift:k>.20&&k<.76?4*flight*(1-flight):0,pre:k<.20?Math.sin(Math.PI*prep):0,land:k>=.76?Math.sin(Math.PI*recover):0,progress:ease(flight)};
 }
 return {clamp,ease,sequence,sample,current,burst,jump};
})();
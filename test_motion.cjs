const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=__dirname;
const src=["action-core.js","layered.js","puppet.js","engine.js"].map(p=>fs.readFileSync(path.join(root,p),"utf8")).join("\n");
const {compileScenes,LayeredHeritage:L,frameDimensions}=vm.runInNewContext(src+"\n;({compileScenes,LayeredHeritage,frameDimensions})");
const prompt="A queen and a warrior stand on a battlefield. The queen raises her hand. The warrior bows. Then the warrior steps backward and takes a defensive stance.";
const p=compileScenes(prompt,8,"layered","Portrait")[0].blueprint.puppet;
assert.deepEqual(Array.from(p.motion,e=>e.kind),["raise","bow","retreat","guard"]);
assert.deepEqual(Array.from(p.motion,e=>Array.from(e.actors)),[[0],[1],[1],[1]]);
function at(event,i,z=.5){return L.pose(p,i,(event.start+(event.end-event.start)*z)*8,8)}
assert(at(p.motion[0],0).g>.9);assert.equal(at(p.motion[0],1).g,0);
assert(at(p.motion[1],1).tilt>15);assert.equal(at(p.motion[1],0).tilt,0);
assert(at(p.motion[2],1).travel<0);assert.equal(at(p.motion[2],0).travel,0);
assert(at(p.motion[3],1).guard>.9);assert.equal(at(p.motion[3],0).guard,0);
assert.equal(L.pose(p,1,8,8).travel,-.055);
const overlap=compileScenes("A queen and a warrior stand in a palace. The queen raises her hand while the warrior bows.",6,"layered","Landscape")[0].blueprint.puppet.motion;
assert.equal(overlap[0].start,overlap[1].start);
assert.equal(overlap[0].end,overlap[1].end);
const quiet=compileScenes("A queen and a warrior stand in a palace.",5,"layered")[0].blueprint.puppet;assert.equal(quiet.motion.length,0);assert.equal(L.pose(quiet,0,2,5).g,0);
for(const orientation of ["Portrait","Landscape"]){const d=frameDimensions({short:540},orientation,true);assert.equal(d.width/d.height,orientation==="Portrait"?9/16:16/9);for(let t=0;t<=8;t+=.05)for(let i=0;i<2;i++){const m=L.pose(p,i,t,8),x=L.layout(d.width,d.height,2).xs[i]+m.face*d.width*m.travel;assert(x>d.width*.12&&x<d.width*.88);assert(Object.values(m).every(Number.isFinite));}}
assert.throws(()=>compileScenes("A warrior fights a tiger.",5,"layered"));
assert(compileScenes("A warrior fights a tiger.",5,"cinematic")[0].blueprint.combat);
console.log("Action timeline tests passed.");

const duel=compileScenes("Two royal warriors spar on a battlefield at sunset.",8,"layered","Portrait")[0].blueprint.puppet;
assert.equal(duel.duel.kind,"sparring");
assert.equal(duel.roles.length,2);
assert(L.pose(duel,0,8*.365,8).attack>.95);
assert(L.pose(duel,1,8*.365,8).block>.95);
assert(L.pose(duel,1,8*.675,8).attack>.95);
assert(L.pose(duel,0,8*.675,8).block>.95);
for(const orientation of ["Portrait","Landscape"]){
 const d=frameDimensions({short:540},orientation,true),layout=L.layout(d.width,d.height,2);
 for(let t=0;t<=8;t+=.02){
  const poses=[0,1].map(i=>L.pose(duel,i,t,8)),xs=L.duelPositions(layout,d.width,poses);
  assert(poses.every(m=>Object.values(m).every(Number.isFinite)));
  assert(xs[0]>0&&xs[1]<d.width&&xs[1]-xs[0]>=Math.min(layout.xs[1]-layout.xs[0],155*layout.scale)-1e-7);
 }
}
assert.throws(()=>compileScenes("Two warriors fight with swords.",8,"layered"),/Weapon artwork/);
assert.throws(()=>compileScenes("A queen and a warrior fight.",8,"layered"),/exactly two/);
assert.throws(()=>compileScenes("A lone warrior fights.",8,"layered"),/exactly two/);
console.log("Duel timeline tests passed.");

const cast=compileScenes("Scene 1: A queen and a messenger stand in a palace. The queen wears blue. The messenger carries a scroll. The messenger bows.\nScene 2: A messenger and a queen stand in a forest. The queen raises her hand.",12,"layered","Landscape");
const roles=cast[0].blueprint.puppet.roles,roles2=cast[1].blueprint.puppet.roles;
assert.equal(roles[0].color,"blue");assert.equal(roles[1].kind,"messenger");assert.equal(roles[1].prop,"scroll");
assert.equal(roles2[0].prop,"scroll");assert.equal(roles2[1].color,"blue");
assert.equal(roles2[0].id,roles[1].id);
const sage=compileScenes("A sage and a warrior stand in a forest. The sage holds a staff. The sage walks forward.",8,"layered")[0].blueprint.puppet;
assert.equal(sage.roles[0].kind,"sage");assert.equal(sage.roles[0].prop,"staff");
assert.equal(sage.motion[0].actors[0],0);
assert.notEqual(duel.roles[0].color,duel.roles[1].color);
assert.equal(L.recolor('<path fill="#c4a052" stroke="#49302a"/>',"blue"),'<path fill="#527c94" stroke="#49302a"/>');
console.log("Cast and prop tests passed.");

const fast=compileScenes("A warrior and a messenger stand in a forest. The warrior runs forward. The warrior lunges. The warrior dodges backward. The messenger reacts.",8,"layered","Portrait")[0].blueprint.puppet;
assert.deepEqual(Array.from(fast.motion,e=>e.kind),["run","lunge","dodge","react"]);
assert.deepEqual(Array.from(fast.motion,e=>Array.from(e.actors)),[[0],[0],[0],[1]]);
function peak(event){let seconds=(event.end-event.start)*8,burst=Math.min(seconds,event.kind==="run"?1.6:.62);return event.start*8+(seconds-burst)*.22+burst*.5;}
assert(L.pose(fast,0,peak(fast.motion[0]),8).lean>10);
assert(L.pose(fast,0,peak(fast.motion[1]),8).g>.8);
assert(L.pose(fast,0,peak(fast.motion[2]),8).guard>.8);
assert.equal(L.pose(fast,1,peak(fast.motion[0]),8).energy,0);
const quick=compileScenes("Two warriors spar quickly on a battlefield.",8,"layered")[0].blueprint.puppet;
assert(quick.duel.fast);
assert(L.pose(quick,0,8*.365,8).lean>12);
assert.throws(()=>compileScenes("A queen runs forward in a palace.",8,"layered"),/Running currently/);
for(const orientation of ["Portrait","Landscape"]){
 const d=frameDimensions({short:540},orientation,true),layout=L.layout(d.width,d.height,2);
 for(let t=0;t<=8;t+=.01)for(let i=0;i<2;i++){
  const m=L.pose(fast,i,t,8),x=layout.xs[i]+m.face*d.width*m.travel;
  assert(Object.values(m).every(Number.isFinite));assert(x>d.width*.12&&x<d.width*.88);
 }
}
console.log("Fast movement tests passed.");

const jumper=compileScenes("A warrior and a messenger stand in a forest. The warrior jumps forward and lands. The messenger reacts.",6,"layered")[0].blueprint.puppet;
assert.deepEqual(Array.from(jumper.motion,e=>e.kind),["jump","react"]);
assert.deepEqual(Array.from(jumper.motion,e=>Array.from(e.actors)),[[0],[1]]);
const j=jumper.motion[0],secs=(j.end-j.start)*6,burst=Math.min(secs,1.35),begin=j.start*6+(secs-burst)*.18;
const jpose=k=>L.pose(jumper,0,begin+burst*k,6);
assert(jpose(.10).crouch>10);assert(jpose(.48).air>95);assert(jpose(.48).tuck>.99);assert(jpose(.88).landing>.99);assert(jpose(.88).crouch>14);
assert.equal(L.pose(jumper,1,begin+burst*.48,6).air,0);
assert.equal(L.pose(jumper,0,6,6).air,0);
assert.equal(L.pose(jumper,0,6,6).travel,.085);
for(const [word,travel] of [["upward",0],["backward",-.085]]){
 const p=compileScenes("A warrior jumps "+word+" in a forest.",5,"layered")[0].blueprint.puppet;
 assert.equal(L.pose(p,0,5,5).travel,travel);
}
for(const orientation of ["Portrait","Landscape"]){
 const d=frameDimensions({short:540},orientation,true),layout=L.layout(d.width,d.height,2);
 for(let t=0;t<=6;t+=.01)for(let i=0;i<2;i++){const m=L.pose(jumper,i,t,6);const x=layout.xs[i]+m.face*d.width*m.travel;assert(Object.values(m).every(Number.isFinite));assert(x>d.width*.12&&x<d.width*.88);assert(m.air>=0&&m.air<=96);}
}
assert.throws(()=>compileScenes("A queen jumps forward in a palace.",8,"layered"),/Jumping currently/);
assert.throws(()=>compileScenes("Two warriors spar and jump.",8,"layered"),/aerial combat/);
assert.throws(()=>compileScenes("A warrior flies in a forest.",8,"layered"),/not flying/);
console.log("Jump and landing tests passed.");

const cameraRun=compileScenes("A warrior runs forward in a forest.\nCamera: tracking shot.",8,"layered")[0].blueprint.puppet;
assert(cameraRun.camera.track);
const cameraClose=compileScenes("A queen and a sage stand in a palace. The sage raises his hand.\nCamera: dramatic close-up of the sage.",8,"layered")[0].blueprint.puppet;
assert(cameraClose.camera.close);assert.equal(cameraClose.camera.target,1);assert.equal(cameraClose.motion.length,1);assert.equal(cameraClose.roles.length,2);
const pull=compileScenes("A warrior stands in a forest.\nCamera: slow zoom out.",8,"layered")[0].blueprint.puppet;
const push=compileScenes("A warrior stands in a forest.\nCamera: slow zoom in.",8,"layered")[0].blueprint.puppet;
const still=compileScenes("A warrior stands in a forest.\nCamera: static camera.",8,"layered")[0].blueprint.puppet;
const stable=compileScenes("A warrior jumps forward in a forest.\nCamera: no camera shake.",8,"layered")[0].blueprint.puppet;
const impactJump=compileScenes("A warrior jumps upward in a forest.",8,"layered")[0].blueprint.puppet;
for(const orientation of ["Portrait","Landscape"]){
 const d=frameDimensions({short:540},orientation,true),w=d.width,h=d.height,layout=p=>L.layout(w,h,p.roles.length),cam=(p,t)=>L.cameraAt(p,layout(p),w,h,t,8);
 assert(cam(cameraRun,8).x>cam(cameraRun,0).x);
 assert(cam(cameraClose,8).zoom>cam(cameraClose,0).zoom);
 assert(cam(cameraClose,8).x>w/2);
 assert(cam(pull,0).zoom>cam(pull,8).zoom);assert(cam(push,0).zoom<cam(push,8).zoom);
 assert.equal(cam(still,0).zoom,1);assert.equal(cam(still,8).zoom,1);
 let maxImpact=0;
 for(const p of [cameraRun,cameraClose,pull,push,still,stable,impactJump,quick]){
  let last=null;
  for(let k=0;k<=800;k++){const m=cam(p,k/100);assert(Object.values(m).every(Number.isFinite));assert(m.zoom>=1&&m.zoom<=3.8);assert(m.x-w/(2*m.zoom)>=-1e-6&&m.x+w/(2*m.zoom)<=w+1e-6);assert(m.y-h/(2*m.zoom)>=-1e-6&&m.y+h/(2*m.zoom)<=h+1e-6);if(p===stable)assert.equal(m.impact,0);if(p===impactJump)maxImpact=Math.max(maxImpact,m.impact);if(last&&p===cameraRun)assert(Math.abs(m.x-last.x)<w*.02);last=m;
  }
 }
 assert(maxImpact>.9);assert.equal(cam(impactJump,8).impact,0);
}
console.log("Cinematic camera tests passed.");

const phys=compileScenes("A warrior runs forward in a forest. Strong wind.",8,"layered")[0].blueprint.puppet;
const calmPhys=compileScenes("A warrior stands in a forest. Still air.",8,"layered")[0].blueprint.puppet;
assert.equal(phys.physics.wind,.72);assert.equal(calmPhys.physics.wind,0);
assert.equal(L.secondary(calmPhys,0,3,8).cloth,0);
let maxCloth=0,maxLag=0,maxSettle=0,hasAfter=false;
for(const pp of [phys,calmPhys,jumper,quick,cameraClose]){
 for(let k=0;k<=800;k++){const t=k/100;for(let i=0;i<pp.roles.length;i++){const s=L.secondary(pp,i,t,8),p=L.pose(pp,i,t,8);assert(Object.values(s).every(Number.isFinite));assert(s.cloth>=-65&&s.cloth<=25);assert(s.hem>=-85&&s.hem<=35);assert(s.hair>=-24&&s.hair<=14);assert(s.beard>=-13&&s.beard<=10);assert(s.lag>=0&&s.lag<=1);assert(s.recoil>=-5&&s.recoil<=4);if(pp===phys){maxCloth=Math.max(maxCloth,Math.abs(s.cloth));maxLag=Math.max(maxLag,s.lag);if(!p.energy&&s.lag>.06)hasAfter=true;}if(pp===jumper)maxSettle=Math.max(maxSettle,s.settle);}}
}
assert(maxCloth>15);assert(maxLag>.5);assert(hasAfter);assert(maxSettle>.25);
assert.deepEqual(L.secondary(phys,0,1.234,8),L.secondary(phys,0,1.234,8));
console.log("Secondary motion tests passed.");

const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const src=["action-core.js","layered.js","puppet.js","comedy.js","engine.js"].map(p=>fs.readFileSync(path.join(__dirname,p),"utf8")).join("\n");
const {ActionCore,compileScenes,Comedy2D}=vm.runInNewContext(src+"\n;({ActionCore,compileScenes,Comedy2D})");
const A=ActionCore;
const timeline=A.sequence([{kind:"run",actors:[0]},{kind:"bow",actors:[1],overlap:true},{kind:"jump",actors:[0]}],{margin:.06});
assert.equal(timeline.length,3);assert.equal(timeline[0].start,timeline[1].start);assert.equal(timeline[0].end,timeline[2].start);
assert.throws(()=>A.sequence([{kind:"run",actors:[-1]}]),/Invalid action/);
const p=compileScenes("Funny 2D cartoon. A boy walks forward, runs forward and jumps upward in a room.",9,"auto")[0].blueprint;
assert.deepEqual(JSON.parse(JSON.stringify(p.comedy.actions)),["advance","run","jump"]);
let maxLift=0,maxStride=0,maxTravel=0;
for(let i=0;i<=900;i++){const pose=Comedy2D.pose(p,i/100);assert(Object.values(pose).filter(v=>typeof v==="number").every(Number.isFinite));maxLift=Math.max(maxLift,pose.lift);maxStride=Math.max(maxStride,Math.abs(pose.stride));maxTravel=Math.max(maxTravel,pose.travel);}
assert(maxLift>75);assert(maxStride>.5);assert(maxTravel>70);
const h=compileScenes("A warrior runs forward and jumps upward in a forest.",9,"layered")[0].blueprint.puppet;
assert.deepEqual(Array.from(h.motion,e=>e.kind),["run","jump"]);
assert(h.motion.every(e=>e.end>e.start));
console.log("Shared action tests passed.");

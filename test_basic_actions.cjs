const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const src=["action-core.js","layered.js","puppet.js","comedy.js","engine.js"].map(p=>fs.readFileSync(path.join(__dirname,p),"utf8")).join("\n");
const {compileScenes,Comedy2D,LayeredHeritage}=vm.runInNewContext(src+"\n;({compileScenes,Comedy2D,LayeredHeritage})");

const basic=compileScenes("Funny cartoon. A boy sits down, stands up, crouches, kneels, stands up, turns around, waves his hand and stretches his arms.",24,"auto")[0].blueprint;
assert.deepEqual(Array.from(basic.comedy.actions),["sit_down","stand_up","crouch","kneel","stand_up","turn","wave","stretch"]);
const samples=basic.comedy.timeline.map(ev=>Comedy2D.pose(basic,(ev.start+.55*(ev.end-ev.start))*24));
assert(samples[0].sitting>.9);assert(samples[1].sitting<.1);assert(samples[2].bend>.9);assert(samples[3].kneel>.9);assert(samples[4].kneel<.1);assert(samples[5].turnScale<0);assert(samples[6].wave>.4);assert(samples[7].stretch>.9);
const heritage=compileScenes("A warrior crouches, turns around, waves his hand and stretches his arms in a forest.",16,"layered")[0].blueprint.puppet;
assert.deepEqual(Array.from(heritage.motion,e=>e.kind),["crouch","turn","wave","stretch"]);
assert.throws(()=>compileScenes("A warrior kneels in a forest.",5,"layered"),/leg articulation/);
for(let i=0;i<=1600;i++){const p=LayeredHeritage.pose(heritage,0,i/100,16);assert(Object.values(p).every(Number.isFinite));assert(Math.abs(p.turnScale)>=.16&&Math.abs(p.turnScale)<=1);}
for(let i=0;i<=2400;i++){const p=Comedy2D.pose(basic,i/100);assert(Object.values(p).filter(v=>typeof v==="number").every(Number.isFinite));assert(Math.abs(p.turnScale)>=.16&&Math.abs(p.turnScale)<=1);}


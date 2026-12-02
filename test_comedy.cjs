const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const src=["action-core.js","comedy.js","engine.js"].map(p=>fs.readFileSync(path.join(__dirname,p),"utf8")).join("\n");
const {compileScenes,Comedy2D,render,frameDimensions}=vm.runInNewContext(src+"\n;({compileScenes,Comedy2D,render,frameDimensions})");
const scenes=compileScenes("Scene 1: A college student wears blue and opens his textbook in a study room. A laptop sits on the desk.\nScene 2: His phone vibrates. His eyes widen.\nScene 3: He scrolls through memes.\nScene 4: He realizes three hours have passed and falls off his chair.",24,"comedy");
assert.equal(scenes.length,4);assert.equal(scenes[3].end,24);assert(scenes[3].blueprint.comedy.props.laptop);assert(scenes[3].blueprint.comedy.props.phone);assert.equal(scenes[3].blueprint.comedy.elapsed,3);
assert.deepEqual(JSON.parse(JSON.stringify(scenes.map(s=>s.blueprint.comedy.actions))),[["study"],["buzz","pickup","shock"],["scroll"],["clock","shock","fall"]]);
assert.throws(()=>compileScenes("A student flies to Mars.",8,"comedy"),/no supported character action/);
assert.throws(()=>compileScenes("Two students laugh.",8,"comedy"),/one character/);
let drawn=0;const ctx=new Proxy({}, {get(o,k){return k in o?o[k]:(...args)=>{assert(args.filter(x=>typeof x==="number").every(Number.isFinite));drawn++}},set(o,k,v){o[k]=v;return true}});
for(const orientation of ["Portrait","Landscape"]){const d=frameDimensions({short:540},orientation);for(const scene of scenes){for(let j=0;j<=120;j++){const t=scene.blueprint.duration*j/120,p=Comedy2D.pose(scene.blueprint,t);assert(Object.values(p).filter(x=>typeof x==="number").every(Number.isFinite));assert(p.zoom>=1&&p.zoom<=1.25);assert(p.drop>=0&&p.drop<=95);render(ctx,d.width,d.height,scene.blueprint,t)}}}
assert(drawn>1000);
console.log("Comedy tests passed.");

const read=Comedy2D.pose(scenes[0].blueprint,1);assert.equal(read.read,1);assert(read.gazeY>0);
const pickup=Comedy2D.pose(scenes[1].blueprint,3);assert(pickup.grip>0);
const scroll=Comedy2D.pose(scenes[2].blueprint,1.25);assert.equal(scroll.grip,1);assert(scroll.swipe>0);
const clock=Comedy2D.pose(scenes[3].blueprint,1);assert(clock.clock>.9);assert.equal(clock.kind,"clock");assert.equal(Comedy2D.pose(scenes[3].blueprint,3).kind,"shock");assert.equal(Comedy2D.pose(scenes[3].blueprint,5.9).kind,"fall");

assert.equal(Comedy2D.pose(scenes[0].blueprint,1).elapsedShown,0);
assert.equal(clock.elapsedShown,3);
const beats=Array.from({length:600},(_,i)=>Comedy2D.pose(scenes[3].blueprint,i/100));assert(beats.some(p=>p.clock>.99));assert(beats.some(p=>p.kind==="shock"&&p.eyes>1.9));assert(beats.some(p=>p.kind==="fall"&&p.drop>90));assert(beats.findIndex(p=>p.clock>.99)<beats.findIndex(p=>p.kind==="shock"));assert(beats.findIndex(p=>p.kind==="shock")<beats.findIndex(p=>p.kind==="fall"));

const prefixed=compileScenes("Animation style: funny 2D cartoon.\n\n**Scene 1: A boy sits at a desk with an open book.**\nCamera: medium shot.\n\n## Scene 2 (5–10 seconds): His phone vibrates and he picks it up.\nScene 3 — He swipes through short videos.\nScene 4: He looks at the clock. Three hours have passed. He falls off his chair.",24,"auto");
assert.equal(prefixed.length,4);assert.equal(prefixed[0].blueprint.comedy.actions[0],"study");assert(prefixed[1].blueprint.comedy.actions.includes("pickup"));assert(prefixed[2].blueprint.comedy.actions.includes("scroll"));assert.equal(JSON.stringify(prefixed[3].blueprint.comedy.actions),JSON.stringify(["clock","shock","fall"]));
assert.equal(compileScenes("Funny cartoon. A boy sits quietly in a room.",5,"auto")[0].blueprint.comedy.actions[0],"idle");
assert.throws(()=>compileScenes("Comedy cartoon.\nScene 1: A boy flies to Mars.",5,"auto"),/no supported character action/);
assert.throws(()=>compileScenes("Funny cartoon.\nScene 1:\nCamera: wide shot.",5,"auto"),/scene is empty/);

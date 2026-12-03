const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const src=["action-core.js","comedy.js","engine.js"].map(p=>fs.readFileSync(path.join(__dirname,p),"utf8")).join("\n");
const {compileScenes,Comedy2D}=vm.runInNewContext(src+"\n;({compileScenes,Comedy2D})");
const b=compileScenes("Funny 2D cartoon. A boy sits down on a chair, stands up, crouches, kneels and stands up.",15,"auto")[0].blueprint;
assert.equal(b.comedy.props.desk,false);
for(let i=0;i<=1500;i++){const p=Comedy2D.pose(b,i/100),r=Comedy2D.groundedRig(p);
 for(const leg of r.legs){assert([leg.hip.x,leg.hip.y,leg.knee.x,leg.knee.y,leg.ankle.x,leg.ankle.y].every(Number.isFinite));assert(Math.abs(leg.sole-r.floor)<1e-8);}
 if(p.kind==="sit_down"&&p.sitting>.999){assert(Math.abs(r.hipContact.y-r.seat)<.1);assert(r.legs.every(l=>l.knee.x>l.hip.x));}
}
const walk=compileScenes("Funny cartoon. A boy walks forward and runs forward and jumps upward in a room.",12,"auto")[0].blueprint;
let air=0;
for(let i=0;i<=1200;i++){const p=Comedy2D.pose(walk,i/100),r=Comedy2D.groundedRig(p);
 if(p.kind==="jump"){air=Math.max(air,p.lift);assert(r.legs.every(l=>l.sole<=r.floor+1e-8));}
 else assert(Math.abs(Math.max(...r.legs.map(l=>l.sole))-r.floor)<1e-8);
}
assert(air>70);
const story=compileScenes("Funny cartoon.\nScene 1: A student reads a book at a desk.\nScene 2: His phone vibrates.\nScene 3: He scrolls reels.\nScene 4: He looks at the clock and falls off the chair.",24,"auto");
assert(story[0].blueprint.comedy.props.desk);
for(const scene of story.slice(0,3)){const p=Comedy2D.pose(scene.blueprint,1),r=Comedy2D.groundedRig(p);assert.equal(p.sitting,1);assert(r.legs.every(l=>l.sole===r.floor));}

console.log("Ground contact checks passed.");

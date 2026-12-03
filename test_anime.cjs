const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const src=["action-core.js","anime.js","engine.js"].map(p=>fs.readFileSync(path.join(__dirname,p),"utf8")).join("\n");
const {compileScenes,detectAnimationStyle,Anime2D,render,frameDimensions}=vm.runInNewContext(src+"\n;({compileScenes,detectAnimationStyle,Anime2D,render,frameDimensions})");
const scenes=compileScenes("Japanese 2D anime style.\nScene 1: A boy stands in a park at sunset.\nScene 2: He walks forward.\nScene 3: He runs forward.\nScene 4: He jumps upward and lands.\nScene 5: He waves his hand.",25,"auto");
assert.equal(scenes.length,5);
assert.deepEqual(Array.from(scenes,s=>s.blueprint.anime.timeline[0].kind),["idle","walk","run","jump","wave"]);
assert.equal(detectAnimationStyle("funny anime style"),"anime");
assert.equal(detectAnimationStyle("funny 2D cartoon"),"comedy");
assert.throws(()=>compileScenes("Anime style. Two boys fight.",10,"auto"),/currently supports/);
let maxLift=0,maxWave=0,drawn=0;
const ctx=new Proxy({}, {get(o,k){return k in o?o[k]:(...args)=>{assert(args.filter(x=>typeof x==="number").every(Number.isFinite));drawn++}},set(o,k,v){o[k]=v;return true}});
for(const orient of ["Portrait","Landscape"]){const d=frameDimensions({short:540},orient);for(const s of scenes){for(let i=0;i<=120;i++){
 const t=i*s.blueprint.duration/120,p=Anime2D.pose(s.blueprint,t);maxLift=Math.max(maxLift,p.lift);maxWave=Math.max(maxWave,p.wave);
 for(const leg of p.legs){assert([leg.hip.x,leg.hip.y,leg.knee.x,leg.knee.y,leg.ankle.x,leg.ankle.y].every(Number.isFinite));assert(leg.sole<=350+1e-7);}
 if(p.lift===0)assert(Math.abs(Math.max(...p.legs.map(l=>l.sole))-350)<1e-7);
 render(ctx,d.width,d.height,s.blueprint,t);
}}}
assert(maxLift>60);assert(maxWave>.8);assert(drawn>10000);
for(let i=1;i<scenes.length;i++){const before=Anime2D.pose(scenes[i-1].blueprint,scenes[i-1].blueprint.duration),after=Anime2D.pose(scenes[i].blueprint,0);assert(Math.abs(before.x-after.x)<1e-8);}

console.log("Anime adapter tests passed.");

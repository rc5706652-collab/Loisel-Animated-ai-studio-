const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const N=vm.runInNewContext(fs.readFileSync(__dirname+"/narration.js","utf8")+"\nSceneNarration",{Blob,ArrayBuffer,DataView,Float32Array});
assert(Math.abs(N.fit(5,10,3).start-5.06)<1e-9);
assert(Math.abs(N.fit(5,10,3).end-8.06)<1e-9);
assert.throws(()=>N.fit(0,5,5),/exceeds/);
assert.throws(()=>N.fit(0,0,1),/Invalid/);
assert.throws(()=>N.fit(0,5,NaN),/Invalid/);
(async()=>{const wav=N.wave(new Float32Array([0,.5,-.5,1,-1]),24000);const b=await wav.arrayBuffer(),v=new DataView(b);assert.equal(b.byteLength,54);assert.equal(v.getUint32(24,true),24000);assert.equal(v.getUint32(40,true),10);assert.equal(v.getInt16(52,true),-32768);console.log("Narration timing and WAV tests passed.");})().catch(e=>{console.error(e);process.exitCode=1});
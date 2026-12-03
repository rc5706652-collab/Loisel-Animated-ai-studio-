function validDuration(n){return Number.isInteger(n)&&n>=1&&n<=119}
function plan(prompt,duration,orientation){
 if(typeof prompt!=="string"||!prompt.trim()||prompt.length>1500)throw Error("Enter a prompt of 1–1500 characters.");
 if(!validDuration(duration)||!["Portrait","Landscape"].includes(orientation))throw Error("Invalid video settings.");
 const s=prompt.toLowerCase(),has=r=>r.test(s);
 const env=has(/\b(space|planet|galaxy|moon|stars)\b/)?"space":has(/\b(ocean|sea|beach|water|river)\b/)?"ocean":has(/\b(city|street|building|town)\b/)?"city":has(/\b(desert|sand|dunes)\b/)?"desert":has(/\b(mountain|hill|peak)\b/)?"mountain":has(/\b(forest|woods|jungle|trees)\b/)?"forest":"field";
 const light=has(/\b(night|dark|midnight|moonlit)\b/)?"night":has(/\b(sunset|dusk|evening|sunrise|dawn)\b/)?"sunset":"day";
 const weather=has(/\b(lightning|thunder|storm)\b/)?"storm":has(/\b(rain|raining|rainy)\b/)?"rain":has(/\b(snow|snowing|snowy)\b/)?"snow":has(/\b(fog|mist|foggy|misty)\b/)?"fog":"clear";
 const camera=has(/\b(zoom|close.up|push.in)\b/)?"zoom":has(/\b(follow|track|tracking|follows)\b/)?"follow":has(/\b(pan|panning|sweep)\b/)?"pan":"static";
 const combat=has(/\b(fight(?:s|ing)?|battle|attack(?:s|ing)?|lung(?:e|es|ing)|dodg(?:e|es|ing)|defend(?:s|ing)?)\b/);
 const actors=[], patterns=[ ["warrior",/\b(warriors?|knights?|soldiers?)\b/g],["person",/\b(person|people|man|woman|boy|girl|traveler|traveller|humans?|men|women)\b/g],["bird",/\b(birds?|eagles?|crows?)\b/g],["tiger",/\b(tigers?)\b/g],["dog",/\b(dogs?|wolves?|wolf)\b/g],["boat",/\b(boats?|ships?|sailboats?)\b/g],["planet",/\b(planets?|moon)\b/g],["robot",/\b(robots?|androids?)\b/g]];
 for(const [kind,re] of patterns){for(const m of s.matchAll(re)){if(actors.length>=5)break;if(actors.some(a=>a.kind===kind))continue;const before=s.slice(Math.max(0,m.index-14),m.index),after=s.slice(m.index+m[0].length,m.index+m[0].length+36).split(/,|;|\band\b|\bwhile\b/)[0];const count=/\b(three|3)\s*$/.test(before)?3:/\b(two|2)\s*$/.test(before)||/^(people|men|women|wolves)$/.test(m[0])||/s$/.test(m[0])?2:1;const action=kind==="bird"?"fly":kind==="boat"?"sail":kind==="planet"?"float":/\b(run|runs|running|sprint|sprinting)\b/.test(after)?"run":/\b(stand|stands|standing|sit|sits|sitting|still)\b/.test(after)?"idle":"walk";for(let j=0;j<count&&actors.length<5;j++)actors.push({kind,action});}}
 let note=actors.length?"Recognized visual components only; unsupported details are not synthesized.":"No supported subject recognized; environment only.";
 return {version:2,environment:env,lighting:light,weather,camera:combat&&actors.length>1?"static":camera,duration,orientation,actors,combat:combat&&actors.length>1,note};
}
function profile(ms,memory,cores){return ms>18||(memory>0&&memory<=4)||(cores>0&&cores<=4)?{short:360,long:640,fps:15}:ms>8?{short:480,long:854,fps:24}:{short:540,long:960,fps:24}}
function seedFor(s){let n=2166136261;for(const c of s){n=Math.imul(n^c.charCodeAt(0),16777619)}return n>>>0}
function scenePose(b,j,w,h,t){
 const n=b.actors.length,a=b.actors[j],u=Math.min(w,h),fight=b.combat&&n===2,phase=t*3.5+j*1.4;
 const beat=(t/Math.max(.1,b.duration))*Math.PI*2,advance=Math.pow(Math.max(0,Math.sin(beat)),2),retreat=Math.pow(Math.max(0,-Math.sin(beat)),2);
 const x=n===1?w*.5:w*(.12+.76*(j+.5)/n),direction=j===0?1:-1;
 const moving=a.action!=="idle",travel=fight?direction*w*(.12*advance-.065*retreat):moving?Math.sin(t*.85+j)*w*.065:0;
 const scale=Math.min(h*.39/170,w/(n===1?210:n===2?295:n*135))*(a.kind==="tiger"?1.06:1);
 return {x:x+travel,y:h*.81+(fight&&a.kind==="tiger"?-h*.065*advance:0),scale,phase:phase*(a.action==="run"?1.7:1),moving:moving||fight,face:fight&&a.kind==="tiger"?direction:1,attack:fight?advance:0,retreat:fight?retreat:0};
}
function render(ctx,w,h,b,t){
 if(b.style==="layered")return LayeredHeritage.draw(ctx,w,h,b,t);
 if(b.style==="comedy")return Comedy2D.draw(ctx,w,h,b,t);
 if(b.style==="anime")return Anime2D.draw(ctx,w,h,b,t);
 if(b.style==="puppet"&&b.puppet&&typeof renderPuppet==="function")return renderPuppet(ctx,w,h,b,t);
 const u=Math.min(w,h),seed=b.seed||1,progress=Math.min(1,t/b.duration),night=b.lighting==="night",dusk=b.lighting==="sunset",env=b.environment,ink="#271c23",gold="#edbd68";
 const R=n=>{let z=Math.imul((n+1)^seed,1597334677);z=Math.imul(z^(z>>>16),73244475);return ((z^(z>>>15))>>>0)/4294967296};
 function path(commands,fill,stroke=null,lw=2){ctx.beginPath();for(const [op,...args] of commands){if(op==="M")ctx.moveTo(...args);else if(op==="L")ctx.lineTo(...args);else if(op==="C")ctx.bezierCurveTo(...args);else if(op==="Q")ctx.quadraticCurveTo(...args);else if(op==="Z")ctx.closePath()}if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke()}}
 function oval(x,y,rx,ry,c,edge=null,lw=2){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=lw;ctx.stroke()}}
 function line(x,y,x2,y2,c,lw){path([["M",x,y],["L",x2,y2]],null,c,lw)}
 function gradient(x,y,x2,y2,colors){const g=ctx.createLinearGradient(x,y,x2,y2);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
 const style=b.style||"cinematic";
 const sky=style==="horror"?["#111626","#3c3b50","#88604d"]:style==="puppet"?["#777e79","#b6ae91","#e2c99c"]:env==="space"?["#16182b","#60445e","#b88479"]:night?["#222c43","#625566","#b78269"]:dusk?["#533b51","#c47759","#f3c78c"]:["#79969a","#e5c7a1","#f7dfaf"];
 ctx.fillStyle=gradient(0,0,0,h,sky);ctx.fillRect(0,0,w,h);
 const sunX=w*.71,sunY=h*.23;oval(sunX,sunY,u*.17,u*.17,night?"#e6c79b":"#f7d391");oval(sunX,sunY,u*.146,u*.146,night?"#f0d9b2":"#ffe0a3");
 if(night||env==="space")for(let k=0;k<38;k++){const x=R(k)*w,y=R(k+40)*h*.53;oval(x,y,u*.002,u*.002,"#f2dec0")}
 ctx.save();const zoom=b.camera==="zoom"?1.0+progress*.08:1.0;ctx.translate(w/2+(b.camera==="pan"?(.5-progress)*w*.035:0),h/2);ctx.scale(zoom,zoom);ctx.translate(-w/2,-h/2);
 const hills=env==="ocean"?["#8d8e91","#637b82","#40585e"]:env==="desert"?["#c89d7c","#b47d61","#925e4e"]:env==="forest"?["#7b8070","#52645a","#394d47"]:["#a89b8a","#82766d","#584f50"];
 for(let l=0;l<3;l++){const y=h*(.49+l*.10),amp=h*(env==="mountain"?.12:.04),cmd=[["M",-w*.2,h*1.1],["L",-w*.2,y]];for(let k=-1;k<7;k++){const x=k*w/5;cmd.push(["Q",x+w*.10,y-(.35+R(k+l*7+200))*amp,x+w*.2,y+(R(k+l*11+300)-.5)*amp])}cmd.push(["L",w*1.2,h*1.1],["Z"]);path(cmd,hills[l]);}
 if(env==="forest"){for(let k=0;k<8;k++){const x=w*(k/7),y=h*.76,s=u*(.18+R(k+90)*.11);ctx.save();ctx.translate(x,y);path([["M",-s*.12,0],["Q",-s*.04,-s*.85,-s*.12,-s*1.65],["L",s*.1,-s*1.8],["Q",s*.02,-s*.8,s*.14,0],["Z"]],"#4f3d36");for(let j=0;j<4;j++){const z=-s*(1.15+j*.22);path([["M",0,z-s*.7],["Q",-s*.48,z-s*.16,-s*.77,z+s*.19],["Q",-s*.24,z+s*.07,0,z+s*.23],["Q",s*.32,z+s*.1,s*.68,z+s*.18],["Q",s*.29,z-s*.1,0,z-s*.7]],j%2?"#4e5c4d":"#63715a")}ctx.restore()}}
 if(env==="city"){for(let k=0;k<6;k++){const x=w*(k*.2-.1),y=h*.68,s=u*(.13+R(k+200)*.1);ctx.save();ctx.translate(x,y);path([["M",-s*.56,0],["L",-s*.56,-s*1.3],["L",-s*.72,-s*1.3],["Q",0,-s*2.6,s*.72,-s*1.3],["L",s*.56,-s*1.3],["L",s*.56,0],["Z"]],"#8d695b", "#684a40",u*.003);for(const q of [-.28,.28])path([["M",s*(q-.11),-s*.15],["L",s*(q-.11),-s*.85],["Q",s*q,-s*1.15,s*(q+.11),-s*.85],["L",s*(q+.11),-s*.15],["Z"]],"#4d4043");ctx.restore()}}
 if(env==="ocean"){for(let k=0;k<40;k++){const x=R(k+500)*w,y=h*(.62+R(k+600)*.38);path([["M",x,y],["Q",x+u*.035,y-u*.009*Math.sin(t+k),x+u*.08,y]],null,"#e6c6a080",u*.002)}}
 if(env==="space"){for(let k=0;k<3;k++)oval(w*(.19+k*.3),h*(.34+k*.07),u*.035,u*.035,["#d2a18c","#9c8eae","#aeb5a2"][k])}
 if(env!=="space"&&env!=="ocean"){ctx.fillStyle=gradient(0,h*.73,0,h,["#a8876d","#5d433b"]);ctx.fillRect(-w*.1,h*.74,w*1.2,h*.35);for(let k=0;k<60;k++){let x=R(k+700)*w,y=h*(.76+R(k+800)*.25);line(x,y,x+u*.025*(.5+R(k+900)),y-u*.005,"#d5ab7c44",u*.002)}}
 function human(kind,phase,moving,index,attack=0,retreat=0){
 const warrior=kind==="warrior",robot=kind==="robot",skin=robot?"#a5a5a1":["#c78a58","#aa7049","#e2ae78"][index%3],shade=robot?"#747c80":"#97543b",cloth=["#9e383b","#355e68","#756038","#644463"][index%4],light=["#d16850","#578b88","#b6a15c","#a4788e"][index%4];
 const stride=moving?Math.sin(phase):0,blink=Math.sin(phase*.31+index)>.985;
 // Hand-drawn cutout silhouette in normalized 100-unit local coordinates.
 oval(0,0,31,4,"#33242a55");
 for(const k of [-1,1]){ctx.save();ctx.translate(k*11,-44);ctx.rotate(stride*k*.23);path([["M",-11,0],["Q",-12,19,-7,39],["L",-9,44],["Q",2,48,17,44],["Q",20,40,8,37],["L",11,0],["Z"]],cloth,ink,1.8);path([["M",-5,4],["L",-3,34],["L",2,34],["L",4,4],["Z"]],light);ctx.restore()}
 if(warrior)path([["M",-23,-100],["Q",-35,-66,-43+stride*5,-34],["Q",-8,-38,19,-47],["L",22,-101],["Z"]],"#713138",ink,2);
 // Separate articulated sleeves, forearms and hands.
 function arm(k,front){ctx.save();ctx.translate(k*21,-93);ctx.rotate(k*(.17+stride*.34)+(warrior&&front?-attack*1.35-retreat*.38:0));path([["M",-7,-5],["Q",-13,4,-8,23],["L",7,24],["Q",13,4,7,-5],["Z"]],cloth,ink,2);path([["M",-9,20],["L",9,20],["L",8,25],["L",-8,25],["Z"]],warrior?gold:light,ink,1);ctx.translate(0,23);ctx.rotate(front?-.27+stride*.18:.12-stride*.15);path([["M",-7,0],["Q",-8,13,-5,23],["L",6,25],["Q",10,14,7,0],["Z"]],skin,ink,1.6);oval(0,25,7,7,skin,ink,1.4);if(warrior&&front){oval(14,14,15,21,"#96653b",ink,1.8);oval(14,14,10,15,gold,ink,1.1);oval(14,14,4,5,"#795344",ink,1)}if(warrior){line(-6,16,6,16,gold,4);line(-3,23,3,27,shade,1)}ctx.restore()}
 arm(-1,false);
 path([["M",-21,-100],["Q",-27,-82,-18,-64],["L",-24,-39],["Q",0,-33,25,-39],["L",17,-65],["Q",28,-88,21,-100],["Z"]],cloth,ink,2);
 path([["M",-18,-96],["Q",-6,-79,-9,-65],["L",-17,-44],["L",-4,-42],["Q",4,-73,17,-98],["Z"]],light);
 path([["M",-17,-62],["L",18,-62],["L",21,-55],["L",-21,-55],["Z"]],warrior?gold:"#654b43",ink,1.4);
 if(warrior){path([["M",-21,-99],["Q",0,-71,21,-99]],null,gold,4);path([["M",-14,-99],["Q",0,-78,14,-99]],null,"#fff0b7",1.7);oval(0,-80,4,4,gold,ink,1);for(let j=-2;j<=2;j++)oval(j*7,-58,1.8,1.8,"#fff0b7");}
 arm(1,true);
 // Face with shaped jaw, cheek, eyebrow, nose, and animated eyelid.
 ctx.save();ctx.translate(0,-112);ctx.rotate(Math.sin(phase*.35)*.028);
 path([["M",-10,12],["L",-10,22],["Q",0,28,10,22],["L",10,12],["Z"]],shade,ink,1.5);
 path([["M",-21,-11],["Q",-25,-32,0,-35],["Q",25,-33,24,-12],["L",20,7],["Q",14,21,1,24],["Q",-15,20,-20,5],["Z"]],skin,ink,2);
 path([["M",12,-22],["Q",23,-7,18,8],["Q",14,19,1,24],["L",7,10],["Q",13,-3,12,-22],["Z"]],shade);
 oval(-22,-2,5,8,skin,ink,1.2);oval(22,-2,5,8,skin,ink,1.2);
 if(!robot)path([["M",-23,-10],["Q",-28,-34,-5,-39],["Q",25,-43,26,-14],["L",13,-23],["Q",-3,-15,-18,-19],["Z"]],"#35272c",ink,1.4);
 if(warrior){path([["M",-24,-22],["L",-28,-44],["L",-13,-37],["L",0,-55],["L",13,-37],["L",28,-44],["L",24,-22],["Q",0,-15,-24,-22],["Z"]],gold,ink,2);path([["M",-23,-24],["Q",0,-30,23,-24]],null,"#fff1bd",2);oval(0,-34,5,8,"#9d3c3d",ink,1.3);oval(-23,8,3.6,5,gold,ink,1);oval(23,8,3.6,5,gold,ink,1)}
 for(const k of [-1,1]){let x=k*10;path([["M",x-6,-6],["Q",x,-10,x+6,-6]],null,ink,1.7);if(blink)line(x-5,-1,x+5,-1,ink,1.5);else{path([["M",x-6,-1],["Q",x,-5,x+6,-1],["Q",x,3,x-6,-1],["Z"]],"#f8e2ba",ink,.9);oval(x+1,-1,1.9,2.2,ink)}}
 path([["M",0,-1],["Q",-3,5,2,7]],null,shade,1.4);path([["M",-6,13],["Q",0,15,7,12]],null,"#6d3433",1.6);ctx.restore();
 }
 const count=b.actors.length;
 for(let j=0;j<count;j++){const a=b.actors[j],p=scenePose(b,j,w,h,t),{phase,moving,scale}=p;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale,scale);
 if(["person","warrior","robot"].includes(a.kind)){ctx.translate(0,moving?-Math.abs(Math.sin(phase))*3-p.attack*5:Math.sin(phase)*.8);ctx.rotate(-p.retreat*.18+p.attack*.12);human(a.kind,phase,moving,j,p.attack,p.retreat)}
 else if(a.kind==="tiger"){
 ctx.scale(p.face,1);ctx.rotate(-p.attack*.15);oval(0,0,55,5,"#33242a66");
 const stride=moving?Math.sin(phase):0,fur=style==="horror"?"#bd7742":"#d68b38",light="#f5c579";
 path([["M",-42,-39],["Q",-67,-69,-78,-46],["Q",-81,-29,-92,-41]],null,ink,7);path([["M",-42,-39],["Q",-67,-69,-78,-46],["Q",-81,-29,-92,-41]],null,fur,4);
 for(let k=0;k<4;k++){ctx.save();ctx.translate(k<2?-30:27,-29);ctx.rotate((k%2?1:-1)*stride*.43+(k>=2?-p.attack*.85:0));path([["M",-8,0],["L",-8,24],["Q",-2,31,13,28],["L",9,20],["L",8,0],["Z"]],k%2?"#a65d35":fur,ink,2);line(-5,14,6,16,ink,3);ctx.restore()}
 path([["M",-44,-44],["Q",-37,-66,-6,-58],["Q",14,-64,37,-55],["L",50,-37],["Q",28,-20,0,-25],["Q",-30,-19,-44,-44],["Z"]],fur,ink,2.2);
 path([["M",-40,-36],["Q",0,-42,35,-37],["Q",21,-22,-9,-26],["Q",-26,-24,-40,-36]],light);
 for(let k=0;k<5;k++){const x=-32+k*13;path([["M",x,-57],["L",x+7,-57],["L",x+2,-34],["L",x-5,-45],["Z"]],ink)}
 ctx.save();ctx.translate(42,-47);ctx.rotate(p.attack*.12);
 oval(-9,-17,9,11,fur,ink,2);oval(11,-17,8,10,fur,ink,2);oval(2,-1,23,21,fur,ink,2);
 path([["M",-15,2],["Q",0,-5,16,0],["Q",26,15,9,19],["Q",-9,19,-15,2],["Z"]],"#f5dbb4",ink,1.3);
 path([["M",-15,-11],["L",-6,-8],["L",-12,-2],["Z"]],ink);path([["M",13,-11],["L",20,-7],["L",13,-2],["Z"]],ink);
 oval(9,-4,4,3,"#f1d06d",ink,1);oval(10,-4,1.4,2,ink);path([["M",17,2],["L",25,5],["L",17,9],["Z"]],ink);path([["M",17,9],["Q",12,15+p.attack*6,6,11]],null,ink,2);
 for(let k=0;k<3;k++){line(16,11+k*2,35,9+k*5,ink,.8)}ctx.restore();
 }
 else if(a.kind==="bird"){ctx.translate(0,-h*.39/scale+Math.sin(phase)*3);path([["M",-28,0],["Q",-8,-21,16,-9],["Q",34,-16,33,0],["L",45,5],["L",29,9],["Q",5,24,-28,0],["Z"]],"#e0a96d",ink,2);path([["M",0,1],["Q",-12,-22-Math.sin(phase)*20,-42,-16-Math.sin(phase)*20],["Q",-30,9,-8,12],["Z"]],"#97694d",ink,2);oval(27,-3,2,2,ink)}
 else if(a.kind==="dog"){oval(0,0,35,4,"#33242a55");for(let k of [-1,1]){ctx.save();ctx.translate(k*21,-22);ctx.rotate(Math.sin(phase)*k*.3);path([["M",-4,0],["L",-4,21],["L",7,21],["L",5,0],["Z"]],"#a96d49",ink,1.5);ctx.restore()}path([["M",-31,-24],["Q",-41,-40,-48,-35],["Q",-38,-18,-24,-18],["Q",-10,-38,23,-30],["Q",26,-54,43,-46],["L",42,-34],["Q",59,-32,46,-24],["L",28,-22],["Q",5,-8,-31,-24],["Z"]],"#c89a65",ink,2);oval(42,-37,2,2,ink)}
 else if(a.kind==="boat"){ctx.translate(0,-h*.10/scale+Math.sin(phase)*1.5);ctx.rotate(Math.sin(phase)*.035);path([["M",-46,0],["Q",0,17,46,0],["Q",34,24,0,24],["Q",-34,24,-46,0],["Z"]],"#8f523d",ink,2);line(0,6,0,-64,ink,3);path([["M",2,-61],["Q",42,-41,36,-5],["L",2,-5],["Z"]],"#e9cd9d",ink,1.5);path([["M",-3,-55],["Q",-30,-32,-29,-6],["L",-3,-6],["Z"]],"#ad735b",ink,1.5)}
 else{ctx.translate(0,-h*.36/scale);oval(0,0,35,35,"#b87e6b",ink,2);path([["M",-31,-8],["Q",0,4,31,-8]],null,"#efd5a8",4);ctx.save();ctx.rotate(-.25);ctx.beginPath();ctx.ellipse(0,0,49,10,0,0,Math.PI*2);ctx.strokeStyle=gold;ctx.lineWidth=3;ctx.stroke();ctx.restore()}
 ctx.restore();}
 if(b.combat){for(let k=0;k<18;k++){const p=(R(k+1700)+t*.75)%1,x=w*(.35+R(k+1800)*.3)+(p-.5)*u*.13,y=h*.82-p*u*.13;oval(x,y,u*(.004+.008*(1-p)),u*.004,"#e4c59a55")}}
 ctx.restore();
 // Engraved border, grain-like marks and moving atmosphere are rendered locally.
 for(let j=0;j<70;j++){const x=R(j+1000)*w,y=R(j+1100)*h;line(x,y,x+u*.007,y,"#36232918",u*.0015)}
 if(b.weather==="rain"||b.weather==="storm"){for(let j=0;j<48;j++){let x=(R(j+1200)*w+t*u*.12)%w,y=(R(j+1300)*h+t*h*.6)%h;line(x,y,x-u*.02,y+u*.045,"#e9e0d26a",u*.002)}if(b.weather==="storm"&&t%4>3.84){ctx.fillStyle="#fff0cd40";ctx.fillRect(0,0,w,h)}}
 if(b.weather==="snow")for(let j=0;j<45;j++)oval((R(j+1400)*w+t*u*.015)%w,(R(j+1500)*h+t*h*.06)%h,u*.003,u*.003,"#f4dfc4");
 if(b.weather==="fog"){ctx.fillStyle=gradient(0,h*.45,0,h*.95,["#e6c7a000","#e6c7a055","#e6c7a000"]);ctx.fillRect(0,h*.45,w,h*.5)}
 if(b.weather==="clear"&&(night||dusk)){for(let j=0;j<14;j++){const x=R(j+1600)*w+Math.sin(t+j)*u*.02,y=h*(.98-((R(j+1700)+t*.035)%1)*.37);oval(x,y,u*.003,u*.003,"#eabe6d88")}}
 const vg=ctx.createRadialGradient(w*.5,h*.47,u*.22,w*.5,h*.47,Math.max(w,h)*.66);vg.addColorStop(0,"#291c2700");vg.addColorStop(1,"#291c2780");ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
}


function frameDimensions(p,orientation,layered=false){
 if(!["Portrait","Landscape"].includes(orientation))throw Error("Invalid aspect ratio.");
 const short=layered&&p.short===540?720:p.short===480?432:p.short;
 const long=short*16/9;
 return orientation==="Portrait"?{width:short,height:long}:{width:long,height:short};
}
function compileLayeredScenes(script,duration,orientation){
 const parts=script.split(/(?:^|\n)\s*scene\s+\d+\s*[:.-]\s*/i).map(x=>x.trim()).filter(Boolean);
 if(parts.length>8||parts.length>duration||parts.some(x=>x.length>1500))throw Error("Use up to 8 explicit scenes, at most 1500 characters each.");
 let previous=null;const registry=new Map();
 return parts.map((line,j)=>{
  const start=j*duration/parts.length,end=(j+1)*duration/parts.length;
  if(/\b(fly(?:ing)?|fl(?:ies|ew)|tigers?|horses?|dragons?|elephants?)\b/i.test(line))throw Error("Layered heritage supports human rigs, running, jumping and gestures, but not flying or animal scenes. Choose the older cinematic mode for other supported subjects.");
  // Camera-only clauses must not create extra actors or action beats.
  const visual=line.split(/\n|(?<=[.!?])\s+/).filter(s=>!/^\s*(?:camera\s*:|shot\s*:|cinematography\s*:)/i.test(s)).join(" ");
  const b=plan(visual,Math.max(1,Math.round(end-start)),orientation);let p=puppetPlan(visual,b);
  if(!p&&previous&&!/\b(queen|king|warrior|princess|prince|person|soldier|woman|man|people|messenger|priest|sage|hermit|dog|bird|robot|boat|ship|planet)\b/i.test(line)){
   p=puppetPlan(previous.roles.map(r=>r.label).join(" and ")+" "+line,b);
   if(p)p.blindfold=previous.blindfold;
  }
  if(!LayeredHeritage.supported(p))throw Error("Layered heritage currently supports one to three queens, kings, princes, princesses, warriors, messengers or sages in battlefield, palace, forest or field scenes.");
  p.roles=LayeredHeritage.castPlan(visual,p,registry);p.duel=LayeredHeritage.duelPlan(visual,p);p.motion=p.duel?[]:LayeredHeritage.motionPlan(visual,p);if(p.motion.some(m=>["kneel","sit_down","stand_up"].includes(m.kind)))throw Error("Sitting down, standing up and kneeling currently require the comedy rig; heritage leg articulation is not ready.");
  if(p.motion.some(m=>m.kind==="crouch"&&m.actors.some(i=>p.roles[i].kind==="queen")))throw Error("Crouching currently requires a legged heritage rig.");
  p.camera=LayeredHeritage.cameraPlan(line,p);p.physics=LayeredHeritage.physicsPlan(line);if(p.duel&&/\b(?:jump(?:s|ed|ing)?|leap(?:s|ed|ing)?|leapt)\b/i.test(line))throw Error("Jumping is supported in solo or non-duel scenes; aerial combat is not supported yet.");if(p.motion.some(m=>m.kind==="jump"&&m.actors.some(i=>p.roles[i].kind==="queen")))throw Error("Jumping currently requires a legged warrior, king, sage or messenger rig.");if(p.motion.some(m=>m.kind==="run"&&m.actors.some(i=>p.roles[i].kind==="queen")))throw Error("Running currently requires a legged warrior, king, sage or messenger rig; queen walking and gestures remain supported.");b.duration=end-start;b.seed=seedFor(p.setting);b.style="layered";b.puppet=p;previous=p;return {start,end,blueprint:b};
 });
}
function detectAnimationStyle(script){
 const s=script.toLowerCase();
 if(/\b(?:claymation|clay animation|stop[- ]motion|photorealistic|3d animation|3d cartoon|stickman|stick figure|watercolor animation)\b/.test(s))throw Error("That animation style is not supported in this procedural preview yet. Try illustrated 2D, comedy cartoon, traditional puppet or dark folklore.");
 if(/\banime\b/.test(s))return "anime";
 if(/\b(?:comedy|comedic|funny|meme|memes|cartoon|squash and stretch)\b/.test(s))return "comedy";
 if(/\b(?:puppet|cutout|cut-out)\s*(?:2d|animation|style)?\b/.test(s))return "puppet";
 if(/\b(?:horror|dark folklore|supernatural|ghost)\b/.test(s))return "horror";
 if(/\b(?:heritage|mythology|mythological|royal warrior|ancient indian|traditional indian|queen|sage|warriors?)\b/.test(s))return "layered";
 if(/\b(?:student|textbook|scrolling|phone vibrates|falls off his chair)\b/.test(s))return "comedy";
 return "cinematic";
}
function compileScenes(script,duration,style="auto",orientation="Portrait"){
 if(typeof script!=="string"||!script.trim()||script.length>6000||!validDuration(duration))throw Error("Invalid creative brief.");
 if(!["Portrait","Landscape"].includes(orientation))throw Error("Invalid aspect ratio.");
 if(style==="auto")style=detectAnimationStyle(script);
 if(style==="layered")return compileLayeredScenes(script,duration,orientation);
 if(style==="comedy")return Comedy2D.compile(script,duration);
 if(style==="anime")return Anime2D.compile(script,duration);
 const limit=Math.min(8,Math.max(1,Math.floor(duration/4)));
 const clauses=script.split(/(?:\r?\n)+|(?<=[.!?।])\s+/u).map(x=>x.trim()).filter(Boolean);
 const visuals=clauses.filter(x=>!/\b(narrat(?:or|ion|e)|voice|background music|sound effects|art style|animation style|duration)\b/i.test(x)||/\b(walk|run|fly|forest|warrior|city|temple|mountain)\b/i.test(x));
 const candidates=visuals.length?visuals:clauses;
 const parts=Array.from({length:Math.min(limit,candidates.length)},(_,i)=>candidates.slice(Math.floor(i*candidates.length/Math.min(limit,candidates.length)),Math.floor((i+1)*candidates.length/Math.min(limit,candidates.length))).join(" "));
 if(!parts.length)parts.push(script);
 return parts.map((line,j)=>{const start=j*duration/parts.length,end=(j+1)*duration/parts.length;const b=plan(line.slice(0,1500),Math.max(1,Math.round(end-start)),orientation);b.duration=end-start;b.seed=seedFor(line);b.style=["cinematic","puppet","horror"].includes(style)?style:"cinematic";if(b.style==="puppet"&&typeof puppetPlan==="function")b.puppet=puppetPlan(line,b);return {start,end,blueprint:b}});
}
function sceneAt(scenes,t){return scenes.find(s=>t<s.end)||scenes[scenes.length-1]}
function mimeFor(MediaRecorder){return ["video/mp4","video/webm;codecs=vp8,opus","video/webm"].find(x=>MediaRecorder.isTypeSupported(x))||null}
async function makeAudio(script,duration,narration=[]){
 const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error("Browser audio synthesis unsupported.");
 const ac=new C();let nodes=[];try{await ac.resume();const dest=ac.createMediaStreamDestination(),master=ac.createGain();master.gain.value=.32;master.connect(dest);
 const clips=[];
 for(const item of narration){const buffer=await ac.decodeAudioData(await item.blob.arrayBuffer());const timing=SceneNarration.fit(item.start,item.end,buffer.duration);clips.push({buffer,timing});}
 const horror=/horror|fear|dark|suspense|ghost/i.test(script),notes=horror?[110,116.54,164.81]:[130.81,164.81,196];
 master.gain.value=clips.length?.10:.32;
 const voiceBus=ac.createGain(),compressor=ac.createDynamicsCompressor();voiceBus.gain.value=.85;voiceBus.connect(compressor).connect(dest);
 let started=false;
 function start(){
  if(started)throw Error("Audio already started.");started=true;
  const at=ac.currentTime+.04;
  for(let i=0;i<notes.length;i++){const osc=ac.createOscillator(),g=ac.createGain();osc.type=i===0?"sine":"triangle";osc.frequency.value=notes[i];g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.055/(i+1),at+.15);g.gain.setValueAtTime(.055/(i+1),at+Math.max(.16,duration-.15));g.gain.linearRampToValueAtTime(0,at+duration);osc.connect(g).connect(master);osc.start(at);osc.stop(at+duration+.05);nodes.push(osc)}
  const buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*.15;const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();noise.buffer=buffer;noise.loop=true;filter.type="lowpass";filter.frequency.value=horror?220:480;gain.gain.value=.018;noise.connect(filter).connect(gain).connect(master);noise.start(at);noise.stop(at+duration+.05);nodes.push(noise);
  for(const clip of clips){const src=ac.createBufferSource();src.buffer=clip.buffer;src.connect(voiceBus);src.start(at+clip.timing.start);nodes.push(src)}
  return at;
 }
 return {ac,stream:dest.stream,start,narrated:clips.length,close:async()=>{for(const node of nodes)try{node.stop()}catch{};dest.stream.getTracks().forEach(t=>t.stop());await ac.close()}};
 }catch(e){await ac.close();throw e}
}
async function recordLocal({script,duration,canvas,signal,onProgress,style="cinematic",orientation="Portrait",narration=[]}){
 const scenes=compileScenes(script,duration,style,orientation);
 const usesHeritage=scenes.some(s=>s.blueprint.style==="layered");
 if(usesHeritage)await LayeredHeritage.prepare();
 if(!window.MediaRecorder||!canvas.captureStream)throw Error("This browser does not support local video export.");
 const mime=mimeFor(MediaRecorder);if(!mime)throw Error("No supported video encoder.");
 if(document.hidden||signal.aborted)throw Error("Keep the studio visible.");
 let audio,stream,rec,raf,timer,abort,visibility,err;const chunks=[];let bytes=0;
 try{
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable.");const startBench=performance.now();const bench=frameDimensions({short:360},orientation);canvas.width=bench.width;canvas.height=bench.height;for(let i=0;i<5;i++)render(ctx,canvas.width,canvas.height,scenes[0].blueprint,i*.03);ctx.getImageData(0,0,1,1);const p=profile((performance.now()-startBench)/5,navigator.deviceMemory||0,navigator.hardwareConcurrency||0);const dims=frameDimensions(p,orientation,usesHeritage);canvas.width=dims.width;canvas.height=dims.height;
 render(ctx,canvas.width,canvas.height,scenes[0].blueprint,0);
 for(const item of narration){const s=scenes[item.index];if(!s||Math.abs(s.start-item.start)>.001||Math.abs(s.end-item.end)>.001)throw Error("Narration scene timings have changed.");}
 audio=await makeAudio(script,duration,narration);
 if(signal.aborted||document.hidden)throw Error("Generation cancelled.");
 stream=canvas.captureStream(p.fps);for(const track of audio.stream.getAudioTracks())stream.addTrack(track);
 rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.min(canvas.width,canvas.height)>=720?2200000:1200000,audioBitsPerSecond:64000});
 const finished=new Promise(resolve=>{rec.onstop=resolve;rec.onerror=()=>{err=Error("Recording failed.");resolve()}});
 rec.ondataavailable=e=>{if(e.data.size){bytes+=e.data.size;if(bytes>48*1024*1024){err=Error("Output exceeded memory limit.");return}chunks.push(e.data)}};
 rec.start(1000);const audioStart=audio.start();
 await new Promise((resolve,reject)=>{abort=()=>reject(Error("Generation cancelled."));visibility=()=>{if(document.hidden)reject(Error("Tab hidden; recording cancelled."))};signal.addEventListener("abort",abort,{once:true});document.addEventListener("visibilitychange",visibility);timer=setTimeout(()=>reject(Error("Recording timeout.")),(duration+15)*1000);let last=-Infinity;function tick(now){try{if(err)throw err;if(signal.aborted)throw Error("Generation cancelled.");const elapsed=Math.min(duration,Math.max(0,audio.ac.currentTime-audioStart));if(now-last>=1000/p.fps-2||elapsed===duration){const scene=sceneAt(scenes,elapsed);render(ctx,canvas.width,canvas.height,scene.blueprint,elapsed-scene.start);last=now;onProgress(Math.floor(elapsed/duration*100),scenes.indexOf(scene)+1,scenes.length)}if(elapsed>=duration)resolve();else raf=requestAnimationFrame(tick)}catch(e){reject(e)}}raf=requestAnimationFrame(tick)});
 rec.stop();clearTimeout(timer);await Promise.race([finished,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Encoder did not finish.")),5000)})]);if(err)throw err;const blob=new Blob(chunks,{type:rec.mimeType||mime});if(!blob.size)throw Error("Empty recording.");return {blob,count:scenes.length,width:canvas.width,height:canvas.height,narrated:audio.narrated};
 }finally{clearTimeout(timer);cancelAnimationFrame(raf);if(abort)signal.removeEventListener("abort",abort);if(visibility)document.removeEventListener("visibilitychange",visibility);if(rec&&rec.state!=="inactive")try{rec.stop()}catch{};if(stream)stream.getTracks().forEach(t=>t.stop());if(audio)try{await audio.close()}catch{}}
}

/* Original anime-inspired cel-shaded vector character; no external assets.
 * One consistent character and stylized park/sky staging, not neural video.
 */
const Anime2D=(()=>{
 const A=ActionCore,{clamp,ease}=A,FLOOR=350;
 function compile(script,duration){
  const heading=/(?:^|\n)\s*(?:#{1,6}\s*)?(?:\*\*)?scene\s+\d+\s*(?:\([^)\n]*\))?\s*(?::|[.–—-])\s*(?:\*\*)?/gi;
  const ms=[...script.matchAll(heading)],clean=s=>s.split(/\r?\n/).filter(x=>!/^\s*(?:\*\*)?(?:animation style|art style|style|camera|shot|music|narration|voice|sfx)\s*:/i.test(x)).join(" ").trim();
  const parts=ms.length?ms.map((m,i)=>clean(script.slice(m.index+m[0].length,ms[i+1]?.index??script.length))):[clean(script)];
  if(parts.length>8||parts.length>duration||parts.some(s=>!s||s.length>1500))throw Error("Anime preview accepts one to eight nonempty scenes, up to 1500 characters each.");
  let outfit="navy",x=0;
  return parts.map((s,i)=>{
   if(/\b(?:two|three|2|3)\s+(?:boys|girls|people|characters|friends|warriors)\b|\b(?:girl|woman|female|fight(?:s|ing)?|punch(?:es|ing)?|kick(?:s|ing)?|fly(?:ing)?|flies|swim(?:s|ming)?|dance(?:s|d|ing)?|climb(?:s|ing)?|sit(?:s|ting)?|kneel(?:s|ing)?|read(?:s|ing)?|phone|sword)\b/i.test(s))throw Error("Anime preview currently supports one original male character, standing, walking, running, jumping and waving. Other rigs and interactions are not implemented.");
   const matches=[];
   for(const [kind,re] of [["walk",/\b(?:walk(?:s|ed|ing)?|steps?\s+forward)(?:\s+(?:forward|backward|backwards))?\b/gi],["run",/\b(?:run(?:s|ning)?|ran|sprint(?:s|ed|ing)?)(?:\s+(?:forward|backward|backwards))?\b/gi],["jump",/\b(?:jump(?:s|ed|ing)?|leap(?:s|ed|ing)?|leapt)(?:\s+(?:upward|up|forward|backward|backwards))?\b/gi],["wave",/\b(?:wav(?:e|es|ed|ing))(?:\s+(?:his|the)\s+hand)?\b/gi],["idle",/\b(?:stand(?:s|ing)?|wait(?:s|ing)?|idle)\b/gi]])for(const m of s.matchAll(re))matches.push({kind,at:m.index,actors:[0],dir:/backward/i.test(m[0])?-1:/\b(?:up|upward)\b/i.test(m[0])?0:1});
   matches.sort((a,b)=>a.at-b.at);
   if(!matches.length)throw Error("Anime scene "+(i+1)+": describe a supported action (stand, walk, run, jump, wave).");
   if(matches.length>12)throw Error("Anime preview supports up to twelve action beats per scene.");
   const hue=s.match(/\b(?:wears?|wearing)\s+(?:a\s+)?(navy|black|red|green|blue)\b/i);if(hue)outfit=hue[1].toLowerCase();
   const timeline=A.sequence(matches,{weighted:true}),start=i*duration/parts.length,end=(i+1)*duration/parts.length;
   const startsX=x;for(const e of timeline)x=clamp(x+distance(e),-100,100);
   return {start,end,blueprint:{style:"anime",duration:end-start,anime:{timeline,outfit,startsX,sunset:/\b(?:sunset|dusk|evening)\b/i.test(script)}}};
  });
 }
 function distance(e){return (e.kind==="walk"?64:e.kind==="run"?96:e.kind==="jump"?44:0)*e.dir}
 function pose(b,t){
  const q=clamp(t/Math.max(.01,b.duration)),{event,z}=A.current(b.anime.timeline,q);
  let x=b.anime.startsX,lift=0,crouch=0,stride=0,wave=0,lean=0;
  for(const e of b.anime.timeline){
   if(q<e.start)break;
   const s=A.sample(e,q);
   if(e.kind==="walk"){x=clamp(x+distance(e)*ease(s.z),-100,100);if(e===event){stride=Math.sin(s.z*Math.PI*4)*Math.sin(s.z*Math.PI);lean=.035*stride;}}
   if(e.kind==="run"){const r=A.burst("run",e,q,b.duration);x=clamp(x+distance(e)*r.progress,-100,100);if(e===event){stride=r.stride*Math.sin(Math.PI*r.k);lean=.16*r.energy*e.dir;}}
   if(e.kind==="jump"){const j=A.jump(e,q,b.duration);x=clamp(x+distance(e)*j.progress,-100,100);if(e===event){lift=65*j.lift;crouch=14*j.pre+18*j.land;stride=.48*j.lift;lean=.08*j.lift;}}
   if(e.kind==="wave"&&e===event)wave=A.basic("wave",z).wave;
  }
  const pelvis={x,y:FLOOR-125+crouch-lift},legs=[-1,1].map(side=>{
   const hip={x:x+side*12,y:pelvis.y+6};
   const dx=side*stride*(event.kind==="run"?33:22);
   const ankle={x:x+side*16+dx,y:FLOOR-7-lift-Math.max(0,dx)*.36};
   const knee=A.legJoint(hip,ankle,61,62,1);
   return {hip,knee,ankle,sole:ankle.y+7};
  });
  const shoulderY=pelvis.y-81,shoulderX=x+Math.sin(lean)*65;
  const arms=[-1,1].map(side=>{
   const shoulder={x:shoulderX+side*27,y:shoulderY+5};
   const active=side===1&&wave>0;
   const wrist=active?{x:shoulder.x+22+8*Math.sin(z*8*Math.PI),y:shoulder.y+48-96*wave}:{x:shoulder.x+side*7-side*stride*30,y:shoulder.y+79-16*Math.abs(stride)};
   const elbow=A.legJoint(shoulder,wrist,43,41,side);
   return {shoulder,elbow,wrist};
  });
  return {kind:event.kind,z,x,lift,crouch,stride,wave,lean,pelvis,legs,arms,shoulderX,shoulderY,blink:Math.abs((t%3.4)-3.1)<.085};
 }
 function draw(ctx,w,h,b,t){
  const p=pose(b,t),ink="#252739",skin="#f5c6aa",skinDark="#d99b87",hair="#283049",hairLight="#48546b",pants="#424c64",darkPants="#30384d",jacket={navy:"#354d77",blue:"#486b9e",black:"#343947",red:"#92474e",green:"#476d64"}[b.anime.outfit],shadow="#24344c",u=Math.min(w/390,h/420);
  function path(cmd,fill,stroke=ink,lw=1.45){ctx.beginPath();for(const [op,...args] of cmd){if(op==="M")ctx.moveTo(...args);else if(op==="L")ctx.lineTo(...args);else if(op==="Q")ctx.quadraticCurveTo(...args);else if(op==="C")ctx.bezierCurveTo(...args);else if(op==="Z")ctx.closePath()}if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke()}}
  function poly(pts,fill,stroke=ink,lw=1.45){path([["M",...pts[0]],...pts.slice(1).map(a=>["L",...a]),["Z"]],fill,stroke,lw)}
  function line(x,y,X,Y,col=ink,lw=1.2){path([["M",x,y],["L",X,Y]],null,col,lw)}
  function oval(x,y,rx,ry,col,edge=null,lw=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=lw;ctx.stroke()}}
  function segment(a,b,widthA,widthB,col,shade){
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.001,Math.hypot(dx,dy)),nx=-dy/d,ny=dx/d;
   poly([[a.x+nx*widthA,a.y+ny*widthA],[b.x+nx*widthB,b.y+ny*widthB],[b.x-nx*widthB,b.y-ny*widthB],[a.x-nx*widthA,a.y-ny*widthA]],col);
   poly([[a.x,a.y],[b.x,b.y],[b.x-nx*widthB,b.y-ny*widthB],[a.x-nx*widthA,a.y-ny*widthA]],shade,null);
  }
  const sky=b.anime.sunset?"#f4c5b0":"#b6d9ed",far=b.anime.sunset?"#a4a2b8":"#91b6c6";
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h*.5-190*u);ctx.scale(u,u);
  oval(125,85,36,36,b.anime.sunset?"#fff0cd":"#fff9e1");
  for(let i=0;i<5;i++){const cx=-250+i*135;oval(cx,62+(i%2)*37,48,10,"#f4f1ee");oval(cx+32,59+(i%2)*37,31,13,"#f4f1ee");}
  poly([[-w/u,220],[-200,150],[-80,202],[48,140],[160,211],[275,158],[w/u,219],[w/u,350],[-w/u,350]],far,null);
  ctx.fillStyle="#879b94";ctx.fillRect(-w/u,255,w/u*2,95);
  for(let i=-4;i<=4;i++){const x=i*97,y=248+(Math.abs(i)%2)*15;ctx.fillStyle="#646e70";ctx.fillRect(x-4,y-65,8,77);oval(x,y-74,29,42,"#627f82");oval(x-12,y-85,19,28,"#7c9992");}
  ctx.fillStyle="#c6c6c2";ctx.fillRect(-w/u,312,w/u*2,h/u);line(-w/u,312,w/u,312,"#8b9a9c",2);
  for(let i=-6;i<=6;i++)line(i*94,350,i*128,420,"#b0b0ad",1);
  oval(p.x,FLOOR+2,Math.max(15,31-p.lift*.15),4,"#565a6444");
  // Articulated trouser legs and grounded shoes.
  for(const leg of p.legs){segment(leg.hip,leg.knee,12,9,pants,darkPants);oval(leg.knee.x,leg.knee.y,9,8,pants);segment(leg.knee,leg.ankle,9,6,pants,darkPants);
   const {x,y}=leg.ankle;path([["M",x-7,y-7],["L",x+6,y-7],["L",x+12,y-2],["Q",x+18,y-1,x+18,y+4],["L",x+17,y+6],["L",x-8,y+6],["Z"]],"#30394a");line(x-7,y+3,x+16,y+3,"#c8ced1",1.3);}
  // Back arm, tapered torso and front arm.
  function sleeve(a){segment(a.shoulder,a.elbow,10,8,jacket,shadow);oval(a.elbow.x,a.elbow.y,7.6,7.6,jacket);segment(a.elbow,a.wrist,8,5.5,jacket,shadow);oval(a.wrist.x,a.wrist.y+3,5,8,skin,ink,1);line(a.wrist.x+2,a.wrist.y+1,a.wrist.x+2,a.wrist.y+7,skinDark,.8);}
  sleeve(p.arms[0]);
  ctx.save();ctx.translate(p.shoulderX,p.shoulderY);
  const hipX=p.pelvis.x-p.shoulderX,hipY=p.pelvis.y-p.shoulderY;
  path([["M",-23,0],["Q",-18,-7,-10,-9],["L",12,-9],["Q",21,-6,27,1],["L",21,38],["L",hipX+18,hipY+5],["Q",hipX,hipY+10,hipX-21,hipY+3],["L",-23,37],["Z"]],jacket);
  poly([[-23,4],[-9,8],[-11,43],[hipX-4,hipY+6],[hipX-21,hipY+3],[-23,37]],shadow,null);
  poly([[-10,-8],[0,12],[12,-8],[8,30],[-4,32]],"#f2f0e9");
  poly([[-15,-8],[-20,5],[-7,24],[-10,4],[0,12]],"#6a809e");
  poly([[13,-8],[21,4],[8,25],[10,4],[0,12]],"#6a809e");
  line(1,22,hipX+1,hipY+3,"#202c45",1.5);for(let i=0;i<3;i++)oval(hipX*.5+3,36+i*14,1.6,1.6,"#c4c9ce");
  line(-17,48,-7,45,"#8494ac");line(9,46,19,50,"#8494ac");line(-20,hipY-4,hipX+18,hipY-3,shadow);
  // Neck and original anime face (angular chin, layered fringe, iris highlights).
  path([["M",-9,-22],["L",10,-22],["L",11,-7],["L",1,3],["L",-10,-6],["Z"]],skin);poly([[-9,-22],[10,-22],[10,-12],[-7,-9]],skinDark,null);
  ctx.translate(0,-47);
  path([["M",-27,-15],["Q",-31,-43,-6,-47],["Q",25,-50,31,-25],["L",30,9],["L",19,20],["L",-24,15],["Z"]],hair);
  oval(-24,0,5,9,skin,ink);oval(24,0,5,9,skin,ink);
  path([["M",-24,-22],["Q",0,-35,23,-22],["L",22,4],["Q",20,15,10,22],["L",1,27],["Q",-10,24,-20,14],["L",-24,4],["Z"]],skin);
  path([["M",17,-16],["L",22,-3],["Q",21,15,10,22],["L",1,27],["L",10,12],["Z"]],skinDark,null);
  for(const ex of [-11,10]){
   if(p.blink){line(ex-7,-2,ex+7,-3,ink,1.7);continue}
   path([["M",ex-8,-4],["Q",ex,-10,ex+8,-4],["Q",ex+7,3,ex,4],["Q",ex-5,4,ex-8,-4],["Z"]],"#fffdf6",ink,1);
   oval(ex+1,-2,3.9,5.5,"#526f85");oval(ex+1,-2,2,3.6,"#27364b");oval(ex-1,-4,1.6,1.8,"#fff");line(ex-8,-4,ex+8,-5,ink,1.9);line(ex-7,-11,ex+6,-12,ink,1.4);
  }
  path([["M",2,0],["L",4,8],["L",0,9]],null,"#a97064",.9);
  path([["M",-6,15],["Q",0,17,7,14]],null,"#8c5554",1.1);
  // Hair crown and distinct locks, thin highlight strokes.
  path([["M",-28,-11],["L",-33,-29],["L",-22,-42],["L",-24,-48],["L",-9,-45],["L",4,-53],["L",7,-47],["L",25,-47],["L",23,-42],["L",34,-31],["L",28,-5],["L",20,-17],["L",11,-12],["L",15,-28],["L",0,-15],["L",-1,-25],["L",-13,-11],["L",-12,-25],["L",-23,-10],["Z"]],hair);
  path([["M",-27,-31],["L",-11,-42],["L",3,-45],["L",-5,-35],["L",-18,-26],["L",-15,-34],["Z"]],hairLight,null);
  path([["M",8,-43],["Q",21,-42,26,-31],["L",14,-37]],null,hairLight,2.4);
  ctx.restore();
  sleeve(p.arms[1]);
  ctx.restore();
 }
 return {compile,pose,draw};
})();
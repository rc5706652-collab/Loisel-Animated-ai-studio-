/* Original flat, outlined comedy cartoon rigs. No external assets or model downloads. */
const Comedy2D=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},pulse=(x,a,b)=>x>a&&x<b?Math.sin(Math.PI*(x-a)/(b-a))**2:0;
 function compile(script,duration){
  // A style or camera preamble is metadata, not an extra scene. Accept common
  // plain-text and Markdown scene headings, including scene ranges in parentheses.
  const heading=/(?:^|\n)\s*(?:#{1,6}\s*)?(?:\*\*)?scene\s+\d+\s*(?:\([^)\n]*\))?\s*(?::|[.–—-])\s*(?:\*\*)?/gi;
  const matches=[...script.matchAll(heading)];
  const stripDirections=s=>s.split(/\r?\n/).filter(line=>!/^\s*(?:\*\*)?(?:animation style|art style|style|visual style|camera|shot|cinematography|voice|narration|audio|music|sfx|sound effects|aspect ratio|duration)\s*[:：]/i.test(line)).join("\n").trim();
  const preamble=matches.length?script.slice(0,matches[0].index):"";
  const parts=matches.length?matches.map((m,i)=>stripDirections(script.slice(m.index+m[0].length,matches[i+1]?.index??script.length))):[stripDirections(script)];
  if(parts.some(s=>!s))throw Error("A scene is empty. Describe what the character does inside each scene.");
  if(parts.length>8||parts.length>duration||parts.some(s=>s.length>1500))throw Error("Comedy 2D supports up to eight explicit scenes, maximum 1500 characters each.");
  let holding=false,elapsedHours=0,posture=0,facing=1;let setting="room",props={book:false,laptop:false,phone:false,chair:false,desk:false},color="blue";
  const sharedHue=preamble.match(/\b(?:wears?|wearing|shirt is)\s+(?:a\s+)?(blue|green|red|yellow)\b/i);if(sharedHue)color=sharedHue[1].toLowerCase();
  return parts.map((text,i)=>{
   const s=text.toLowerCase();
   if(/\b(?:classroom|college classroom)\b/.test(s))setting="classroom";else if(/\b(?:bedroom|study room|room|home)\b/.test(s))setting="room";else if(/\b(?:office|workplace)\b/.test(s))setting="office";
   for(const [key,re] of Object.entries({book:/\b(?:book|textbook|study|studying)\b/,laptop:/\b(?:laptop|computer)\b/,phone:/\b(?:phone|mobile|scroll|scrolling|memes?)\b/,chair:/\b(?:chair|desk|student|study|office|seated)\b/}))if(re.test(s))props[key]=true;
   const hue=s.match(/\b(?:wears?|wearing|shirt is)\s+(?:a\s+)?(blue|green|red|yellow)\b/);if(hue)color=hue[1];
   const movement=[...s.matchAll(/\b(?:walk(?:s|ed|ing)?|run(?:s|ning)?|ran|sprint(?:s|ed|ing)?|jump(?:s|ed|ing)?|leap(?:s|ed|ing)?|leapt)(?:\s+(?:forward|upward|up|backward|backwards|back))?\b/g)].map(m=>({at:m.index,kind:/^(?:jump|leap)/.test(m[0])?"jump":/^(?:run|ran|sprint)/.test(m[0])?"run":"advance",dir:/\bback(?:ward[s]?)?\b/.test(m[0])?-1:/\b(?:up|upward)\b/.test(m[0])?0:1}));movement.push(...ActionCore.basicMatches(s));movement.sort((a,b)=>(a.at??0)-(b.at??0));const actions=movement.map(e=>e.kind);
   if(/\b(?:study|studies|studying|reads?|reading|read|turns? (?:a |the )?pages?|page turning|revises?|revision)\b/.test(s)||/\b(?:book|textbook|notebook)\b/.test(s)&&/\b(?:opens?|opening|sits?|sitting|seated|looks? down|holds?|holding)\b/.test(s))actions.push("study");
   if(/\b(?:vibrates?|buzz(?:es|ing)?|notification|rings?)\b/.test(s))actions.push("buzz");
   if(/\b(?:picks? up|picking up|grabs?|reaches? for)\b/.test(s)&&/\b(?:phone|mobile)\b/.test(s)||actions.includes("buzz"))actions.push("pickup");
   if(/\b(?:scrolls?|scrolling|memes?|reels?|swipes?|swiping|short videos?|doomscroll(?:s|ing)?)\b/.test(s))actions.push("scroll");
   const beforeElapsed=elapsedHours;const hours=s.match(/\b(three|3|two|2|one|1|four|4)\s+hours?\b/);if(hours||/\b(?:looks? at|sees?|checks?)\s+(?:the\s+)?clock\b/.test(s)){actions.push("clock");if(hours)elapsedHours=({one:1,two:2,three:3,four:4}[hours[1]]||Number(hours[1]));}
   if(/\b(?:notices?|realizes?|realises?|shock(?:ed)?|surpris(?:ed|e)|hours? (?:have )?passed|eyes widen)\b/.test(s)||actions.includes("clock")&&actions.includes("fall"))actions.push("shock");
   if(/\b(?:falls?|falling|trips?|slips?|collapse[sd]?)\b/.test(s)){if(actions.includes("clock")&&!actions.includes("shock"))actions.push("shock");actions.push("fall");}
   if(/\b(?:laughs?|laughing|giggles?)\b/.test(s))actions.push("laugh");
   if(/\b(?:angry|furious|rage)\b/.test(s))actions.push("angry");
   if(/\b(?:confused|confusion|puzzled)\b/.test(s))actions.push("confused");
   if(!actions.length&&/\b(?:sits?|sitting|seated|stands?|standing|waits?|waiting|idle)\b/.test(s)&&!/\b(?:fly|flies|flying|fight|fights|dances?|dancing|runs?|running|jumps?|jumping)\b/.test(s)){actions.push("idle");if(/\b(?:sits?|sitting|seated)\b/.test(s))props.chair=true;}
   if(!actions.length)throw Error("Comedy scene "+(i+1)+": no supported character action found. Describe reading a book, sitting, phone pickup, scrolling reels, looking at the clock, shock, falling or another supported action. Style and camera directions alone are not scenes.");
   if(/\b(?:two|three|four|2|3|4)\s+(?:students|characters|people|friends|workers)\b|\b(?:friend|teacher|boss|classmate|colleague)\b/.test(s))throw Error("Comedy preview currently supports one character per scene.");
   if(actions.includes("fall")||actions.includes("study")||actions.includes("sit_down"))props.chair=true;
   if(actions.includes("study"))props.book=true;
   if(props.book||props.laptop||/\b(?:desk|table)\b/.test(s)||actions.includes("buzz")&&props.chair)props.desk=true;
   if(actions.some(x=>["buzz","pickup","scroll"].includes(x)))props.phone=true;
   const timeline=ActionCore.sequence(actions.map((kind,i)=>({kind,actors:[0],weight:({clock:1.15,shock:1.05,fall:1.2,buzz:.85,pickup:1.15}[kind]||1),dir:movement[i]?.dir??1})),{weighted:true});
   if(actions.length===1&&actions[0]==="idle"&&/\b(?:sits?|sitting|seated)\b/.test(s))posture=1;
   if(actions.length===1&&actions[0]==="idle"&&/\b(?:stands?|standing)\b/.test(s))posture=0;
   const startsHolding=holding,startsPosture=posture,startsFacing=facing;
   for(const k of actions){if(k==='sit_down'||k==='study')posture=1;else if(k==='kneel')posture=2;else if(['stand_up','advance','run','jump','fall'].includes(k))posture=0;if(k==='turn')facing*=-1;}if(actions.some(x=>["pickup","scroll"].includes(x)))holding=true;if(actions.includes("fall"))holding=false;
   const start=i*duration/parts.length,end=(i+1)*duration/parts.length;
   return {start,end,blueprint:{style:"comedy",duration:end-start,comedy:{setting,props:{...props},color,actions,timeline,startsHolding,startsPosture,startsFacing,elapsedBefore:beforeElapsed,elapsed:elapsedHours||null}}};
  });
 }
 function pose(b,t){
  const q=clamp(t/Math.max(.01,b.duration)),a=b.comedy.actions,{index:idx,event,z}=ActionCore.current(b.comedy.timeline,q),kind=event.kind,e=pulse(z,.12,.88),hit=pulse(z,.26,.55),after=ease((z-.38)/.37);
  let eyes=1,mouth="smile",tilt=0,sx=1,sy=1,drop=0,arm=0,shake=0,zoom=1,phone=0,blink=0;
  const prior=a.slice(0,idx),elapsedShown=kind==="clock"||prior.includes("clock")?b.comedy.elapsed||0:b.comedy.elapsedBefore||0,held=b.comedy.startsHolding||prior.some(x=>["pickup","scroll"].includes(x));let grip=held?1:0,read=0,turn=0,swipe=0,clock=0,gazeX=3,gazeY=0,travel=0,stride=0,lift=0,locomotion=false,bend=0,kneel=0,sitting=0,turnScale=b.comedy.startsFacing??1,wave=0,stretch=0;
  let posture=b.comedy.startsPosture??0;for(const k of prior){if(k==='sit_down'||k==='study')posture=1;else if(k==='kneel')posture=2;else if(['stand_up','advance','run','jump','fall'].includes(k))posture=0;if(k==='turn')turnScale*=-1;}
  sitting=posture===1?1:0;kneel=posture===2?1:0;
  for(const ev of b.comedy.timeline){if(q<ev.start)continue;const sample=ActionCore.sample(ev,q);if(ev.kind==="advance"){travel+=78*ev.dir*ease(sample.z);if(ev===event){stride=Math.sin(sample.z*Math.PI*4)*Math.sin(Math.PI*sample.z);locomotion=true;}}else if(ev.kind==="run"){const r=ActionCore.burst("run",ev,q,b.duration);travel+=95*ev.dir*r.progress;if(ev===event){stride=r.stride*Math.sin(Math.PI*r.k);tilt=.14*r.energy*ev.dir;locomotion=true;}}else if(ev.kind==="jump"){const j=ActionCore.jump(ev,q,b.duration);travel+=65*ev.dir*j.progress;if(ev===event){lift=82*j.lift;sy=1-.13*j.pre-.16*j.land;stride=.7*j.lift;locomotion=true;}}}travel=clamp(travel,-100,100);
  if(["sit_down","stand_up","crouch","kneel","turn","wave","stretch"].includes(kind)){
   const s=ActionCore.basic(kind,z);
   if(kind==="sit_down"){sitting=s.bend;kneel=0;}
   if(kind==="stand_up"){sitting=posture===1?s.bend:0;kneel=posture===2?s.bend:0;}
   if(kind==="crouch")bend=s.bend;
   if(kind==="kneel"){kneel=s.bend;sitting=0;}
   if(kind==="turn")turnScale*=Math.sign(s.yaw||1)*Math.max(.16,Math.abs(s.yaw));
   if(kind==="wave")wave=s.wave;if(kind==="stretch")stretch=s.stretch;
  }
  if(kind==="study")sitting=1;
  if(kind==="fall")sitting=posture===1||b.comedy.props.chair?1:0;
  if(locomotion){sitting=0;kneel=0;}
  if(kind==="idle"){mouth="flat";blink=pulse((t*.8)%1,.84,.99);}
  if(kind==="study"){mouth="flat";read=1;turn=pulse((t*.72)%1,.28,.90);gazeX=5;gazeY=7;tilt=.10;grip=0;}
  if(kind==="buzz"){gazeX=8;gazeY=5;phone=pulse(z,.12,.75)*Math.sin(t*48);eyes=1+.55*e;mouth=e>.25?"o":"flat";zoom=1+.12*hit;tilt=-.08*e;}
  if(kind==="pickup"){grip=ease(z/.75);gazeX=7;gazeY=4;mouth="o";}
  if(kind==="scroll"){grip=1;swipe=pulse((t*2)%1,.15,.85);mouth="grin";eyes=.85;gazeX=6;gazeY=6;tilt=.10;blink=pulse((t*1.3)%1,.88,.99);}
  if(kind==="clock"){clock=ease((z-.16)/.22)*(1-ease((z-.84)/.16));gazeX=8;gazeY=-8;tilt=-.09*ease(z/.16);mouth="flat";}
  if(kind==="shock"&&prior.includes("clock")){gazeX=6;gazeY=-6;}
  if(kind==="shock"){const disbelief=prior.includes("clock")?ease(z/.14):e;eyes=1+1.0*disbelief;mouth="o";sx=1-.09*hit;sy=1+.17*hit;zoom=1+.25*(prior.includes("clock")?ease(z/.20)*(1-ease((z-.80)/.20)):hit);arm=.9*e;shake=.5*hit;}
  if(kind==="fall"){eyes=1+.8*(1-after);mouth="o";tilt=-1.35*after;drop=95*after;arm=.85*(1-after);sx=1+.12*pulse(z,.76,1);sy=1-.20*pulse(z,.76,1);shake=pulse(z,.7,.95);}
  if(kind==="laugh"){eyes=.65;mouth="laugh";sy=1+.055*Math.sin(t*15)*e;tilt=.06*Math.sin(t*13)*e;arm=.25*e;}
  if(kind==="angry"){eyes=.8;mouth="angry";shake=.45*e;tilt=-.04*e;arm=.55*e;}
  if(kind==="confused"){eyes=.85;mouth="flat";tilt=.16*e;arm=.3*e;}
  return {kind,z,eyes,mouth,tilt,sx,sy,drop,arm,shake,zoom,phone,blink,grip,read,turn,swipe,clock,gazeX,gazeY,elapsedShown,travel,stride,lift,locomotion,bend,kneel,sitting,turnScale,wave,stretch};
 }
 // Stage units, independent of canvas size. Shoe outline is part of contact.
 const FLOOR_Y=146,SEAT_Y=100,SHOE_RY=9,SHOE_STROKE=3;
 function groundedRig(p){
  const sit=clamp(p.sitting),kneel=clamp(p.kneel),bend=clamp(p.bend),fall=p.kind==="fall";
  const baseX=-27+p.travel,root={x:baseX-23*sit+(fall?-62*ease((p.z-.38)/.37):0),y:14+24*sit+30*bend+43*kneel+p.drop-p.lift};
  const angle=p.tilt,sx=p.sx*p.turnScale,sy=p.sy,cs=Math.cos(angle),sn=Math.sin(angle);
  const world=(x,y)=>({x:root.x+cs*x*sx-sn*y*sy,y:root.y+sn*x*sx+cs*y*sy});
  const legs=[-1,1].map(side=>{
   const hip=world(side===-1?-21:23,49);
   const swing=p.locomotion?side*32*p.stride:0;
   // For standing, squatting and sit/stand transitions the sole remains on the floor.
   // While walking/running the forward swing foot can lift; the other is planted.
   const raised=p.locomotion&&p.kind!=="jump"?Math.max(0,swing)*.45:0;
   const airborne=p.kind==="jump"?p.lift:0;
   const ankle=fall&&p.drop>1?world(side===-1?-7:55,110):{x:baseX+side*23+swing*p.turnScale,y:FLOOR_Y-SHOE_RY-SHOE_STROKE/2-raised-airborne};
   // Kneel folds the rear shins under the body while keeping feet at floor height.
   if(kneel>.01&&!fall)ankle.x-=kneel*(side===-1?25:12)*Math.sign(p.turnScale);
   const knee=ActionCore.legJoint(hip,ankle,42,43,Math.sign(p.turnScale));
   return {hip,knee,ankle,sole:ankle.y+SHOE_RY+SHOE_STROKE/2};
  });
  return {root,angle,sx,sy,legs,seat:SEAT_Y,floor:FLOOR_Y,hipContact:world(0,62)};
 }
 function draw(ctx,w,h,b,t){
  const p=pose(b,t),rig=groundedRig(p),c=b.comedy,ink="#252538",paper="#fff8e9",skin="#ffc49a",shirt={blue:"#6b9ded",green:"#8cbd76",red:"#ea7775",yellow:"#f5ca55"}[c.color],u=Math.min(w/480,h/430);
  function line(x,y,X,Y,width=4,col=ink){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap="round";ctx.stroke()}
  function shape(points,fill,width=3){ctx.beginPath();ctx.moveTo(...points[0]);for(const a of points.slice(1))ctx.lineTo(...a);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.lineJoin="round";ctx.stroke()}
  function oval(x,y,rx,ry,color,edge=true,width=3){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(edge){ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke()}}
  function rect(x,y,W,H,r,fill,edge=true){ctx.beginPath();ctx.roundRect(x,y,W,H,r);ctx.fillStyle=fill;ctx.fill();if(edge){ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke()}}
  ctx.fillStyle="#f8e9d4";ctx.fillRect(0,0,w,h);
  ctx.save();const zoom=p.clock?1+p.clock*2.8:p.zoom;ctx.translate(w/2+Math.sin(t*66)*u*2*p.shake,h*.51);ctx.scale(u*zoom,u*zoom);ctx.translate(-166*p.clock,154*p.clock);
  ctx.fillStyle=c.setting==="classroom"?"#d7e9e0":c.setting==="office"?"#e4e4f5":"#f7e6ca";ctx.fillRect(-w/u,-h/u,w/u*2,h/u*2);
  ctx.fillStyle="#d9b998";ctx.fillRect(-w/u,124,w/u*2,h/u);line(-w/u,124,w/u,124,3,"#ac8971");
  if(c.setting==="classroom"){rect(-220,-192,125,82,5,"#71998b");line(-200,-166,-120,-166,3,paper);line(-200,-150,-147,-150,3,paper);}
  else{rect(-205,-182,110,100,6,"#fff7e5");rect(-195,-172,90,80,2,"#a9d3ef",false);line(-150,-172,-150,-92,3,"#fff7e5");line(-195,-132,-105,-132,3,"#fff7e5");}
  const hourAngle=Math.PI*.5+p.elapsedShown*Math.PI/6;oval(166,-154,31,31,paper);for(let j=0;j<12;j++){const a=j*Math.PI/6;line(166+24*Math.sin(a),-154-24*Math.cos(a),166+27*Math.sin(a),-154-27*Math.cos(a),1.5);}line(166,-154,166,-176,2.5);line(166,-154,166+15*Math.sin(hourAngle),-154-15*Math.cos(hourAngle),4);oval(166,-154,2,2,ink,false);
  oval(rig.root.x,FLOOR_Y+1,Math.max(32,68-p.lift*.35),7,"#b28d7755",false);
  if(c.props.chair){ctx.save();ctx.translate(-33,SEAT_Y);ctx.rotate(p.kind==="fall"?p.tilt*.34:0);rect(-40,-101,65,105,12,"#e2a461");line(-30,12,-41,FLOOR_Y-SEAT_Y-3,6);line(30,12,40,FLOOR_Y-SEAT_Y-3,6);rect(-45,0,90,12,5,"#b87d4e");ctx.restore()}
  // Cartoon character: continuous pose transforms, original drawn face and limbs.
  for(const leg of rig.legs){const {hip,knee,ankle}=leg;line(hip.x,hip.y,knee.x,knee.y,15,ink);line(knee.x,knee.y,ankle.x,ankle.y,15,ink);line(hip.x,hip.y,knee.x,knee.y,10,"#565970");line(knee.x,knee.y,ankle.x,ankle.y,10,"#565970");oval(ankle.x,ankle.y,19,SHOE_RY,"#454659");}
  ctx.save();ctx.translate(rig.root.x,rig.root.y);ctx.rotate(rig.angle);ctx.scale(rig.sx,rig.sy);
  rect(-43,-39,86,101,26,shirt);
  // Book and phone positions are in the same local transform as the hands.
  function armTo(sx,sy,ex,ey,hx,hy){line(sx,sy,ex,ey,14,ink);line(ex,ey,hx,hy,14,ink);line(sx,sy,ex,ey,8,shirt);line(ex,ey,hx,hy,8,shirt);oval(hx,hy,8,9,skin);}
  const grip=p.grip,px=109+(56-109)*grip,py=15+(-15-15)*grip;
  let hx=74-p.arm*14+p.stride*20,hy=24-p.arm*39-p.stride*15;
  if(p.wave){hx=78+15*Math.sin(p.z*8*Math.PI);hy=-78-22*p.wave;}if(p.stretch){hx=65;hy=-100*p.stretch;}
  if(p.read){hx=89;hy=-3-p.turn*20;}
  if(grip>0||p.kind==="pickup"){hx=px-8;hy=py+13;}
  armTo(37,-14,51,22,hx,hy);
  const lx=p.read?63:grip>0?px-1:-66,ly=p.read?5:grip>0?py+5-19*p.swipe:29-p.arm*42;
  armTo(-39,-13,-42,p.stretch?-56:30,p.stretch?-65:lx,p.stretch?-100*p.stretch:ly);
  if(p.read){ctx.save();ctx.translate(0,-21);shape([[49,18],[76,8],[105,18],[105,39],[76,29],[49,39]],"#fff9e7");line(76,8,76,29,2);for(let j=0;j<3;j++){line(54,20+j*5,70,15+j*5,1.2,"#ac8971");line(82,15+j*5,99,20+j*5,1.2,"#ac8971")}if(p.turn>.03)shape([[76,8],[76+26*Math.cos(Math.PI*p.turn),8-19*Math.sin(Math.PI*p.turn)],[76+26*Math.cos(Math.PI*p.turn),29-13*Math.sin(Math.PI*p.turn)],[76,29]],"#fff4d9",1.5);ctx.restore();oval(lx,ly,7,8,skin);oval(hx,hy,7,8,skin);}
  if(grip>0){ctx.save();ctx.translate(px,py);rect(-13,-24,26,48,5,"#36384c");ctx.save();ctx.beginPath();ctx.rect(-9,-19,18,38);ctx.clip();const phase=(t*2)%1,offset=(p.kind==="scroll"?ease((phase-.15)/.70):0)*38,index=p.kind==="scroll"?Math.floor(t*2):0;const colors=["#f1a6a5","#9dd5e7","#8cbd76","#f5ca55"];for(let k=0;k<2;k++){const y=-19+k*38-offset;rect(-9,y,18,38,1,colors[(index+k)%4],false);oval(0,y+13,5,6,"#fff8e9",false);rect(-6,y+22,12,3,1,"#343449",false);rect(-6,y+28,8,2,1,"#fff8e9",false);}ctx.restore();ctx.restore();oval(px-7,py+13,6,7,skin);if(p.kind==="scroll")oval(lx,ly,5,6,skin);}
  oval(-62,-83,12,17,skin);oval(62,-83,12,17,skin);oval(0,-86,64,59,skin);
  shape([[-60,-96],[-62,-129],[-45,-151],[-19,-143],[0,-159],[16,-145],[41,-150],[62,-125],[62,-102],[39,-114],[17,-111],[-7,-125],[-34,-110]],"#343449");
  const eyeH=clamp(14*p.eyes*(1-.85*p.blink),2,28);
  if(p.kind==="laugh"){line(-39,-88,-19,-96,4);line(16,-96,38,-88,4)}
  else{for(const x of [-24,24]){oval(x,-88,17,eyeH,"#fff");oval(x+p.gazeX,-87+p.gazeY,5,Math.min(8,eyeH*.72),ink,false)}}
  const angry=p.kind==="angry";line(-42,-112,-10,angry?-103:-113,5);line(10,angry?-103:-113,42,-112,5);
  if(p.mouth==="o")oval(0,-55,11,15,"#7b3e42");else if(p.mouth==="laugh"||p.mouth==="grin"){oval(0,-57,23,13,"#74363c");rect(-15,-66,30,7,2,"#fff",false)}else if(p.mouth==="angry"||p.mouth==="flat")line(-15,-53,15,-53,4);else{ctx.beginPath();ctx.moveTo(-16,-60);ctx.quadraticCurveTo(0,-44,16,-60);ctx.lineWidth=4;ctx.strokeStyle=ink;ctx.stroke()}
  ctx.restore();
  if(c.props.desk){rect(43,37,176,17,5,"#a87950");line(58,54,51,FLOOR_Y-3.5,7);line(204,54,213,FLOOR_Y-3.5,7)}
  if(c.props.laptop){shape([[108,35],[200,35],[194,-36],[115,-36]],"#68798d");oval(154,0,7,7,"#cbd5e1",false);rect(103,32,104,6,2,"#434b60")}
  if(c.props.book&&!p.read){shape([[46,25],[75,13],[101,25],[102,34],[75,29],[46,35]],"#fff9e7");line(75,13,75,29,2);line(53,25,67,21,2,"#ac8971");line(83,21,95,25,2,"#ac8971")}
  if(c.props.phone&&p.grip===0){ctx.save();ctx.translate(82+p.phone*7,15);ctx.rotate(p.phone*.13-.12);rect(-12,-22,24,44,5,"#36384c");rect(-8,-17,16,32,2,"#bfe8ee",false);for(let k=0;k<3;k++)rect(-6,-13+k*9,12,5,1,["#f1a6a5","#f5ca55","#8cbd76"][k],false);ctx.restore();if(p.kind==="buzz"){for(let k=0;k<2;k++){line(64-k*5,-5,58-k*5,3,2);line(100+k*5,-5,106+k*5,3,2)}}}
  if(p.kind==="shock"||p.kind==="fall"){const a=p.kind==="shock"?pulse(p.z,.15,.85):pulse(p.z,.68,1);if(a>.05){ctx.save();ctx.globalAlpha=a;for(let k=0;k<12;k++){const z=k*Math.PI/6;line(Math.cos(z)*155,Math.sin(z)*155-20,Math.cos(z)*188,Math.sin(z)*188-20,3,"#e79e57")}ctx.restore()}}
  ctx.restore();
 }
 return {compile,pose,draw,groundedRig};
})();
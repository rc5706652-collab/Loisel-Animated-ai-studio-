/* Original flat, outlined comedy cartoon rigs. No external assets or model downloads. */
const Comedy2D=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},pulse=(x,a,b)=>x>a&&x<b?Math.sin(Math.PI*(x-a)/(b-a))**2:0;
 function compile(script,duration){
  const parts=script.split(/(?:^|\n)\s*scene\s+\d+\s*[:.-]\s*/i).map(s=>s.trim()).filter(Boolean);
  if(parts.length>8||parts.length>duration||parts.some(s=>s.length>1500))throw Error("Comedy 2D supports up to eight explicit scenes, maximum 1500 characters each.");
  let setting="room",props={book:false,laptop:false,phone:false,chair:false},color="blue";
  return parts.map((text,i)=>{
   const s=text.toLowerCase();
   if(/\b(?:classroom|college classroom)\b/.test(s))setting="classroom";else if(/\b(?:bedroom|study room|room|home)\b/.test(s))setting="room";else if(/\b(?:office|workplace)\b/.test(s))setting="office";
   for(const [key,re] of Object.entries({book:/\b(?:book|textbook|study|studying)\b/,laptop:/\b(?:laptop|computer)\b/,phone:/\b(?:phone|mobile|scroll|scrolling|memes?)\b/,chair:/\b(?:chair|desk|student|study|office|seated)\b/}))if(re.test(s))props[key]=true;
   const hue=s.match(/\b(?:wears?|wearing|shirt is)\s+(?:a\s+)?(blue|green|red|yellow)\b/);if(hue)color=hue[1];
   const actions=[];
   if(/\b(?:opens?|opening|study|studies|studying|reads?|reading)\b/.test(s))actions.push("study");
   if(/\b(?:vibrates?|buzz(?:es|ing)?|notification|rings?)\b/.test(s))actions.push("buzz");
   if(/\b(?:scrolls?|scrolling|memes?|swipes?)\b/.test(s))actions.push("scroll");
   if(/\b(?:notices?|realizes?|realises?|shock(?:ed)?|surpris(?:ed|e)|hours? (?:have )?passed|eyes widen)\b/.test(s))actions.push("shock");
   if(/\b(?:falls?|falling|trips?|slips?|collapse[sd]?)\b/.test(s))actions.push("fall");
   if(/\b(?:laughs?|laughing|giggles?)\b/.test(s))actions.push("laugh");
   if(/\b(?:angry|furious|rage)\b/.test(s))actions.push("angry");
   if(/\b(?:confused|confusion|puzzled)\b/.test(s))actions.push("confused");
   if(!actions.length)throw Error("Comedy scene "+(i+1)+": use study, phone buzz, scrolling, shock, fall, laugh, anger or confusion. Arbitrary cartoon actions are not supported yet.");
   if(/\b(?:two|three|four|2|3|4)\s+(?:students|characters|people|friends|workers)\b|\b(?:friend|teacher|boss|classmate|colleague)\b/.test(s))throw Error("Comedy preview currently supports one character per scene.");
   if(actions.includes("fall")||actions.includes("study"))props.chair=true;
   if(actions.includes("study"))props.book=true;
   if(actions.includes("buzz")||actions.includes("scroll"))props.phone=true;
   const start=i*duration/parts.length,end=(i+1)*duration/parts.length;
   return {start,end,blueprint:{style:"comedy",duration:end-start,comedy:{setting,props:{...props},color,actions,elapsed:/\b(?:three|3)\s+hours?\b/.test(s)?3:null}}};
  });
 }
 function pose(b,t){
  const q=clamp(t/Math.max(.01,b.duration)),a=b.comedy.actions,n=a.length,idx=Math.min(n-1,Math.floor(q*n)),z=clamp(q*n-idx),kind=a[idx],e=pulse(z,.12,.88),hit=pulse(z,.26,.55),after=ease((z-.38)/.37);
  let eyes=1,mouth="smile",tilt=0,sx=1,sy=1,drop=0,arm=0,shake=0,zoom=1,phone=0,blink=0;
  if(kind==="study"){mouth="smile";arm=.65*e;tilt=.05*e;}
  if(kind==="buzz"){phone=pulse(z,.12,.75)*Math.sin(t*48);eyes=1+.55*e;mouth=e>.25?"o":"flat";zoom=1+.12*hit;tilt=-.08*e;}
  if(kind==="scroll"){arm=.7;phone=.15*Math.sin(t*14);mouth="grin";eyes=.8;tilt=.10;blink=pulse((t*1.3)%1,.88,.99);}
  if(kind==="shock"){eyes=1+1.0*e;mouth=e>.1?"o":"flat";sx=1-.09*hit;sy=1+.17*hit;zoom=1+.25*hit;arm=.9*e;shake=.5*hit;}
  if(kind==="fall"){eyes=1+.8*(1-after);mouth="o";tilt=-1.35*after;drop=95*after;arm=.85*(1-after);sx=1+.12*pulse(z,.76,1);sy=1-.20*pulse(z,.76,1);shake=pulse(z,.7,.95);}
  if(kind==="laugh"){eyes=.65;mouth="laugh";sy=1+.055*Math.sin(t*15)*e;tilt=.06*Math.sin(t*13)*e;arm=.25*e;}
  if(kind==="angry"){eyes=.8;mouth="angry";shake=.45*e;tilt=-.04*e;arm=.55*e;}
  if(kind==="confused"){eyes=.85;mouth="flat";tilt=.16*e;arm=.3*e;}
  return {kind,z,eyes,mouth,tilt,sx,sy,drop,arm,shake,zoom,phone,blink};
 }
 function draw(ctx,w,h,b,t){
  const p=pose(b,t),c=b.comedy,ink="#252538",paper="#fff8e9",skin="#ffc49a",shirt={blue:"#6b9ded",green:"#8cbd76",red:"#ea7775",yellow:"#f5ca55"}[c.color],u=Math.min(w/480,h/430);
  function line(x,y,X,Y,width=4,col=ink){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap="round";ctx.stroke()}
  function shape(points,fill,width=3){ctx.beginPath();ctx.moveTo(...points[0]);for(const a of points.slice(1))ctx.lineTo(...a);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.lineJoin="round";ctx.stroke()}
  function oval(x,y,rx,ry,color,edge=true,width=3){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(edge){ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke()}}
  function rect(x,y,W,H,r,fill,edge=true){ctx.beginPath();ctx.roundRect(x,y,W,H,r);ctx.fillStyle=fill;ctx.fill();if(edge){ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke()}}
  ctx.fillStyle="#f8e9d4";ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(w/2+Math.sin(t*66)*u*2*p.shake,h*.51);ctx.scale(u*p.zoom,u*p.zoom);
  ctx.fillStyle=c.setting==="classroom"?"#d7e9e0":c.setting==="office"?"#e4e4f5":"#f7e6ca";ctx.fillRect(-w/u,-h/u,w/u*2,h/u*2);
  ctx.fillStyle="#d9b998";ctx.fillRect(-w/u,124,w/u*2,h/u);line(-w/u,124,w/u,124,3,"#ac8971");
  if(c.setting==="classroom"){rect(-220,-192,125,82,5,"#71998b");line(-200,-166,-120,-166,3,paper);line(-200,-150,-147,-150,3,paper);}
  else{rect(-205,-182,110,100,6,"#fff7e5");rect(-195,-172,90,80,2,"#a9d3ef",false);line(-150,-172,-150,-92,3,"#fff7e5");line(-195,-132,-105,-132,3,"#fff7e5");}
  const clockAngle=(c.elapsed?Math.PI*2*t/b.duration*3:Math.PI*.5+t*.12);oval(166,-154,31,31,paper);line(166,-154,166+18*Math.sin(clockAngle),-154-18*Math.cos(clockAngle),3);line(166,-154,166+12*Math.sin(clockAngle/12),-154-12*Math.cos(clockAngle/12),4);oval(166,-154,2,2,ink,false);
  oval(0,145,110,12,"#b28d7755",false);
  if(c.props.chair){ctx.save();ctx.translate(-33,60);ctx.rotate(p.kind==="fall"?p.tilt*.34:0);rect(-40,-70,65,98,12,"#e2a461");rect(-45,18,90,18,5,"#b87d4e");line(-30,36,-41,86,6);line(30,36,40,86,6);ctx.restore()}
  // Cartoon character: continuous pose transforms, original drawn face and limbs.
  ctx.save();ctx.translate(-27+(p.kind==="fall"?-62*ease((p.z-.38)/.37):0),p.drop);ctx.rotate(p.tilt);ctx.scale(p.sx,p.sy);
  line(-21,49,-35,98,15,ink);line(23,49,48,95,15,ink);oval(-39,103,20,9,"#454659");oval(54,102,20,9,"#454659");
  rect(-43,-39,86,101,26,shirt);line(-39,-13,-66,29-p.arm*42,13,ink);line(-39,-13,-66,29-p.arm*42,8,shirt);oval(-66,29-p.arm*42,9,10,skin);
  line(37,-14,74-p.arm*14,24-p.arm*39,13,ink);line(37,-14,74-p.arm*14,24-p.arm*39,8,shirt);oval(74-p.arm*14,24-p.arm*39,10,10,skin);
  oval(-62,-83,12,17,skin);oval(62,-83,12,17,skin);oval(0,-86,64,59,skin);
  shape([[-60,-96],[-62,-129],[-45,-151],[-19,-143],[0,-159],[16,-145],[41,-150],[62,-125],[62,-102],[39,-114],[17,-111],[-7,-125],[-34,-110]],"#343449");
  const eyeH=clamp(14*p.eyes*(1-.85*p.blink),2,28);
  if(p.kind==="laugh"){line(-39,-88,-19,-96,4);line(16,-96,38,-88,4)}
  else{for(const x of [-24,24]){oval(x,-88,17,eyeH,"#fff");oval(x+(p.kind==="scroll"?7:3),-87,5,Math.min(8,eyeH*.72),ink,false)}}
  const angry=p.kind==="angry";line(-42,-112,-10,angry?-103:-113,5);line(10,angry?-103:-113,42,-112,5);
  if(p.mouth==="o")oval(0,-55,11,15,"#7b3e42");else if(p.mouth==="laugh"||p.mouth==="grin"){oval(0,-57,23,13,"#74363c");rect(-15,-66,30,7,2,"#fff",false)}else if(p.mouth==="angry"||p.mouth==="flat")line(-15,-53,15,-53,4);else{ctx.beginPath();ctx.moveTo(-16,-60);ctx.quadraticCurveTo(0,-44,16,-60);ctx.lineWidth=4;ctx.strokeStyle=ink;ctx.stroke()}
  ctx.restore();
  if(c.props.chair){rect(43,37,176,17,5,"#a87950");line(58,54,51,145,7);line(204,54,213,145,7)}
  if(c.props.laptop){shape([[108,35],[200,35],[194,-36],[115,-36]],"#68798d");oval(154,0,7,7,"#cbd5e1",false);rect(103,32,104,6,2,"#434b60")}
  if(c.props.book){shape([[46,25],[75,13],[101,25],[102,34],[75,29],[46,35]],"#fff9e7");line(75,13,75,29,2);line(53,25,67,21,2,"#ac8971");line(83,21,95,25,2,"#ac8971")}
  if(c.props.phone){ctx.save();ctx.translate(p.kind==="scroll"?42:82+p.phone*7,p.kind==="scroll"?-16:15);ctx.rotate(p.phone*.13-.12);rect(-12,-22,24,44,5,"#36384c");rect(-8,-17,16,32,2,"#bfe8ee",false);for(let k=0;k<3;k++)rect(-6,-13+k*9,12,5,1,["#f1a6a5","#f5ca55","#8cbd76"][k],false);ctx.restore();if(p.kind==="buzz"){for(let k=0;k<2;k++){line(64-k*5,-5,58-k*5,3,2);line(100+k*5,-5,106+k*5,3,2)}}}
  if(p.kind==="shock"||p.kind==="fall"){const a=p.kind==="shock"?pulse(p.z,.15,.85):pulse(p.z,.68,1);if(a>.05){ctx.save();ctx.globalAlpha=a;for(let k=0;k<12;k++){const z=k*Math.PI/6;line(Math.cos(z)*155,Math.sin(z)*155-20,Math.cos(z)*188,Math.sin(z)*188-20,3,"#e79e57")}ctx.restore()}}
  ctx.restore();
 }
 return {compile,pose,draw};
})();
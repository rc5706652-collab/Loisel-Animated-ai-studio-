/* Original vector puppet rigs, inspired by traditional articulated illustration.
   No uploaded artwork is reproduced or used for rendering. */
function puppetPlan(text,b){
 const s=text.toLowerCase(), roles=[], seen=new Set();
 const pattern=/\b(queens?|princess(?:es)?|kings?|princes?|warriors?|soldiers?|messengers?|women|woman|men|man|travell?ers?|people|person|priests?|sages?|hermits?)\b/g;
 for(const m of s.matchAll(pattern)){
   const role=/queen|princess|wom[ae]n/.test(m[0])?"woman":/king|prince/.test(m[0])?"royal":/warrior|soldier/.test(m[0])?"warrior":"person";
   const label=m[0].replace(/s$/,"");if(seen.has(label))continue;seen.add(label);
   const prefix=s.slice(Math.max(0,m.index-48),m.index);
   const count=/\b(three|3)\s+(?:(?:royal|ancient|Indian|young|brave|crowned|armored|wise)\s+)*$/i.test(prefix)?3:/\b(two|2)\s+(?:(?:royal|ancient|Indian|young|brave|crowned|armored|wise)\s+)*$/i.test(prefix)||/^(men|women|people)$/.test(m[0])?2:1;
   for(let i=0;i<count&&roles.length<3;i++)roles.push({role,label,royal:/queen|princess|king|prince/.test(m[0])});
 }
 const supported=roles.length>0&&!/\b(tigers?|dogs?|wolves?|wolf|birds?|eagles?|robots?|ships?|boats?|planets?|dragons?|horses?|elephants?)\b/.test(s)&&!["space","ocean","city"].includes(b.environment);
 if(!supported)return null;
 return {roles,blindfold:/\b(blindfold(?:ed)?|covered eyes)\b/.test(s),setting:/\b(battlefield|battle field|chariot|war camp)\b/.test(s)?"battlefield":/\b(palace|temple|courtyard|fort)\b/.test(s)?"palace":b.environment==="forest"?"forest":"field",
 gesture:/\b(speak(?:s|ing)?|talk(?:s|ing)?|gestur(?:e|es|ing)|rais(?:e|es|ing)|bless(?:es|ing)?|curs(?:e|es|ing)|argu(?:e|es|ing)|point(?:s|ing)?)\b/.test(s),
 walking:/\b(walk(?:s|ing)?|approach(?:es|ing)?|arriv(?:e|es|ing)|enter(?:s|ing)?)\b/.test(s),
 turn:/\b(turn(?:s|ing)?|face(?:s)?|facing|look(?:s|ing)?)\b/.test(s),fire:/\b(fire|flames?|torch(?:es)?|embers?|burn(?:s|ing)?)\b/.test(s)};
}
function puppetPose(p,i,w,h,t,duration){
 const n=p.roles.length,progress=Math.min(1,t/Math.max(1,duration)),ease=progress*progress*(3-2*progress);
 const direction=i===0?1:i===n-1?-1:1, stride=p.walking&&progress<.85?Math.sin(t*5.5+i*.7):0;
 const x=n===1?w*.5:w*(.20+.60*i/(n-1));
 return {x:x+(p.walking?direction*w*.085*(ease-1):0),y:h*.79-Math.abs(stride)*h*.005,scale:Math.min(h*.37/176,w/(n===3?275:220)),face:p.turn&&progress>.55?(i===0?1:-1):direction,stride,gesture:p.gesture?Math.pow(Math.max(0,Math.sin(progress*Math.PI)),1.4)*(i===0?1:.43):0};
}
function renderPuppet(ctx,w,h,b,t){
 if(w<=h&&b.puppet.setting==='battlefield'&&typeof renderHeritageBattle==='function'&&typeof Path2D==='function')return renderHeritageBattle(ctx,w,h,b,t);
 const p=b.puppet,u=Math.min(w,h),ink="#42312d",gold="#d5b56f",cream="#ede0ba",sienna="#aa765a",seed=b.seed||1;
 const R=i=>{let v=Math.imul((i+1)^seed,1597334677);return ((v^(v>>>16))>>>0)/4294967296};
 function path(a,fill=null,stroke=null,lw=1.25){ctx.beginPath();for(const [op,...v] of a){if(op==="M")ctx.moveTo(...v);if(op==="L")ctx.lineTo(...v);if(op==="Q")ctx.quadraticCurveTo(...v);if(op==="C")ctx.bezierCurveTo(...v);if(op==="Z")ctx.closePath()}if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke()}}
 function circle(x,y,rx,ry,fill,stroke=null,lw=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
 function line(x,y,xx,yy,c,lw){path([["M",x,y],["L",xx,yy]],null,c,lw)}
 function grad(x,y,xx,yy,c){const g=ctx.createLinearGradient(x,y,xx,yy);c.forEach((v,i)=>g.addColorStop(i/(c.length-1),v));return g}
 ctx.fillStyle=grad(0,0,0,h,b.lighting==="night"?["#312b36","#66504b","#b17c53"]:["#503936","#ac7354","#dcb17a"]);ctx.fillRect(0,0,w,h);
 for(let l=0;l<3;l++){const base=h*(.31+l*.145),c=["#493935","#62463a","#81604c"][l],a=[["M",0,h],["L",0,base]];
 for(let j=0;j<7;j++){const x=j*w/6;a.push(["Q",x-w*.07,base-u*(.09+R(j+l*8)*.12),x,base+u*.015*Math.sin(j)])}a.push(["L",w,h],["Z"]);path(a,c);line(0,base+u*.06,w,base+u*.06,"#e1b78444",u*.002);}
 if(p.setting==="palace"||p.setting==="battlefield"){
 for(let i=0;i<7;i++){const x=w*i/6,bottom=h*.65,top=bottom-u*(.09+R(i+45)*.14);path([["M",x-u*.07,bottom],["L",x-u*.07,top],["L",x-u*.10,top],["Q",x,top-u*.15,x+u*.10,top],["L",x+u*.07,top],["L",x+u*.07,bottom],["Z"]],"#443531");}
 }
 if(p.setting==="forest")for(let i=0;i<7;i++){const x=w*i/6;path([["M",x-u*.025,h*.72],["L",x-u*.01,h*.44],["L",x-u*.035,h*.35],["L",x+u*.02,h*.35],["L",x+u*.032,h*.72],["Z"]],"#4d3830");circle(x,h*.40,u*.14,u*.11,"#695643")}
 ctx.fillStyle=grad(0,h*.65,0,h,["#967052","#65483e","#382c2b"]);ctx.fillRect(0,h*.65,w,h*.35);
 for(let i=0;i<18;i++){const x=R(i+100)*w,y=h*(.82+.17*R(i+150));line(x,y,x+u*.014,y-u*.025,"#c6a379",u*.002);line(x,y,x-u*.01,y-u*.018,"#c6a379",u*.002);}
 if(p.setting==="battlefield"){
 const cx=w*.72,cy=h*.70,r=u*.105;
 circle(cx,cy,r,r,"#66473a",gold,u*.004);circle(cx,cy,r*.78,r*.78,"#84614c",gold,u*.002);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;line(cx,cy,cx+Math.cos(a)*r*.76,cy+Math.sin(a)*r*.76,gold,u*.002)}
 path([["M",cx-r*1.55,cy-r*1.45],["L",cx+r*1.35,cy-r*1.9],["L",cx+r*1.53,cy-r*.8],["L",cx-r*1.4,cy-r*.48],["Z"]],"#895a43",gold,u*.004);
 for(let k=0;k<2;k++){const x=w*(.12+k*.76);line(x,h*.65,x,h*.46,ink,u*.006);path([["M",x,h*.46],["Q",x+u*.06,h*.43+Math.sin(t*2+k)*u*.01,x+u*.17,h*.48],["L",x,h*.50],["Z"]],k?"#a88952":"#8b5550",gold,u*.0015)}
 }
 if(p.fire){for(const x of [w*.08,w*.92]){circle(x,h*.73,u*.055,u*.012,"#392e2b",gold,u*.002);for(let i=0;i<4;i++){const dx=(i-1.5)*u*.012,top=h*.73-u*(.06+.035*(1+Math.sin(t*4+i)));path([["M",x+dx-u*.01,h*.72],["Q",x+dx-u*.025,top+u*.015,x+dx,top],["Q",x+dx+u*.018,top+u*.025,x+dx+u*.01,h*.72],["Z"]],i%2?"#efbf6c":"#bd7344");}}}
 function figure(role,idx,pose){
 const woman=role.role==="woman",royal=role.royal||role.role==="warrior",cloth=["#9b5757","#9c8b52","#5e8790"][idx%3],skin=["#d8bd87","#c6a671","#d4b78a"][idx%3],shadow="#a78259";
 const {stride,gesture}=pose;
 ctx.save();ctx.translate(pose.x,pose.y);ctx.scale(pose.scale*pose.face,pose.scale);
 circle(0,1,24,3,"#352b2955");
 if(woman){path([["M",-19,-144],["Q",-38,-124,-37,-76],["Q",-40,-34,-32,-5],["Q",-26,0,-16,-3],["L",-8,-124],["Z"]],cream,ink);}
 else{path([["M",-13,-109],["Q",-25,-77,-20-stride*4,-32],["L",-5,-24],["L",9,-105],["Z"]],cloth,ink);}
 // Legs are visibly jointed, with restrained, separate foot motion.
 for(let k of [-1,1]){ctx.save();ctx.translate(k*8,-52);ctx.rotate(k*stride*.32);
 path([["M",-6,0],["L",7,0],["L",7,25],["L",-5,25],["Z"]],skin,ink);circle(0,24,5.5,5.5,skin,ink);
 ctx.translate(0,24);ctx.rotate(-k*Math.max(0,stride*k)*.28);path([["M",-5,0],["L",6,0],["L",5,21],["L",14,24],["L",13,28],["L",-7,28],["Z"]],skin,ink);line(-5,19,6,19,gold,3);ctx.restore()}
 if(woman){path([["M",-14,-78],["L",14,-78],["L",23,-7],["Q",0,-2,-23,-7],["Z"]],cloth,ink);for(let i=0;i<5;i++)for(let j=0;j<4;j++)circle((j-1.5)*(5+i*1.6),-67+i*12,1,1.2,gold);line(-22,-10,22,-10,gold,3)}
 else{path([["M",-15,-78],["L",15,-78],["L",22,-52],["Q",9,-43,0,-51],["Q",-10,-44,-22,-52],["Z"]],cream,ink);line(0,-75,0,-51,cloth,2);line(-19,-53,-6,-49,gold,2);line(6,-49,19,-53,gold,2);}
 // Slim torso, jewelry and diagonally draped fabric.
 path([["M",-12,-115],["Q",-20,-107,-15,-91],["L",-13,-77],["L",13,-77],["Q",16,-96,19,-109],["L",6,-117],["Z"]],woman?cream:skin,ink);
 path([["M",-12,-113],["L",13,-79],["L",6,-76],["L",-18,-107],["Z"]],cloth,ink,.8);
 line(-13,-79,13,-79,gold,3);
 path([["M",-10,-115],["Q",2,-98,12,-115]],null,gold,2.3);circle(1,-102,2.3,3.2,gold,ink,.6);
 function arm(front){ctx.save();ctx.translate(front?12:-10,-109);ctx.rotate(front?-.18-gesture*1.35+stride*.22:.18-stride*.16);
 path([["M",-5,0],["L",5,0],["L",5,21],["L",-5,21],["Z"]],skin,ink);line(-5,7,5,7,gold,3);circle(0,0,5.5,5.5,skin,ink);circle(0,20,4.5,4.5,skin,ink);circle(0,20,1.1,1.1,shadow);
 ctx.translate(0,20);ctx.rotate(front?-.10-gesture*.65:0);
 path([["M",-4,0],["L",4,0],["L",4,18],["Q",8,21,4,25],["L",-2,25],["L",-5,19],["Z"]],skin,ink);line(-4,16,4,16,gold,2.7);for(let j=0;j<2;j++)line(-2,21+j*2,3,21+j*2,shadow,.5);ctx.restore()}
 arm(false);arm(true);
 ctx.save();ctx.translate(0,-128);ctx.rotate(-gesture*.045+stride*.015);
 // A genuine side-profile silhouette, not a frontal face mirrored in place.
 path([["M",-12,-15],["Q",-16,-32,-1,-34],["Q",10,-34,13,-23],["L",14,-13],["L",20,-7],["L",14,-4],["L",16,0],["L",12,2],["L",13,5],["Q",8,12,-1,9],["L",-1,14],["L",-10,14],["L",-10,5],["Q",-16,-1,-12,-15],["Z"]],skin,ink);
 path([["M",-13,-15],["Q",-23,-31,-5,-36],["Q",9,-39,15,-27],["L",4,-24],["L",-5,-22],["L",-7,4],["L",-17,9],["Q",-20,-4,-13,-15],["Z"]],"#3f3430",ink);
 circle(-6,-5,4.3,5.7,skin,ink);circle(-5,-2,2.2,3.5,gold,ink,.8);
 path([["M",5,-17],["Q",9,-19,13,-16]],null,ink,1);path([["M",5,-13],["Q",10,-16,13,-13],["Q",9,-10,5,-13],["Z"]],cream,ink,.6);circle(10,-13,1.1,1.4,ink);
 if(!woman&&role.role==="royal")path([["M",7,-2],["Q",12,-6,16,-1],["Q",12,1,7,-2],["Z"]],ink);
 line(10,4,13,4,ink,.8);
 if(royal){path([["M",-16,-28],["L",-17,-40],["L",-9,-36],["L",-4,-46],["L",1,-39],["L",8,-48],["L",15,-35],["L",18,-38],["L",15,-27],["Z"]],gold,ink);line(-15,-30,15,-30,cream,1.3);circle(2,-34,2,3,cloth,ink,.7)}
 ctx.restore();ctx.restore();
 }
 for(let i=0;i<p.roles.length;i++)figure(p.roles[i],i,puppetPose(p,i,w,h,t,b.duration));
 for(let i=0;i<30;i++){const x=R(i+300)*w,y=h*(.96-((R(i+350)+t*.025)%1)*.62);circle(x,y,u*(.001+.0015*R(i+400)),u*.002,"#f0d7a077")}
 const v=ctx.createRadialGradient(w*.5,h*.55,u*.22,w*.5,h*.55,h*.74);v.addColorStop(0,"#392c2600");v.addColorStop(1,"#261d2477");ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
}

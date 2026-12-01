/* Original heritage cutout artwork. Only used for supported battlefield scenes. */
function renderHeritageBattle(ctx,w,h,b,t){
 const p=b.puppet,ink='#514034',gold='#d6bd7b',ivory='#eadfbd',red='#946059',n=p.roles.length;
 const q=Math.min(1,t/Math.max(1,b.duration)),wave=Math.sin(q*Math.PI),seed=b.seed||1;
 const r=i=>((Math.imul(i+1,2654435761)^seed)>>>0)/4294967296;
 ctx.save();ctx.scale(w/360,h/640);
 function shape(d,f,s=ink,l=1.1){const a=new Path2D(d);if(f){ctx.fillStyle=f;ctx.fill(a)}if(s){ctx.strokeStyle=s;ctx.lineWidth=l;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(a)}}
 function ell(x,y,rx,ry,f,s=null,l=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=f;ctx.fill();if(s){ctx.strokeStyle=s;ctx.lineWidth=l;ctx.stroke()}}
 function line(x,y,x2,y2,c=gold,l=1){shape("M"+x+" "+y+"L"+x2+" "+y2,null,c,l)}
 function gradient(y1,y2,colors){const g=ctx.createLinearGradient(0,y1,0,y2);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
 ctx.fillStyle=gradient(0,450,['#43302d','#70493a','#b48250']);ctx.fillRect(0,0,360,640);
 shape('M0 129Q24 158 51 151T100 153T151 142T201 160T251 145T298 150T360 146V206H0Z','#42302d',null);
 shape('M0 227Q25 219 47 238T91 230T135 241T184 232T234 260L253 275H0Z','#64463a',null);
 shape('M0 300Q36 283 62 302T121 291T177 306T225 298L270 319H0Z','#78513f',null);
 line(0,203,360,209,'#d6a272',1.1);line(0,277,250,275,'#d6a272',.8);line(288,190,360,189,'#d6a272',1.2);
 for(let i=0;i<7;i++){let x=12+i*55,y=369-r(i+14)*24;shape("M"+(x-16)+" 397V"+(y+12)+"H"+(x-9)+"V"+y+"H"+(x-4)+"V"+(y-11)+"L"+x+" "+(y-20)+"L"+(x+4)+" "+(y-11)+"V"+y+"H"+(x+10)+"V"+(y+11)+"H"+(x+16)+"V397Z",'#493633',null)}
 ctx.fillStyle=gradient(391,640,['#8a6850','#64463c','#3b2d2d']);ctx.fillRect(0,391,360,249);
 for(let i=0;i<7;i++)line(0,400+i*i*5,360,404+i*i*5,'#c59b7044',1);
 for(let i=0;i<2;i++){let x=141+i*179,y=319-i*19;line(x,y,x,422,ink,2);shape("M"+x+" "+(y+3)+"Q"+(x+21)+" "+(y-4+Math.sin(t*2+i)*3)+" "+(x+34)+" "+(y+12)+"L"+(x+34)+" "+(y+17)+"Q"+(x+15)+" "+(y+6)+" "+x+" "+(y+10)+"Z",i?'#827e58':'#77798a',null);ell(x,y,1.8,1.8,ink)}
 ctx.save();ctx.translate(248,423);ctx.rotate(-.2);ell(0,14,30,30,'#805b42',gold,2);ell(0,14,25,25,'#694a3b',gold,.8);for(let i=0;i<12;i++){let a=i*Math.PI/6;line(0,14,25*Math.cos(a),14+25*Math.sin(a),gold,.9)}ell(0,14,4,4,gold,ink);
 shape('M-45 -24L43 -31L45 -4L-43 4Z','#976d4f',ink,2);shape('M-39 -18L36 -24L37 -8L-38 -2Z','#785443',gold,1.5);for(let i=0;i<8;i++)ell(12+6*Math.cos(i*Math.PI/4),-15+6*Math.sin(i*Math.PI/4),.8,.8,ivory);ctx.restore();
 ell(299,476,30,10,'#5f4538',gold,1);for(let i=0;i<10;i++){let a=i*Math.PI/5;line(299,476,299+28*Math.cos(a),476+9*Math.sin(a),gold,.7)}
 if(p.fire){for(const x of [18,337]){shape("M"+(x-17)+" 418H"+(x+17)+"L"+(x+13)+" 431H"+(x-13)+"Z",'#8f7255',gold,1);for(let i=0;i<5;i++){let dx=(i-2)*5,top=399-26*(.55+.45*Math.sin(t*5+i));shape("M"+(x+dx-3)+" 418Q"+(x+dx-10)+" "+(top+20)+" "+(x+dx)+" "+top+"Q"+(x+dx+9)+" "+(top+19)+" "+(x+dx+4)+" 418Z",i%2?'#ebbb6b':'#d58e54',null)}}}
 function person(role,i){const female=role.role==='woman',face=i===0?1:-1,skin=i===2?'#86a7b1':i===0?'#d8c39a':'#cbb17c',cloth=i===0?red:i===1?'#b7a25d':'#7a9a9d';const x=n===1?180:n===2?[87,213][i]:[78,180,290][i],s=n===3?.98:1.10,walk=p.walking?Math.sin(t*5)*.13:0,g=p.gesture?wave*(i===0?1:.28):0;
 ctx.save();ctx.translate(x+(p.walking?face*18*(q-1):0),506);ctx.scale(s*face,s);ell(0,1,26,3,'#352b2866');
 if(female)shape('M-7 -177Q-34 -186 -39 -133Q-44 -87 -43 -39Q-44 -6 -32 -4L-17 -5Q-25 -43 -19 -95L2 -169Z',ivory,ink,1.2);
 else shape('M-15 -144L-25 -72L-16 -47L-5 -68L-4 -133Z',cloth,ink);
 for(const side of [-1,1]){ctx.save();ctx.translate(side*9,-64);ctx.rotate(walk*side);shape('M-8 0H8L6 29H-6Z',skin);ell(0,28,6,6,skin,ink);ctx.translate(0,28);ctx.rotate(-walk*side*.5);shape('M-6 0H6L5 24L15 30L14 34H-8Z',skin);line(-6,22,6,22,gold,3);ctx.restore()}
 if(female){shape('M-15 -99H16L23 -7Q0 -2 -23 -7Z',cloth);for(let j=0;j<7;j++)for(let k=0;k<5;k++)ell((k-2)*(5+j*.58),-88+j*11,1,1.5,gold);line(-22,-11,22,-11,gold,3);line(-22,-16,22,-16,ivory,.8);}
 else{shape('M-16 -99H17L25 -62Q15 -57 5 -60L0 -67L-5 -60Q-15 -57 -24 -62Z',ivory);for(let j=0;j<5;j++)line(-12+j*6,-90,-16+j*8,-66,'#bba789',.8);shape('M-3 -97H3L4 -55L-2 -52Z',red,gold,.8);line(-23,-64,-7,-60,red,1.2);line(7,-60,24,-64,red,1.2)}
 shape('M-12 -144Q-22 -137 -18 -118L-15 -99H16L16 -120Q22 -140 12 -144Z',female?ivory:skin);shape('M-14 -144L-22 -133L15 -96L20 -105Z',cloth,ink,.8);for(let j=0;j<6;j++)ell(-15+j*5,-135+j*6,1,1,gold);line(-16,-98,16,-98,gold,4);
 shape('M-11 -144Q0 -124 12 -144',null,ivory,2.3);shape('M-13 -141Q0 -116 15 -141',null,gold,1.8);ell(2,-126,2,3,gold,ink,.5);
 function arm(front){ctx.save();ctx.translate(front?16:-15,-137);ctx.rotate(front?-.10-g*1.5:.13+walk);shape('M-6 0H6L5 23H-5Z',skin);ell(0,0,6,6,skin,ink);ell(0,23,5.4,5.4,skin,ink);ell(0,23,1.5,1.5,gold,ink,.6);line(-6,7,6,7,gold,3);line(-6,12,6,12,gold,1.7);ctx.translate(0,23);ctx.rotate(front?-g*.55:0);shape('M-5 0H5L5 22Q8 28 0 30Q-7 26 -5 22Z',skin);line(-5,19,5,19,gold,2.5);line(-5,23,5,23,gold,1);line(-3,26,3,26,ink,.6);ctx.restore()}
 arm(false);arm(true);
 ctx.save();ctx.translate(0,-162);ctx.rotate(-g*.035);
 shape('M-9 7L-9 19H5L5 9Z',skin);shape('M-13 -13Q-16 -28 -2 -30Q10 -30 13 -19L14 -10L20 -4L14 0L16 3L13 5L14 9Q9 15 -1 11L-10 7Z',skin);
 shape('M-13 -13Q-23 -29 -7 -34Q8 -35 15 -24L6 -21L-3 -22L-6 -5L-12 9L-17 7Z','#433831');ell(-6,-2,4.3,6,skin,ink);ell(-6,2,2.4,3.6,gold,ink,.8);
 if(female&&p.blindfold){shape('M-9 -19L15 -19L16 -11L-8 -11Z',ivory,ink,.7)}else{shape('M5 -16Q10 -18 13 -15M5 -12Q10 -15 13 -12Q9 -9 5 -12Z',ivory,ink,.8);ell(10,-12,1.1,1.5,ink)}line(10,6,13,6,ink,.7);
 if(female){shape('M-14 -30L-15 -36L-6 -33L0 -40L6 -34L11 -38L17 -31L16 -27Z',gold);line(-14,-29,15,-29,ivory,1.2)}else if(role.royal||role.role==='warrior'){shape('M-15 -31L-13 -39L-9 -40L-8 -46L-4 -47L-3 -53L3 -53L4 -47L10 -46L11 -40L15 -39L16 -31Z',gold);shape('M-3 -54L0 -66L4 -54Z',gold);for(const yy of [-40,-47,-32])line(-10,yy,10,yy,ivory,.9);ell(0,-37,2,2,red,ink,.6)}ctx.restore();ctx.restore();}
 for(let i=0;i<n;i++)person(p.roles[i],i);
 for(let i=0;i<28;i++){let x=r(i+100)*360,y=640-((r(i+220)+t*.025)%1)*465;ell(x,y,.7+1.1*r(i+120),.8,'#f5e5c899')}
 for(let i=0;i<16;i++){let x=r(i+400)*360,y=526+r(i+450)*75;line(x,y,x+4,y-10,'#bda98a',.9);line(x,y,x-5,y-7,'#bda98a',.9)}
 const v=ctx.createRadialGradient(180,345,100,180,345,360);v.addColorStop(0,'#2b201b00');v.addColorStop(1,'#251c2055');ctx.fillStyle=v;ctx.fillRect(0,0,360,640);ctx.restore();
}

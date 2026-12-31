// Deterministic canvas renderer: draw(t) paints the frame at time t (seconds).
const W = window.VW, H = 1080, BW = 1900;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const x = cv.getContext('2d');
const C = {paper:'#f1ead9', ink:'#161412', yel:'#ffe135', red:'#e5432d', blue:'#1f4e9c', green:'#2f7d4a', brown:'#8a4b26', white:'#fffdf6', gray:'#9b9488', teal:'#00b8a9'};
let TL, US, T = 0;

// ---------- helpers ----------
const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
const ease = p => 1 - Math.pow(1 - clamp(p), 3);
const back = p => { p = clamp(p); const s = 1.7; return 1 + (s+1)*Math.pow(p-1,3) + s*Math.pow(p-1,2); };
const lerp = (a,b,p) => a + (b-a)*p;
function rnd(n){ const s = Math.sin(n*127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
const jit = (id, amt=1) => (rnd(id*31 + Math.floor(T*8)) - .5) * amt; // stop-motion wobble
const F = (size, fam='Anton', wt=400) => `${wt} ${size}px ${fam}`;

function text(s, px, py, size, o={}){
  x.save(); x.font = F(size, o.fam||'Anton', o.wt||(o.fam?700:400)); x.textAlign = o.align||'center'; x.textBaseline='middle';
  x.fillStyle = o.color||C.ink; x.fillText(s, px, py); x.restore();
}
function width(s, size, fam='Anton', wt=400){ x.font = F(size,fam,wt); return x.measureText(s).width; }
// headline with a highlighter swipe behind it
function hi(s, px, py, size, p, o={}){
  if (p<=0) return;
  const w = width(s,size), left = (o.align==='left') ? px : px - w/2;
  x.save(); x.globalCompositeOperation='multiply'; x.fillStyle = o.hl||C.yel;
  const q = ease(p*1.3 - .2);
  x.beginPath(); x.moveTo(left-18, py-size*.52); x.lineTo(left-18+(w+36)*q, py-size*.58);
  x.lineTo(left-12+(w+36)*q, py+size*.55); x.lineTo(left-22, py+size*.6); x.fill(); x.restore();
  x.save(); x.globalAlpha = clamp(p*3); text(s, px, py + (1-ease(p))*30, size, {...o, align:o.align}); x.restore();
}
// paper cutout: white border + drop shadow, pops in
function cut(px, py, p, path, fill, o={}){
  if (p<=0) return;
  x.save(); x.translate(px + jit(o.id||px, 2.4), py + jit((o.id||py)+7, 2.4));
  x.rotate((o.rot||0) + jit((o.id||px)+3, .012)); const s = back(p)*(o.s||1); x.scale(s,s);
  x.shadowColor='rgba(40,30,15,.35)'; x.shadowBlur=14; x.shadowOffsetX=8; x.shadowOffsetY=10;
  x.beginPath(); path(); x.lineJoin='round'; x.lineWidth=o.border??14; x.strokeStyle=C.white; if(x.lineWidth) x.stroke();
  x.shadowColor='transparent'; x.fillStyle=fill; x.fill(); if (o.inner) o.inner(); x.restore();
}
const rect = (w,h,r=8) => () => x.roundRect(-w/2,-h/2,w,h,r);
const circ = r => () => x.arc(0,0,r,0,Math.PI*2);
function card(px,py,w,h,p,fill,inner,rot=0){ cut(px,py,p,rect(w,h,10),fill,{rot, inner, id:px+py}); }
function tag(s, px, py, p, o={}){ // small label on a strip of paper
  const size=o.size||40, w=width(s,size,'Inter',800)+44;
  card(px,py,w,size*1.7,p,o.bg||C.ink,()=>text(s,0,2,size,{fam:'Inter',wt:800,color:o.color||C.white}), o.rot||0);
}
// hand-drawn marker circle / line
function scribble(px,py,rx,ry,p,color=C.red,lw=9){
  if(p<=0) return; x.save(); x.strokeStyle=color; x.lineWidth=lw; x.lineCap='round'; x.beginPath();
  const n=70, m=Math.floor(n*1.12*ease(p));
  for(let i=0;i<=m;i++){ const a=-2.4+i/n*Math.PI*2, k=1+.05*Math.sin(i*.33)+i*.0006;
    const X=px+Math.cos(a)*rx*k, Y=py+Math.sin(a)*ry*k; i?x.lineTo(X,Y):x.moveTo(X,Y); }
  x.stroke(); x.restore();
}
function arrow(x0,y0,x1,y1,p,color=C.ink,bend=0,lw=8){
  if(p<=0) return; const q=ease(p), mx=(x0+x1)/2, my=(y0+y1)/2-bend;
  const at=u=>[(1-u)**2*x0+2*(1-u)*u*mx+u*u*x1, (1-u)**2*y0+2*(1-u)*u*my+u*u*y1];
  x.save(); x.strokeStyle=color; x.fillStyle=color; x.lineWidth=lw; x.lineCap='round'; x.setLineDash([22,14]); x.beginPath(); x.moveTo(x0,y0);
  for(let i=1;i<=30;i++){ const [a,b]=at(q*i/30); x.lineTo(a,b);} x.stroke(); x.setLineDash([]);
  const [ax,ay]=at(q), [bx,by]=at(Math.max(0,q-.04)), an=Math.atan2(ay-by,ax-bx);
  x.translate(ax,ay); x.rotate(an); x.beginPath(); x.moveTo(20,0); x.lineTo(-18,-18); x.lineTo(-18,18); x.fill(); x.restore();
}
function ball(px,py,p,s=1,rot=-.4){
  cut(px,py,p,()=>{ x.moveTo(-70,0); x.quadraticCurveTo(0,-68,70,0); x.quadraticCurveTo(0,68,-70,0); }, C.brown, {s, rot, id:5, border:10, inner:()=>{
    x.strokeStyle=C.white; x.lineWidth=6; x.beginPath(); x.moveTo(-26,-6); x.lineTo(26,-6); for(let i=-18;i<=18;i+=12){x.moveTo(i,-15);x.lineTo(i,3);} x.stroke(); }});
}
// generic paper person with a helmet and face mask
function player(px,py,p,color,s=1,label){
  cut(px,py,p,()=>{ x.moveTo(-70,8); x.quadraticCurveTo(-66,-18,-30,-18); x.lineTo(30,-18); x.quadraticCurveTo(66,-18,70,8); x.lineTo(62,34); x.lineTo(44,28); x.lineTo(40,92); x.lineTo(-40,92); x.lineTo(-44,28); x.lineTo(-62,34); x.closePath();
    x.moveTo(48,-62); x.arc(-2,-62,50,0,Math.PI*2); }, color, {s, id:px*3+py, border:10, inner:()=>{
    x.fillStyle='#f0c9a0'; x.beginPath(); x.moveTo(-2,-62); x.arc(-2,-62,44,-.25,1.05); x.closePath(); x.fill();
    x.strokeStyle=C.white; x.lineWidth=9; x.beginPath(); x.arc(-2,-62,45,-2.5,-1.05); x.stroke();
    x.strokeStyle='#cfd3d6'; x.lineWidth=7; x.lineCap='round'; x.beginPath(); x.moveTo(8,-52); x.lineTo(56,-52); x.lineTo(54,-30); x.lineTo(16,-24); x.moveTo(20,-38); x.lineTo(55,-40); x.stroke();
    x.fillStyle=C.white; x.beginPath(); x.arc(-16,-52,8,0,7); x.fill();
    if(label) text(label,0,36,46,{color:C.white}); }});
}
function f1car(px,py,p,color,s=1){ // top-down open-wheel car, pointing up
  cut(px,py,p,()=>{ x.roundRect(-9,-48,18,92,8); x.roundRect(-18,-8,36,38,10); x.roundRect(-26,-50,52,10,3); x.roundRect(-22,40,44,12,3);
    for(const sx of [-31,17]) for(const sy of [-34,18]) x.roundRect(sx,sy,14,24,4); }, color, {s, id:px+py*2, border:6, inner:()=>{ x.fillStyle=C.ink; for(const sx of [-31,17]) for(const sy of [-34,18]) x.fillRect(sx,sy,14,24); x.beginPath(); x.arc(0,4,8,0,7); x.fill(); }});
}
function chapter(num, title, p){ // corner label
  if(p<=0) return; x.save(); x.translate(lerp(-500,0,ease(p)),0);
  x.font=F(34,'Inter',900); const w=x.measureText(title).width;
  x.fillStyle=C.ink; x.fillRect(60,52,w+110,62); x.fillStyle=C.yel; x.fillRect(60,52,62,62);
  text(num,91,85,38); text(title,138,85,34,{fam:'Inter',wt:900,color:C.white,align:'left'}); x.restore();
}
function source(s){ text(s, BW-60, 885, 24, {fam:'Inter',wt:600,color:'#6d665a',align:'right'}); }

// ---------- scenes ----------
// L(i) = progress (0..1, over `d` seconds) since narration line i began
const S = {
hook(L,lt){
  const a=L(0,.5), b=L(1,.5), c=L(2,.6);
  if(!c){
    text('F1 GRID', 480, 130, 80); hi('22 CARS', 480, 230, 110, a);
    for(let i=0;i<22;i++) f1car(380+(i%2)*200, 350+Math.floor(i/2)*50+(i%2)*22, L(0,.4,i*.07), [C.teal,C.red,C.blue,'#ff8a00',C.green][Math.floor(i/2)%5], .72);
    if(b){ text('ONE NFL PLAY',1390,130,80); hi('22 PLAYERS',1390,230,110,b);
      card(1390,585,640,520,b,C.green,()=>{ x.strokeStyle='#ffffff88'; x.lineWidth=4; for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(-320,i*95);x.lineTo(320,i*95);x.stroke();} });
      for(let i=0;i<22;i++){ const o=i<11, k=i%11; const px=1390+(k-5)*(k<7?54:54), py=o? 620+(k<7?0:100+(k%2)*55) : 550-(k<7?0:100+(k%2)*55);
        cut(px,py,L(1,.4,.3+i*.06),circ(22),o?C.red:C.blue,{id:i,border:6}); }
      tag('11 vs 11',1390,585,L(1,.5,2.2),{bg:C.yel,color:C.ink,rot:-.05}); }
  } else {
    ball(950,300,c,2.1,-.35+Math.sin(lt*2)*.04);
    hi('THE NFL', 950, 560, 270, c);
    text('RULES  •  LORE  •  DRAMA', 950, 760, 76, {color:C.blue});
    tag('explained like you\u2019re 12',950,860,L(2,.5,1),{rot:-.03,size:36});
  }
},
field(L,lt){
  chapter('1','THE RULES',L(0,.5));
  const p=L(0,.6), X=190, Y=260, Wd=1520, Hd=520, ez=Wd*10/120;
  card(950,Y+Hd/2,Wd,Hd,p,C.green,()=>{
    for(let i=0;i<10;i+=2){ x.fillStyle='#ffffff14'; x.fillRect(-Wd/2+ez+i*(Wd-2*ez)/10,-Hd/2,(Wd-2*ez)/10,Hd); }
    x.fillStyle=C.blue; x.fillRect(-Wd/2,-Hd/2,ez,Hd); x.fillStyle=C.red; x.fillRect(Wd/2-ez,-Hd/2,ez,Hd);
    x.strokeStyle=C.white; x.lineWidth=5; for(let i=0;i<=10;i++){ const gx=-Wd/2+ez+i*(Wd-2*ez)/10; x.beginPath(); x.moveTo(gx,-Hd/2); x.lineTo(gx,Hd/2); x.stroke();
      if(i>0&&i<10) text(String(i<=5?i*10:100-i*10), gx, Hd/2-50, 52, {color:C.white}); }
    for(const [sx,a] of [[-Wd/2+ez/2,-1],[Wd/2-ez/2,1]]){ x.save(); x.translate(sx,0); x.rotate(a*Math.PI/2); text('END ZONE',0,0,62,{color:C.white}); x.restore(); }
  });
  const q=L(0,.8,1.2); arrow(X+ez,210,X+Wd-ez,210,q); tag('100 YARDS',950,175,L(0,.5,1.8),{bg:C.yel,color:C.ink});
  const r=L(1,2.6,.5); if(L(1,.3)){ const bx=lerp(X+ez+150,X+Wd-ez/2,ease(r)), by=520-Math.sin(r*Math.PI)*170;
    arrow(X+ez+150,520,X+Wd-ez/2,520,r,C.yel,340); player(X+ez+90,560,L(1,.4),C.blue,.9); ball(bx,by,1,.7,r*9);
    scribble(X+Wd-ez/2,520,95,150,L(1,.7,2.9),C.yel,12); }
},
downs(L,lt){
  chapter('1','THE RULES',1);
  hi('4 TRIES TO GO 10 YARDS', 950, 210, 110, L(0,.7));
  for(let i=0;i<4;i++){ const px=470+i*320; const miss=L(2,.3);
    card(px,400,250,190,L(0,.45,.3+i*.35),miss>0?C.red:C.white,()=>{ text(['1ST','2ND','3RD','4TH'][i],0,-22,88,{color:miss>0?C.white:C.ink}); text('DOWN',0,52,42,{color:miss>0?C.white:C.gray}); },(i-1.5)*.02); }
  const Y=660; card(950,Y,1400,170,L(0,.5,1),C.green,()=>{ x.strokeStyle='#ffffffaa'; x.lineWidth=4; for(let i=0;i<=10;i++){ x.beginPath(); x.moveTo(-600+i*120,-85); x.lineTo(-600+i*120,85); x.stroke(); } });
  x.save(); if(L(0,.3,1.4)){ x.fillStyle=C.blue; x.fillRect(347,Y-105,12,210); x.fillStyle=C.yel; x.fillRect(1541,Y-105,12,210); tag('START',353,810,1,{size:30}); tag('10 YARDS',1547,810,1,{size:30,bg:C.yel,color:C.ink}); } x.restore();
  let pos=0; if(L(1,.3)) pos = ease(L(1,.7,.2))*.4 + ease(L(1,.7,1.0))*.62;
  if(L(2,.3)) pos = ease(L(2,.6,.2))*.3 + ease(L(2,.6,.9))*.25;
  ball(lerp(380,1510,pos), Y, L(0,.4,1.6), .75, -.2);
  if(L(1,.3,1.6) && !L(2,.01)) tag('NEW SET OF 4!',950,535,L(1,.4,1.6),{bg:C.blue,size:52,rot:-.04});
  if(L(2,.3,1.2)) tag('OTHER TEAM\u2019S BALL',950,535,L(2,.4,1.2),{bg:C.red,size:48,rot:.03});
  const k=L(2,1.6,4.2); if(k>0){ arrow(1000,660,1760,560,k,C.ink,420); ball(lerp(1000,1760,ease(k)), lerp(660,560,k)-Math.sin(k*Math.PI)*230, 1,.5,k*14); tag('PUNT!',1640,290,L(2,.4,5),{bg:C.yel,color:C.ink,size:56,rot:.08}); }
},
score(L,lt){
  chapter('1','SCORING',L(0,.4));
  hi('HOW TO SCORE', 950, 210, 110, L(0,.6));
  const item=(px,num,l1,l2,p,col)=>card(px,520,380,430,p,col,()=>{ text(num,0,-50,210,{color:C.white}); text(l1,0,100,52,{color:C.white}); text(l2,0,165,30,{fam:'Inter',wt:700,color:'#ffffffdd'}); },(px%3-1)*.02);
  item(290,'6','TOUCHDOWN','reach the end zone',L(0,.5,.4),C.blue);
  item(730,'+1/2','BONUS','kick it, or run it in',L(1,.5,.2),C.green);
  item(1170,'3','FIELD GOAL','through the posts',L(2,.5,.1),'#d98a00');
  item(1610,'2','SAFETY','tackle in THEIR end zone',L(2,.5,3.4),C.red);
  const k=L(2,1.8,1.2); if(k>0 && !L(2,.01,3.4)){ x.save(); x.strokeStyle='#f2c200'; x.lineWidth=18; x.beginPath(); x.moveTo(1420,870); x.lineTo(1420,810); x.moveTo(1350,720); x.lineTo(1350,810); x.lineTo(1490,810); x.lineTo(1490,720); x.stroke(); x.restore(); ball(lerp(1000,1420,k), 840-Math.sin(k*2.2)*130, 1,.4,k*12); }
},
roles(L,lt){
  chapter('2','NFL ↔ F1',L(0,.4));
  const col=(px,big,eq,p,draw)=>{ card(px,500,520,660,p,C.white,null,(px-950)*.00002); if(p>0){ text(big,px,240,62); text('=',px,315,60,{color:C.red}); hi(eq,px,395,62,p); draw(); } };
  col(360,'QUARTERBACK','THE DRIVER',L(0,.5),()=>{ player(360,640,L(0,.5,.4),C.blue,1.35,'QB'); ball(470,650,L(0,.5,.8),.6,-.7); });
  col(950,'HEAD COACH','TEAM PRINCIPAL',L(1,.5),()=>{ player(950,650,L(1,.5,.4),C.ink,1.2,'HC');
    const r=L(1,.4,2.5); if(r){ for(let i=0;i<3;i++){ const q=((lt*1.3+i/3)%1); x.save(); x.globalAlpha=1-q; x.strokeStyle=C.red; x.lineWidth=7; x.beginPath(); x.arc(1030,540,25+q*90,-1.1,.5); x.stroke(); x.restore(); } tag('📻 RADIO',950,780,r,{bg:C.red}); } });
  col(1540,'TIMEOUTS','PIT STOPS',L(2,.5),()=>{ cut(1540,620,L(2,.5,.4),circ(135),C.yel,{id:9,inner:()=>{ x.strokeStyle=C.ink; x.lineWidth=12; x.lineCap='round'; for(let i=0;i<12;i++){const a=i*Math.PI/6; x.beginPath(); x.moveTo(Math.cos(a)*108,Math.sin(a)*108); x.lineTo(Math.cos(a)*122,Math.sin(a)*122); x.stroke();} const a=lt*3-1.57; x.beginPath(); x.moveTo(0,0); x.lineTo(Math.cos(a)*90,Math.sin(a)*90); x.stroke(); }});
    for(let i=0;i<3;i++) cut(1450+i*90,790,L(2,.3,3+i*.3),circ(30),C.red,{id:i+40,inner:()=>text(String(i+1),0,2,34,{color:C.white})}); });
},
season(L,lt){
  chapter('3','THE SEASON',L(0,.4));
  const p=L(0,.6);
  x.save(); x.translate(80,190); x.scale(1.14,1.14);
  x.globalAlpha=p; x.fillStyle='#dccfae'; x.strokeStyle=C.white; x.lineWidth=2; x.shadowColor='rgba(40,30,15,.3)'; x.shadowOffsetY=8; x.shadowBlur=10;
  x.fill(US.nation); x.shadowColor='transparent'; x.stroke(US.states); x.restore();
  US.teams.forEach((q,i)=>{ const X=80+q[0]*1.14, Y=190+q[1]*1.14; const out=L(1,.3,.2+rnd(i)*1.2)>0 && !US.in.has(i);
    cut(X,Y,L(0,.3,.5+i*.05),circ(13),out?C.gray:(i%2?C.red:C.blue),{id:i+60,border:5}); });
  const big=(n,l,y,pp,col)=>card(1550,y,420,200,pp,col,()=>{ text(n,0,-22,120,{color:C.white}); text(l,0,66,34,{fam:'Inter',wt:800,color:C.white}); });
  big('32','TEAMS',290,L(0,.5,.3),C.ink); big('17','GAMES EACH',520,L(0,.5,2.2),C.blue); big('14','PLAYOFF TEAMS',750,L(1,.5,.2),C.red);
  if(L(2,.01)){ const k=L(2,.6,.2); card(700,520,760,430,k,C.yel,()=>{ x.fillStyle=C.ink; x.beginPath(); x.moveTo(-80,-160); x.lineTo(80,-160); x.quadraticCurveTo(75,-30,15,-10); x.lineTo(15,30); x.lineTo(60,60); x.lineTo(-60,60); x.lineTo(-15,30); x.lineTo(-15,-10); x.quadraticCurveTo(-75,-30,-80,-160); x.fill(); text('SUPER BOWL',0,135,110); },-.03); }
},
fair(L,lt){
  chapter('3','KEEPING IT FAIR',L(0,.4));
  text('THE DRAFT',520,200,100); hi('WORST PICKS FIRST',520,300,70,L(0,.5,.5));
  [['#1','worst team',C.red,250],['#2','2nd worst',C.blue,200],['#3','3rd worst',C.ink,150]].forEach((d,i)=>{ const px=260+i*260, h=d[3];
    card(px,840-h/2,230,h,L(0,.4,1+i*.4),d[2],()=>{ text(d[0],0,-12,80,{color:C.white}); text(d[1],0,48,28,{fam:'Inter',wt:700,color:C.white}); });
    player(px,840-h-110,L(0,.4,1.6+i*.4),C.green,.85); });
  if(L(1,.01)){ text('SALARY CAP',1400,200,100); hi('= THE COST CAP',1400,300,70,L(1,.5,3));
    for(let i=0;i<9;i++) card(1400+jit(i,3)+(rnd(i)-.5)*40, 800-i*40, 340, 56, L(1,.3,.2+i*.12), '#4f9a63', ()=>{ text('$',0,3,42,{color:C.white}); }, (rnd(i+4)-.5)*.08);
    const k=L(1,.6,1.8); if(k){ x.save(); x.strokeStyle=C.red; x.lineWidth=12; x.setLineDash([30,18]); x.beginPath(); x.moveTo(1140,440); x.lineTo(1140+520*k,440); x.stroke(); x.restore(); tag('LIMIT!',1710,440,k,{bg:C.red}); } }
},
lore1(L,lt){
  chapter('4','THE LORE',L(0,.4));
  if(!L(1,.01)){
    hi('BORN IN A CAR SHOWROOM',950,215,110,L(0,.6,.3));
    card(720,570,860,480,L(0,.5,.5),'#c65a3c',()=>{ x.fillStyle=C.ink; x.fillRect(-430,-240,860,90); text('AUTOMOBILES',0,-194,60,{color:C.yel}); x.fillStyle='#bfe0ea'; x.fillRect(-390,-110,780,310);
      x.fillStyle=C.ink; x.beginPath(); x.moveTo(-230,120); x.lineTo(-220,40); x.lineTo(-90,40); x.lineTo(-60,-40); x.lineTo(110,-40); x.lineTo(130,40); x.lineTo(240,55); x.lineTo(240,120); x.fill();
      x.strokeStyle=C.ink; x.lineWidth=20; for(const w of [-150,170]){ x.fillStyle=C.white; x.beginPath(); x.arc(w,130,55,0,7); x.fill(); x.stroke(); } });
    cut(1500,520,L(0,.5,2),circ(210),C.yel,{id:12,inner:()=>{ text('1920',0,-30,150); text('CANTON, OHIO',0,90,54); }});
  } else {
    const k=L(1,.6); x.save(); x.strokeStyle=C.ink; x.lineWidth=10; x.beginPath(); x.moveTo(160,360); x.lineTo(160+1000*k,360); x.stroke(); x.restore();
    [['1920','league born',220],['1967','first Super Bowl',1060]].forEach((d,i)=>{ cut(d[2],360,L(1,.4,i*.6),circ(26),C.red,{id:i}); text(d[0],d[2],270,110); text(d[1],d[2],440,40,{fam:'Inter',wt:800}); });
    ball(650,600,L(1,.5,.8),1.4);
    if(L(2,.01)){ cut(1520,480,L(2,.6),()=>{ x.moveTo(0,-270); x.quadraticCurveTo(110,-170,0,-70); x.quadraticCurveTo(-110,-170,0,-270); x.moveTo(-18,-80); x.lineTo(18,-80); x.lineTo(75,200); x.lineTo(-75,200); x.closePath(); }, '#c3c8cc',{id:8});
      card(1520,730,380,90,L(2,.4,.3),C.ink,()=>text('LOMBARDI TROPHY',0,3,42,{color:C.white}));
      hi('VINCE LOMBARDI',760,720,100,L(2,.5,1.2)); text('won the first two',760,820,42,{fam:'Inter',wt:700}); }
  }
},
lore2(L,lt){
  chapter('4','THE LORE',1);
  if(!L(1,.01)){
    hi('SEVEN!',950,220,140,L(0,.5));
    [['TOM BRADY','Super Bowls',C.blue,400],['LEWIS HAMILTON','F1 titles',C.teal,950],['M. SCHUMACHER','F1 titles',C.red,1500]].forEach((d,i)=>{ const p=L(0,.5,i? 2+i*.7 : .3);
      card(d[3],600,470,460,p,d[2],()=>{ text('7',0,-60,250,{color:C.white}); text(d[0],0,120,58,{color:C.white}); text(d[1],0,180,32,{fam:'Inter',wt:700,color:C.white}); });
      for(let j=0;j<7;j++) cut(d[3]-180+j*60,330,L(0,.3,(i?2+i*.7:.3)+j*.12),circ(22),C.yel,{id:i*10+j,border:6}); });
  } else if(!L(3,.01)){
    card(520,520,760,560,L(1,.5),'#24563a',()=>{ text('GREEN BAY PACKERS',0,-200,68,{color:'#ffcf33'}); text('owned by their FANS',0,190,44,{fam:'Inter',wt:800,color:C.white}); });
    for(let i=0;i<15;i++) player(310+(i%5)*105, 440+Math.floor(i/5)*90, L(1,.3,.3+i*.07), '#d9a400', .42);
    if(L(2,.01)){ card(1390,520,720,560,L(2,.5),C.blue,()=>{ text('DETROIT LIONS',0,-200,76,{color:C.white}); text('0',0,0,290,{color:C.white}); text('Super Bowl appearances',0,200,40,{fam:'Inter',wt:800,color:C.white}); },.02);
      scribble(1390,520,150,170,L(2,.6,1.3),C.yel,14); }
  } else {
    text('LAST CHAMPIONS  •  FEBRUARY 2026',950,220,60,{color:C.gray});
    card(950,530,1400,440,L(3,.5),C.ink,()=>{ text('SEATTLE SEAHAWKS',-370,-110,60,{color:C.white}); text('NEW ENGLAND PATRIOTS',370,-110,60,{color:C.white}); text(String(Math.round(29*ease(L(3,1.2,.8)))),-390,70,240,{color:C.yel}); text(String(Math.round(13*ease(L(3,1.2,.8)))),390,70,240,{color:C.gray}); text('–',0,60,160,{color:C.white}); });
    tag('CHAMPIONS 🏆',560,790,L(3,.5,2),{bg:C.yel,color:C.ink,size:52,rot:-.04});
  }
},
dramatitle(L,lt){
  x.fillStyle=C.red; x.fillRect(-20,0,W+40,H);
  for(let i=0;i<14;i++) ball(rnd(i)*BW, (rnd(i+20)*H + lt*90*(1+rnd(i)))%H, 1, .5+rnd(i+3)*.4, lt+i);
  card(950,480,1100,560,L(0,.5),C.paper,()=>{ text('NOW,',0,-170,90); text('THE DRAMA',0,0,210); text('as of December 31, 2026',0,170,48,{fam:'Inter',wt:800,color:C.red}); },-.03);
},
rodgers(L,lt){
  chapter('5','DRAMA #1',L(0,.4));
  hi('THE QB vs. THE COACH',950,210,100,L(0,.6));
  player(330,620,L(0,.5,.5),'#c99700',1.8,'QB'); tag('AARON RODGERS',330,830,L(0,.5,1.5));
  player(1570,620,L(0,.5,.9),C.ink,1.8,'HC'); tag('MIKE McCARTHY',1570,830,L(0,.5,1.9));
  if(L(0,.01,3) && !L(1,.01)) tag('BENCHED',330,390,L(0,.4,3),{bg:C.red,size:60,rot:-.1});
  if(L(1,.01) && !L(2,.01)){ card(760,480,600,250,L(1,.5),C.white,()=>{ text('“He fell asleep',0,-40,66); text('in meetings!”',0,45,66); }); tag('RODGERS\u2019 CLAIM',760,650,L(1,.4,.6),{bg:C.yel,color:C.ink,size:34});
    for(let i=0;i<3;i++){ const q=(lt*.5+i/3)%1; x.save(); x.globalAlpha=(1-q)*L(1,.4,3); text('Z',1600+q*130,450-q*170,50+q*60,{color:C.blue}); x.restore(); } }
  if(L(2,.01) && !L(3,.01)){ card(950,490,640,190,L(2,.4),C.red,()=>text('CUT!',0,6,150,{color:C.white}),-.08);
    card(950,710,660,160,L(2,.5,1.3),C.white,()=>{ text('Team president:',0,-35,34,{fam:'Inter',wt:700,color:C.gray}); text('backs the coach 100%',0,28,56); }); }
  if(L(3,.01)){ card(950,470,660,250,L(3,.5),C.teal,()=>{ text('F1 VERSION:',0,-65,44,{fam:'Inter',wt:900}); text('driver roasts boss',0,12,64,{color:C.white}); text('on a podcast',0,82,64,{color:C.white}); }); f1car(950,700,L(3,.4,.4),C.red,1.6);
    tag('STILL NO NEW TEAM',950,840,L(3,.5,3.6),{bg:C.yel,color:C.ink,size:42}); }
  source('Sources: NFL.com, ESPN (Nov. 2026)');
},
fumble(L,lt){
  chapter('5','DRAMA #2',L(0,.4));
  hi('THE CHRISTMAS FUMBLE',950,210,100,L(0,.6));
  if(!L(1,.01)){ card(950,530,1100,400,L(0,.5,.6),C.ink,()=>{ text('BILLS',-300,-90,100,{color:C.white}); text('BRONCOS',300,-90,100,{color:C.white}); text('24',-300,70,200,{color:C.yel}); text('20',300,70,200,{color:C.gray}); text('🎄',0,0,130); }); return; }
  // diagram: turf, a ball carrier going down, loose ball
  card(720,560,1060,520,L(1,.5),'#cfe6ee',()=>{ x.fillStyle=C.green; x.fillRect(-530,120,1060,140); });
  const col='#e8701a';
  x.save(); x.lineCap='round'; x.lineJoin='round'; x.strokeStyle=col; x.lineWidth=58;
  if(L(1,.01,.3)){ x.beginPath(); x.moveTo(680,455); x.lineTo(560,570); x.lineTo(480,660); x.lineTo(350,625); x.stroke(); x.beginPath(); x.moveTo(560,570); x.lineTo(690,620); x.lineTo(720,675); x.stroke(); x.beginPath(); x.moveTo(670,465); x.lineTo(800,520); x.stroke(); }
  x.restore();
  cut(725,400,L(1,.4,.3),circ(58),C.blue,{id:14});
  const q=ease(L(1,1,2.2)); ball(lerp(815,1090,q), lerp(525,655,q*q), L(1,.3,.3), .55, q*5);
  scribble(480,662,75,62,L(1,.7,3.4)); tag('KNEE ON GROUND?',470,780,L(1,.4,4),{bg:C.red,size:36});
  text('simplified drawing',1200,335,24,{fam:'Inter',wt:600,color:C.gray,align:'right'});
  if(L(2,.01) && !L(3,.01)){ card(1590,520,420,360,L(2,.4),C.white,()=>{ text('THE RULE',0,-110,60,{color:C.red}); text('Knee down =',0,0,56); text('play is over.',0,75,56); }); }
  if(L(3,.01)){ card(1560,430,500,200,L(3,.4,.3),C.red,()=>{ text('CALL',0,-42,86,{color:C.white}); text('STANDS',0,48,86,{color:C.white}); },-.1);
    tag('not “clear and obvious”',1560,610,L(3,.5,1.2),{size:30}); tag('F1 fans: stewards debate!',1560,740,L(3,.5,3.6),{bg:C.teal,color:C.ink,size:30}); }
  source('Sources: NFL statement via Yahoo Sports, CBS Sports, ESPN');
},
mvp(L,lt){
  chapter('5','DRAMA #3',L(0,.4));
  hi('WHO IS THE MVP?',950,210,110,L(0,.6)); text('Most Valuable Player',950,305,42,{fam:'Inter',wt:800,color:C.gray});
  card(720,590,1020,440,L(0,.5,.6),C.ink,()=>text('TIMING TOWER',-460,-175,40,{color:C.gray,align:'left'}));
  const row=(y,pos,name,team,col,gap,p)=>{ if(!p) return; const X=lerp(-900,240,ease(p)); x.fillStyle='#2b2825'; x.fillRect(X,y-55,960,110); x.fillStyle=C.white; x.fillRect(X+12,y-40,90,80); text(pos,X+57,y+3,58); x.fillStyle=col; x.fillRect(X+118,y-40,14,80); text(name,X+160,y-10,58,{color:C.white,align:'left'}); text(team,X+160,y+34,26,{fam:'Inter',wt:700,color:C.gray,align:'left'}); text(gap,X+930,y+3,46,{color:C.yel,align:'right'}); };
  row(540,'1','BROCK PURDY','San Francisco 49ers','#c8102e','FAVORITE',L(1,.5));
  row(680,'2','JOSH ALLEN','Buffalo Bills','#1f6fd1','CLOSING ▲',L(1,.5,2.6));
  if(L(2,.01)){ card(1580,520,500,370,L(2,.5),C.teal,()=>{ text('F1 2026 CHAMPION',0,-125,48); text('KIMI',0,-20,100,{color:C.white}); text('ANTONELLI',0,90,100,{color:C.white}); },.03); f1car(1580,790,L(2,.4,.5),C.ink,1.5); }
  source('Sources: MVP odds coverage entering Week 17; RaceFans / dubicars');
},
playoffs(L,lt){
  chapter('6','PLAYOFF WATCH',L(0,.4));
  hi('7 SPOTS TAKEN, 7 TO GO',950,210,100,L(0,.6));
  const list=[['BILLS','13-2',C.blue],['JAGUARS','11-4','#006778'],['BRONCOS','11-4','#e8701a'],['49ERS','13-2','#c8102e'],['PANTHERS','9-6','#0085ca'],['BEARS','12-3','#0b162a'],['LIONS','12-3','#0076b6']];
  text('AFC',560,330,60,{color:C.red}); text('NFC',1340,330,60,{color:C.blue});
  list.forEach((d,i)=>{ const a=i<3, px=a?560:1340, py=420+(a?i:i-3)*112; const p=L(1,.4,a? i*.55 : 1.9+(i-3)*.6);
    card(px,py,620,92,p,d[2],()=>{ text(d[0],-270,4,60,{color:C.white,align:'left'}); text(d[1],270,4,52,{color:C.yel,align:'right'}); }); });
  if(!L(2,.01)) text('? ? ? ?',560,780,90,{color:C.gray});
  if(L(2,.01)){ scribble(1340,756,360,66,L(2,.6),C.red,11); tag('LIONS YEAR?!',560,780,L(2,.5,.7),{bg:C.yel,color:C.ink,size:60,rot:-.05}); }
  source('Records entering Week 17. Sources: Yahoo Sports, Bleacher Report');
},
raceafc(L,lt){
  chapter('6','THE RACE: AFC',L(0,.4));
  hi('WHO GETS IN?',950,210,120,L(0,.6));
  if(!L(3,.01)){
    if(!L(1,.01)){ for(let i=0;i<7;i++) card(410+i*180,560,150,200,L(0,.4,.5+i*.2),C.ink,()=>text('?',0,8,140,{color:C.yel}),(i%2-.5)*.08); tag('7 SPOTS LEFT',950,780,L(0,.5,2),{bg:C.red,size:54}); }
    else {
      card(540,590,700,480,L(1,.5),'#e8601a',()=>{ text('BENGALS',0,-160,110,{color:C.white}); text('10-5',0,-60,60,{color:C.yel}); text('beat the RAVENS',0,60,64,{color:C.white}); text('= division winners',0,150,44,{fam:'Inter',wt:800,color:C.white}); },-.02);
      if(L(2,.01)) card(1360,590,700,480,L(2,.5),'#c8102e',()=>{ text('CHIEFS',0,-160,110,{color:C.white}); text('10-5',0,-60,60,{color:C.yel}); text('beat the CHARGERS',0,60,64,{color:C.white}); text('= in the playoffs',0,150,44,{fam:'Inter',wt:800,color:C.white}); },.02);
    }
  } else {
    [['STEELERS','8-6-1','#1b1b1b'],['PATRIOTS','8-7','#10305a'],['BROWNS','8-7','#4a2a14']].forEach((d,i)=>card(420+i*530,500,460,300,L(3,.5,.6+i*.7),d[2],()=>{ text(d[0],0,-40,92,{color:C.white}); text(d[1],0,75,70,{color:C.yel}); },(i-1)*.03));
    for(let i=0;i<2;i++){ const X=690+i*520, p=L(3,.4,.2+i*.2); cut(X,745,p,()=>{ x.rect(-60,-110,22,200); x.rect(-60,0,130,24); x.rect(48,0,22,90); },'#a9702f',{id:70+i,border:10}); }
    if(L(4,.01)){ tag('WIN...',420,740,L(4,.4),{bg:C.yel,color:C.ink,size:56,rot:-.06}); tag('...AND HOPE',1480,740,L(4,.4,1),{bg:C.red,size:56,rot:.06}); }
  }
  source('Week 17 scenarios. Sources: NFL.com, ESPN, Sports Illustrated');
},
racenfc(L,lt){
  chapter('6','THE RACE: NFC',L(0,.4));
  if(!L(1,.01)){
    hi('NFC EAST SHOWDOWN',950,210,110,L(0,.6));
    card(550,560,640,420,L(0,.5,.5),'#0b2265',()=>{ text('GIANTS',0,-90,130,{color:C.white}); text('8-6-1',0,30,66,{color:C.yel}); text('need a WIN',0,130,56,{color:C.white}); },-.02);
    text('+',950,560,180,{color:C.red});
    card(1350,560,640,420,L(0,.5,3),'#5a1414',()=>{ text('WASHINGTON',0,-90,110,{color:C.white}); text('7-7-1',0,30,66,{color:'#ffb612'}); text('to LOSE',0,130,56,{color:C.white}); },.02);
  } else if(!L(2,.01)){
    hi('WIN AND YOU\u2019RE IN',950,210,110,L(1,.5));
    const row=(y,a,b,col,p)=>card(950,y,1300,200,p,col,()=>{ text(a,-420,6,100,{color:C.white}); text('beat',0,6,50,{fam:'Inter',wt:800,color:'#ffffffbb'}); text(b,420,6,100,{color:C.white}); });
    row(440,'VIKINGS','JETS','#4f2683',L(1,.5,.2)); row(690,'SEAHAWKS','PANTHERS','#002244',L(1,.5,2.8));
  } else {
    hi('WAITING FOR A SLIP',950,210,110,L(2,.5));
    card(550,540,640,380,L(2,.5,.2),'#003594',()=>{ text('RAMS',0,-40,150,{color:'#ffd100'}); text('8-7',0,100,70,{color:C.white}); },-.03);
    card(1350,540,640,380,L(2,.5,.6),'#24563a',()=>{ text('PACKERS',0,-40,140,{color:'#ffcf33'}); text('8-7',0,100,70,{color:C.white}); },.03);
    if(L(2,.01,3.2)){ scribble(1350,540,370,230,L(2,.7,3.2)); tag('SEATTLE WIN = PACKERS OUT',1350,815,L(2,.4,3.4),{bg:C.red,size:36}); }
  }
  source('Week 17 scenarios. Sources: NFL.com, ESPN, Bleacher Report');
},
north(L,lt){
  chapter('6','THE BIG ONE',L(0,.4));
  hi('WINNER TAKES THE NORTH',950,210,110,L(0,.5,.2));
  const k=L(2,3,.2), shake=Math.sin(lt*9)*6;
  if(!L(2,.01)){
    card(500,560,640,420,L(0,.5,.4),'#0b162a',()=>{ text('BEARS',0,-50,160,{color:'#e8601a'}); text('12-3',0,110,90,{color:C.white}); },-.03);
    card(1400,560,640,420,L(0,.5,.9),'#0076b6',()=>{ text('LIONS',0,-50,160,{color:C.white}); text('12-3',0,110,90,{color:'#dfe3e6'}); },.03);
    cut(950,560,L(0,.5,1.3),circ(105),C.yel,{id:88,inner:()=>text('VS',0,8,120)});
    if(L(1,.01)) tag('unless it\u2019s a tie!',950,815,L(1,.4),{size:42,rot:-.02});
  } else {
    card(950,560,1500,460,L(2,.4),'#3a3a3e',()=>{ x.strokeStyle='#ffffff99'; x.lineWidth=8; x.setLineDash([40,30]); x.beginPath(); x.moveTo(-750,0); x.lineTo(750,0); x.stroke(); x.setLineDash([]);
      for(let r=0;r<16;r++) for(let c=0;c<2;c++){ x.fillStyle=(r+c)%2?C.ink:C.white; x.fillRect(620+c*30,-230+r*29,30,29); } });
    const car=(y,col,off,label)=>{ const X=lerp(330,1430,k)+off; x.save(); x.translate(X,y); x.rotate(Math.PI/2); f1car(0,0,1,col,2); x.restore(); tag(label,X-190,y,1,{bg:col,size:36}); };
    car(450,'#e8601a',shake*4,'BEARS'); car(670,'#0076b6',-shake*4,'LIONS');
    tag('LAST LAP!',950,850,L(2,.4,1),{bg:C.yel,color:C.ink,size:46,rot:.03});
  }
},
outro(L,lt){
  if(!L(1,.01)){
    chapter('7','FINISH LINE',L(0,.4));
    hi('SUPER BOWL LXI',950,280,170,L(0,.6,.3));
    card(580,620,620,320,L(0,.5,1.5),C.ink,()=>{ text('FEB 14',0,-40,150,{color:C.yel}); text('2027 • Valentine’s Day ❤',0,95,38,{fam:'Inter',wt:800,color:C.white}); },-.03);
    card(1320,620,620,320,L(0,.5,2.3),C.blue,()=>{ text('SoFi STADIUM',0,-30,90,{color:C.white}); text('near Los Angeles',0,80,40,{fam:'Inter',wt:800,color:C.white}); },.03);
  } else if(!L(2,.01)){
    hi('4 DOWNS',950,300,170,L(1,.4)); hi('10 YARDS',950,520,170,L(1,.4,.8)); hi('LOTS OF DRAMA',950,740,170,L(1,.4,1.6),{hl:'#ff9d8a'});
  } else {
    for(let i=0;i<5;i++){ const on=L(2,.01,.2+i*.28)>0, off=L(2,.01,2.0)>0; card(590+i*180,270,140,140,L(2,.3),C.ink,()=>{ x.fillStyle=(on&&!off)?'#ff2d1a':'#48423c'; x.beginPath(); x.arc(0,0,48,0,7); x.fill(); }); }
    const k=L(2,1.4,2.0); ball(lerp(-200,950,ease(k)),590-Math.sin(k*Math.PI)*120,k>0?1:0,1.9,k*12.2-.35);
    hi('AWAY WE GO!',950,790,150,L(2,.5,2.0));
    for(let i=0;i<60&&L(2,.01,2);i++){ const q=L(2,3,2); x.fillStyle=[C.red,C.blue,C.yel,C.teal][i%4]; x.save(); x.translate(rnd(i)*BW, -40+q*(400+rnd(i+9)*700)); x.rotate(i+lt*4); x.fillRect(-10,-5,20,10); x.restore(); }
  }
},
};

// ---------- subtitles ----------
function chunk(line){
  const words=line.text.split(' '), out=[]; let cur=[];
  for(const w of words){ cur.push(w); const s=cur.join(' ');
    if(s.length>72){ const last=cur.pop(); out.push(cur.join(' ')); cur=[last]; }
    else if(/[.!?]$/.test(w) && s.length>34){ out.push(s); cur=[]; } }
  if(cur.length){ const s=cur.join(' '); if(s.length<14 && out.length && out.at(-1).length+s.length<86) out[out.length-1]+=' '+s; else out.push(s); }
  const total=out.join('').length; let t=line.start;
  return out.map(s=>{ const d=(line.end-line.start)*s.length/total; const r={text:s,start:t,end:t+d}; t+=d; return r; });
}
let SUBS=[];
function subtitles(t){
  const i=SUBS.findIndex((s,k)=>t>=s.start && t < Math.min(s.end+.25, SUBS[k+1]?.start ?? 1e9)); if(i<0) return;
  const s=SUBS[i].text; const size=44; const w=width(s,size,'Inter',700)+56;
  x.fillStyle='rgba(18,16,14,.9)'; x.beginPath(); x.roundRect(950-w/2,940,w,80,10); x.fill();
  text(s,950,982,size,{fam:'Inter',wt:700,color:'#fff'});
}

let grain;
function paper(){
  if(!grain){ grain=document.createElement('canvas'); grain.width=W; grain.height=H; const g=grain.getContext('2d');
    g.fillStyle=C.paper; g.fillRect(0,0,W,H);
    for(let i=0;i<60000;i++){ g.fillStyle=rnd(i)>.5?'rgba(90,70,40,.10)':'rgba(255,255,255,.35)'; g.fillRect(rnd(i+.1)*W,rnd(i+.2)*H,1+rnd(i+.3)*2,1+rnd(i+.4)*2); }
    g.strokeStyle='rgba(60,90,130,.07)'; g.lineWidth=1; for(let a=0;a<W;a+=60){g.beginPath();g.moveTo(a,0);g.lineTo(a,H);g.stroke();} for(let a=0;a<H;a+=60){g.beginPath();g.moveTo(0,a);g.lineTo(W,a);g.stroke();}
  }
  x.drawImage(grain,0,0);
}
window.draw = t => {
  T=t; const sc=TL.scenes.find(s=>t<s.end) || TL.scenes.at(-1), lt=t-sc.start;
  const L=(i,d=.5,delay=0)=> { const v=(t - sc.lines[i].start - delay + (i===0?.15:0))/d; return v<=0?0:Math.min(v,1); };
  x.setTransform(1,0,0,1,0,0); paper();
  x.save(); x.translate((W-BW)/2,0);
  // slow camera push
  const z=1+Math.min(lt/(sc.end-sc.start),1)*.022; x.translate(950,500); x.scale(z,z); x.translate(-950,-500);
  S[sc.name](L,lt); x.restore();
  x.save(); x.translate((W-BW)/2,0); subtitles(t); x.restore();
  // paper-wipe transition between scenes
  for(const s of TL.scenes.slice(1)){ const d=t-s.start; if(Math.abs(d)<.22){ const q=(d+.22)/.44; x.fillStyle=C.yel; const X=lerp(-W*1.3,W*1.3,q); x.beginPath(); x.moveTo(X,0); x.lineTo(X+W*1.15,0); x.lineTo(X+W*1.05,H); x.lineTo(X-100,H); x.fill(); } }
  return true;
};
window.init = async (tl, atlas, fonts) => {
  TL=tl; SUBS=tl.scenes.flatMap(s=>s.lines.flatMap(chunk));
  for(const [fam,wt,data] of fonts){ const f=new FontFace(fam,`url(data:font/woff2;base64,${data})`,{weight:wt}); await f.load(); document.fonts.add(f); }
  const path=o=>new Path2D(d3.geoPath()(o));
  const proj=d3.geoAlbersUsa().scale(1300).translate([487.5,305]);
  // 32 teams by home city (shared cities nudged apart)
  const ll=[[-78.8,42.8],[-80.2,25.9],[-71.3,42.1],[-74.3,40.9],[-76.6,39.3],[-84.5,39.1],[-81.7,41.5],[-80,40.4],[-95.4,29.7],[-86.2,39.8],[-81.6,30.3],[-86.8,36.2],[-105,39.7],[-94.5,39],[-115.2,36.1],[-117.9,33.4],[-97.1,32.7],[-73.4,40.6],[-75.2,39.9],[-77,38.9],[-87.6,41.9],[-83,42.3],[-88,44.5],[-93.3,45],[-84.4,33.8],[-80.8,35.2],[-90.1,30],[-82.5,28],[-112.3,33.5],[-119,34.6],[-122,37.4],[-122.3,47.6]];
  US={nation:path(topojson.feature(atlas,atlas.objects.nation)), states:path(topojson.mesh(atlas,atlas.objects.states)), teams:[]};
  // atlas is pre-projected with scale 1300, translate [487.5,305]
  US.teams=ll.map(p=>proj(p));
  US.in=new Set([0,2,5,7,10,12,13,30,29,20,21,23,25,31]);
  window.SUBS=SUBS; return true;
};

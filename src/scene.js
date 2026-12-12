const sky=$('sky'),ctx=sky.getContext("2d",{alpha:false});
const {sin,cos,sqrt,abs,min,max,round,floor,PI,pow,exp,hypot}=Math,TAU=PI*2;
const clamp=(x,l=0,h=1)=>min(h,max(l,x)),mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>(x=clamp(x),x*x*(3-2*x));
let seed=251223;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),signed=()=>rand()*2-1;
const weakMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function paper(w,h=w){const c=document.createElement('canvas');c.width=round(w);c.height=round(h);return c}
function ring(g,x,y,r,c){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()}
function gradient(g,x,y,r,colors){
 const grad=g.createRadialGradient(x,y,0,x,y,r);
 for(const [p,c] of colors)grad.addColorStop(p,c);
 return grad
}
function fog(g,x,y,w,h,c,a=1){
 g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha=a;g.fillStyle=gradient(g,0,0,1,[[0,c],[1,c+'00']]);g.fillRect(-1,-1,2,2);g.restore()
}
function polygon(g,pts,col){
 g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.closePath();g.fillStyle=col;g.fill()
}
function aura(color,hot,core){
 const c=paper(96),g=c.getContext('2d');
 g.fillStyle=gradient(g,48,48,48,[[0,core],[.1,core],[.19,hot],[.26,color+'9a'],[.48,color+'39'],[.7,color+'13'],[1,color+'00']]);g.fillRect(0,0,96,96);return c
}
const glow=aura('#ffad37','#ffe483','#ffffee'),ice=aura('#82cfff','#c9e7ff','#ffffff'),ruby=aura('#ff4242','#ff8062','#fff1be');
function spark(){
 const c=paper(128),g=c.getContext('2d');g.drawImage(glow,0,0,128,128);
 g.translate(64,64);
 for(let i=0;i<4;i++){
  const w=i%2===0?60:46;g.fillStyle='#fff5ce';
  g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(-.6,-8,0,-w);g.quadraticCurveTo(.6,-8,1,0);g.fill();g.rotate(PI/2)
 }
 g.rotate(PI/4);
 for(let i=0;i<4;i++){polygon(g,[[-1,0],[0,-21],[1,0]],'#fffbe5cb');g.rotate(PI/2)}
 return c
}
const flare=spark();
function bead(color){
 const c=paper(32),g=c.getContext('2d');ring(g,16,16,14,gradient(g,11,9,22,[[0,'#fffde6'],[.28,color],[.75,color],[1,color+'30']]));return c
}
const beads=['#2a8385','#6abbaa','#80ecd1','#228170','#318471','#e49737','#ffda81','#ffefa9','#ffbd53','#ffe8b9','#fff9dc','#ca3844','#85ccff'].map(bead);
function bauble(kind){
 const c=paper(128),g=c.getContext('2d');
 const [shine,edge,lit,mid,dark]=[
  ['#ff7668','#ffc98a','#ff2d37','#ab0019','#440319'],
  ['#fff3bf','#fff5ae','#ffcd57','#c17322','#633114'],
  ['#fffdf5','#fff6db','#f8dbba','#c6956e','#683a35']
 ][kind];
 g.fillStyle='#b48c47';g.fillRect(53,8,22,16);g.fillStyle='#fff0ae';g.fillRect(55,9,6,12);
 ring(g,64,69,53,gradient(g,45,37,88,[[0,shine],[.28,lit],[.64,mid],[.8,dark],[.94,mid],[1,edge]]));
 g.save();g.beginPath();g.arc(64,69,52,0,TAU);g.clip();
 fog(g,54,108,44,16,edge,.47);fog(g,109,53,17,39,edge,.67);
 g.translate(44,38);g.rotate(-.55);g.scale(1,.49);ring(g,0,0,16,'#fffaeacf');g.restore();
 ring(g,66,30,4,'#fffbee');ring(g,98,51,3,'#fff4dabe');ring(g,34,87,2.4,'#fff1c6ae');
 g.strokeStyle='#ffdd9377';g.lineWidth=2;g.beginPath();g.arc(64,69,51,.6,3);g.stroke();
 return c
}
const baubles=[0,1,2].map(bauble);
function topStar(){
 const c=paper(320),g=c.getContext('2d');g.translate(160,164);
 const points=Array.from({length:10},(_,i)=>[sin(i*PI/5)*(i%2?62:152),-cos(i*PI/5)*(i%2?62:152)]);
 const palette=['#fff4bc','#ffc04c','#ffe695','#b9691c','#ffd75d','#eca031','#ffefa3','#d68220','#fff0bf','#ffbf32'];
 for(let i=0;i<10;i++){
  const a=points[i],b=points[(i+1)%10];polygon(g,[[0,0],a,b],palette[i]);g.strokeStyle=palette[i];g.lineWidth=1;g.stroke()
 }
 polygon(g,points,'#ffffff04');g.strokeStyle='#fff6bf';g.lineWidth=4;g.stroke();
 g.scale(.76,.76);polygon(g,points,'#ffffff03');g.strokeStyle='#fff9d785';g.lineWidth=2;g.stroke();
 fog(g,0,-16,84,84,'#fffbcb',.82);return c
}
const crown=topStar();
let W,H,dpr,cx,starY,ty,th,radius,ground,S,backdrop,stars=[],snow=[],dust=[],frontier,frameBox;
let album=[],page=0,per=8,opened=false,focusIndex=-1,hover=-1,layout=[],hits=[],busy=false,dirty=false;
let turn=0,spin=0,drag=null,swell=0,from=0,start=0,duration=1,clock=0,last=0;
function resize(){
 W=max(1,root.clientWidth);H=max(1,root.clientHeight);
 dpr=min(window.devicePixelRatio||1,1.85,max(1,sqrt(3000000/(W*H))));
 sky.width=round(W*dpr);sky.height=round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 cx=.5*W;
 const rect=root.getBoundingClientRect(), hh=root.querySelector('.hero').getBoundingClientRect(),dock=root.querySelector('.dock').getBoundingClientRect(),hint=root.querySelector('.hint').getBoundingClientRect();
 const titleBottom=hh.bottom-rect.top;
 frontier=(hint.height>0?hint.top:dock.top)-rect.top;
 starY=max(titleBottom+min(.054*H,.11*W),H*.178);
 ground=frontier-clamp(H*.023,10,26);
 ty=starY+min((ground-starY)*.059,.082*W);th=max(100,(ground-ty)*.932);
 radius=min(.444*th,W*.415);S=clamp(th/510,.47,2.1);
 frameBox={top:Math.max(titleBottom+16,(H<460?55:72)),bottom:frontier-6};
 per=W<570?6:8;if(H<465)per=6;
 page=clamp(page,0,max(0,Math.ceil(album.length/per)-1));updateLabels();
 background();arrange()
}
function background(){
 seed=18239;
 const b=paper(W*dpr,H*dpr),g=b.getContext('2d');g.scale(dpr,dpr);
 const v=g.createLinearGradient(0,0,0,H);
 v.addColorStop(0,'#040b18');v.addColorStop(.49,'#091c30');v.addColorStop(.85,'#14354a');v.addColorStop(1,'#061221');
 g.fillStyle=v;g.fillRect(0,0,W,H);
 fog(g,cx,H*.57,W*.67,H*.71,'#165274',.48);
 fog(g,cx,ground*.87,W*.58,H*.32,'#467b96',.34);
 fog(g,cx,ground*.92,radius*1.8,H*.36,'#89b4bf',.13);
 fog(g,cx,starY,radius*1.25,radius*1.25,'#607584',.14);
 for(let i=0;i<96;i++){
  let x=rand()*W,y=ground*.62-x*.1+signed()*.12*H;
  fog(g,x,y,45+110*rand(),20+40*rand(),i%2?'#518bba':'#253865',rand()*.055)
 }
 for(let i=0;i<W*H/650;i++)ring(g,rand()*W,rand()*ground,(.24+rand()*.68)*min(1.28,S+.35),'rgba(210,231,255,'+(.1+rand()*.58)+')');
 stars=Array.from({length:clamp(round(W*H/8100),54,340)},()=>[rand()*W,rand()*ground,.7+rand()**3*2.65,rand()*TAU,rand()]);
 // Far mountain silhouettes and firs beyond the lake.
 function fir(x,y,h,tint){
  g.fillStyle=tint;g.fillRect(x-h*.012,y-h*.85,h*.024,h*.85);
  for(let i=0;i<11;i++){
   let u=i/11,w=h*(.045+u*.175)*(.66+.54*rand()),l=y-h*(1-u*.87);
   let left=[],right=[];
   for(let j=0;j<=6;j++){
    let f=j/6,yy=l+h*(.17*f+.035*rand());
    left.push([x-w*f*(.7+.4*rand()),yy]);right.unshift([x+w*f*(.7+.4*rand()),yy+h*.01*(1+rand())])
   }
   polygon(g,left.concat([[x,l+h*.14]],right),tint)
  }
 }
 for(let k=0;k<3;k++){
  const col=['#153248','#0d263b','#091c2e'][k];
  let bank=[];
  for(let x=-3;x<W+9;x+=6){
   let u=abs(x-cx)/cx,y=ground-H*(.062-.026*k+pow(u,2.2)*(.12-.026*k)+.014*sin(x/67+k)+.006*sin(x/28+k*6));
   bank.push([x,y]);
   if(rand()<.8)fir(x,y+4,H*(.01+rand()**2*.06)*(u+.26)*(1+k*.45),col)
  }
  polygon(g,bank.concat([[W,H],[0,H]]),col)
 }
 for(let i=0;i<92;i++){
  const x=rand()*W,y=ground-H*(.024+.052*((x-cx)/cx)**2)+signed()*4;
  if(rand()<.54)g.drawImage(glow,x-5,y-5,10,10)
 }
 let iceLine=ground-H*.007;
 const lake=g.createLinearGradient(0,iceLine,0,H);lake.addColorStop(0,'#163249');lake.addColorStop(.1,'#10283d');lake.addColorStop(1,'#020915');g.fillStyle=lake;g.fillRect(0,iceLine,W,H-iceLine);
 for(let i=0;i<W*1.3;i++){const x=rand()*W,y=iceLine+rand()**2*H*.21;g.fillStyle='rgba(111,173,205,'+rand()*.112+')';g.fillRect(x,y,rand()**2*50+1,.35+rand()*.9)}
 fog(g,cx,ground,radius*1.8,th*.18,'#9ecfea',.24);fog(g,cx,ground,radius*1.19,th*.115,'#ffc371',.29);
 fog(g,cx,ground-5*S,radius*.72,th*.042,'#ffda94',.26);
 for(let i=0;i<460;i++){
  let a=rand()*TAU,l=rand()**1.35,x=cx+sin(a)*l*radius*1.4,y=ground+cos(a)*l*12*S+rand()**2*H*.16;
  g.fillStyle='rgba(255,210,136,'+rand()*.24+')';g.fillRect(x,y,rand()*17*S,.4+rand()*.95)
 }
 for(let k=0;k<2;k++)for(let i=0;i<8;i++){
  const x=(i/8)**1.4*W*.145+(rand()-.5)*15;
  fir(k===0?x:W-x,ground+H*.05,(.11+rand()*.29)*H*(1-.63*i/8),'#061628')
 }
 const vig=g.createRadialGradient(cx,H*.48,W*.19,cx,H*.48,hypot(W,H)*.58);
 vig.addColorStop(0,'#01051100');vig.addColorStop(1,'#010510b9');g.fillStyle=vig;g.fillRect(0,0,W,H);
 backdrop=b;
 snow=Array.from({length:clamp(round(W*H/4500),80,370)},()=>[rand(),rand(),rand()**2,TAU*rand(),rand()]);
 dust=Array.from({length:660},()=>[rand()*TAU,.14+rand()*1.36,rand()**1.6,rand()*TAU,rand()]);
}




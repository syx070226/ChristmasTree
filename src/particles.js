const lights=[],layers=Array.from({length:44},()=>[]);let quality=1;
function put(t,r,a,diam,k,kind=0){
 const f=rand()*TAU,heart=rand(),factor=(kind===1||kind===2||kind===4?.97+.025*signed():heart<.68?.98+.067*signed():sqrt(rand())*.96),
 v=sin(f),c=cos(f);
 const spread=(1-factor)*.27*sin(f*35);const hx=v*v*v*factor+spread,hy=-(13*c-5*cos(2*f)-2*cos(3*f)-cos(4*f)+2.2)*factor/16;
 lights.push({t,x:r*sin(a),z:r*cos(a),d:diam,k,kind,hx,hy,cx:sin(f),cy:c,u:rand(),ph:TAU*rand(),speed:rand()*.9+.4,ns:signed(),phase:rand(),fade:0,X:0,Y:0,Z:0})
}
function makeLights(){
 seed=251299;
 // Drooping tips on whorls of densely lit evergreen branches.
 for(let j=0;j<12;j++){
  let t=.056+.083*j,r=.045+.964*t,arms=round(9+25*t);
  for(let arm=0;arm<arms;arm++){
   let az=TAU*(arm+rand()*.45)/arms+j*1.23,rr=r*(.87+.16*rand()),dy=signed()*.019;
   for(let m=0;m<23;m++){
    let s=rand()**.58,ang=az+signed()*(.064+.064*s)+.035*sin(7*s);
    let h=max(.012,t-(1-s)*min(t*.88,.125+.042*t)+dy+.018*signed()-.027*s**7),radius=rr*(.13+.87*s)+.021*signed();
    const pick=rand(),k=pick<.53?floor(rand()*5):pick<.93?5+floor(rand()*6):rand()<.55?11:12;
    put(h,radius,ang,(.7+rand()**1.5*(k<5?4.6:3.7))*(.75+.35*t),k)
   }
  }
 }
 for(let i=0;i<1150;i++){
  const h=rand()**.8;
  put(h,(.055+.94*h)*(.5+.55*sqrt(rand())),rand()*TAU,1.2+2.45*rand(),rand()<.78?7:10,rand()<.066?4:1)
 }
 // A continuous double helix of gold lights and small orbiting sparks.
 for(let i=0;i<2700;i++){
  let h=.014+i/2700*.969,a=.2-h*TAU*4.37,r=.085+1.00*h;
  let d=rand(),j=signed()**3;
  put(h+.006*j,r+.008*signed(),a+.008*signed(),i%16===0?4.1:1.12+1.65*d,i%7?7:10,i%16===0?2:3);
  if(i%3===0)put(h+.016+.013*signed(),r+.035+.015*signed(),a,1.2+rand()*1.75,6,3)
 }
 // Baubles are distributed separately to preserve generous space between them.
 for(let j=0;j<9;j++){
  const h=.115+j*.1005,n=round(h*17+3);
  for(let i=0;i<n;i++){
   const a=(i+rand()*.37)*TAU/n+j*2.78;
   put(h+.032*signed(),.066+.901*h,a,(13+rand()*12.5)*(.66+.43*h),(i+j*2)%5<2?0:(i+j*2)%5<4?1:2,5)
  }
 }
 for(let i=0;i<220;i++){const h=rand();put(h,(.13+h)*(.83+rand()*.37),TAU*rand(),.9+2.34*rand(),7,i%10===0?4:1)}
}
function sprite(pic,x,y,d,alpha=1){if(alpha<=.01||d<.35)return;ctx.globalAlpha=clamp(alpha);ctx.drawImage(pic,x-d*.5,y-d*.5,d,d)}
function surround(t){
 ctx.globalAlpha=1;ctx.drawImage(backdrop,0,0,W,H);
 for(const [x,y,d,p,u] of stars){
  let b=.47+.4*cos(p+t*(.68+u*.6));sprite(u>.78?flare:ice,x,y,d*6.2,b*.83)
 }
 for(const [a,r,b,p,m] of dust){
  let an=a+t*.052/(r+.35),x=cx+sin(an)*r*radius,y=ground+cos(an)*r*radius*.092+S*(cos(p*21.7)*6-5);
  let z=.45+.31*sin(t*1.4+p);sprite(m>.98?flare:glow,x,y,(2+12*b)*S,z*(1-swell*.5))
 }
 if(swell<1){
  fog(ctx,cx,ty+th*.63,radius*1.35,th*.62,'#ffb64a',.103*(1-swell));
  fog(ctx,cx,ty+th*.55,radius*.94,th*.53,'#4fbd9a',.105*(1-swell));
  for(let j=1;j<=5;j++)fog(ctx,cx,ty+th*(j*.166+.059),radius*(.16+.166*j),th*.16,'#032624',.66*(1-swell))
 }
}

function snowfall(t){
 for(const [x,y,z,a,p] of snow){
  const yy=((y+t*(.016+.059*z))%1)*(H+50)-25;
  let xx=x*(W+48)-24+cos(a+t*(.34+z*.43))*(8+z*24)+sin(.72*t+a)*4;
  let d=(.55+z**1.6*2.75)*min(1.3,S+.42),alpha=(.43+.31*sin(a+t*.77))*(.5+z*.48);
  if(z>.90){sprite(ice,xx,yy,d*6.5,alpha*.63);continue}
  ctx.globalAlpha=alpha;ring(ctx,xx,yy,d*.69,'#e8f7ff')
 }
 ctx.globalAlpha=1
}
function drawLights(t){
 let co=cos(turn),si=sin(turn),hbox=frameBox.bottom-frameBox.top,
 centerY=(frameBox.top+frameBox.bottom)*.5,withPics=album.length>0,
 love=min(W*.424,hbox*.51),wave=1+.021*sin(t*2.1),
 haloW=W*.47,haloH=hbox*.53;
 for(let k=0;k<44;k++)layers[k].length=0;
 let partial=swell*(1-swell)*4,boat=sin(turn*.65);
 for(let i=0;i<lights.length;i++){
  let p=lights[i],kind=p.kind;
  if(quality<1&&!kind&&i%4===0)continue;
  if(quality<.78&&i%4===1&&kind<2)continue;
  let theta=p.ph+t*p.speed;
  let x=p.x*co+p.z*si,z=p.z*co-p.x*si,project=1/(1-.104*z);
  let X=x*radius*project,Y=((p.t-.50)*th+z*radius*.088)*project+ty+th*.5;
  let op=1;
  if(swell>.0001){
   let u=clamp(swell+partial*(p.phase-.5)*.28),v=t*.089+turn*.46+p.ph;
   let ex,ey;
   if(withPics){
    let rad=.39+.67*sqrt(p.u);
    ex=haloW*(sin(v)*rad+.04*cos(theta));
    ey=centerY+haloH*(cos(v)*rad+.037*sin(theta));
    op=mix(1,(kind===5?.58:.29)*(.56+.40*p.u),u)
   }else{
    let side=p.u<.11&&kind!==5;
    ex=side?haloW*sin(v)*(.4+p.phase*.55):love*wave*(p.hx*(1-abs(boat)*.062)+p.ns*boat*.085+.014*sin(theta));
    ey=centerY+(side?cos(v)*haloH*(.5+p.phase*.43):love*wave*(p.hy+.015*cos(theta*.95)));
    op=1-u*(side?.58:kind===3?.46:.14)
   }
   X=mix(X,ex,u)+partial*radius*(p.ns*.92+sin(v)*.54);
   Y=mix(Y,ey,u)+partial*th*(p.cy*.47-.15);
   z=mix(z,p.ns*.85,u)
  }
  p.X=cx+X;p.Y=Y;p.Z=z;p.fade=op;
  if(p.X< -40||p.X>W+40||Y< -48||Y>H+48)continue;
  layers[clamp((22+z*18)|0,0,43)].push(p)
 }
 for(let k=0;k<44;k++){
  const group=layers[k];
  for(let i=0;i<group.length;i++){
   const p=group[i],kind=p.kind,x=p.X,y=p.Y,z=p.Z;
   let tw=.5+.5*sin(p.ph+t*p.speed*(kind===4?2.42:1.86)),depth=(clamp(.55+.65*z,.12,1));
   let d=p.d*S*(.93+.18*z)*(1-partial*.15),a=p.fade;
   if(kind===0){
    const green=p.k<5,level=(green?.72:1)*(.23+.82*depth)*(.63+.37*tw)*a;
    sprite(beads[green&&swell>.62&&!withPics?(p.ph>3?6:11):p.k],x,y,d,level);
   }else if(kind===5){
    const size=d*1.27*(1-swell*(withPics?.28:.37));
    sprite(baubles[p.k],x,y,size,a*clamp(.52+.92*z,.18,1));
   }else if(kind===3){
    if(z>-.035&&p.phase<.55&&swell<1)sprite(glow,x,y,d*5.2,(1-swell)*(.24+.27*depth));
    sprite(beads[p.k],x,y,d*1.32,a*(.18+.82*depth)*(.76+.24*tw))
   }else{
    const isStar=kind===4&&tw>.6,glint=isStar?(tw-.6)*2.5:0;
    const level=a*clamp(.28+.93*depth,.25,1)*(.37+.62*tw);
    sprite(kind===4?flare:kind===2?glow:p.k===10?ice:glow,x,y,d*(5.1+tw*1.8+glint*6),level);
    if(kind===2||glint>.5)sprite(glow,x,y,d*(9+glint*6),level*.45);
    if(kind===2)sprite(beads[10],x,y,d*1.04,level)
   }
  }
 }
 ctx.globalAlpha=1;
 const r=min(th*.072,W*.092),q=1-swell;
 if(q>.01){
  const y=starY+(weakMotion?0:sin(t*1.5)*1.9*S),b=.5+.5*sin(2*t),d=r*(1+.025*b)*q;
  fog(ctx,cx,y,r*3.9,r*3.9,'#ffa724',.23*q);
  sprite(glow,cx,y,r*6.0,(.64+.15*b)*q);
  sprite(crown,cx,y,d*2.12,q);
  sprite(flare,cx-d*.15,y-d*.28,d*(1.25+.65*b),.91*q);
  sprite(flare,cx+d*.55,y-d*.24,d*.5,(1-b)*q)
 }else if(!withPics){
  sprite(flare,cx,centerY,love*.28,.9);
  sprite(glow,cx,centerY,love*.51,.36)
 }
 ctx.globalAlpha=1
}




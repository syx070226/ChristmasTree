// Compare the local silhouette to the two poses demonstrated by this user.
// No webcam frame or calibration template is serialized into an exported tree.
const N=80,NN=N*N;
function median(a){a.sort((x,y)=>x-y);return a[a.length>>1]||0}
function silhouette(pix,bg){
 const dt=new Float32Array(NN),fg=new Uint8Array(NN),mask=new Uint8Array(NN);
 // Global shifts from webcam auto-exposure are estimated along the upper rim.
 const dr=[],dg=[],db=[];
 for(let y=0;y<.77*N;y+=3)for(let x=0;x<N;x+=3)if(x<6||x>N-7||y<5){
  let j=4*(y*N+x);dr.push(pix[j]-bg[j]);dg.push(pix[j+1]-bg[j+1]);db.push(pix[j+2]-bg[j+2])
 }
 let mr=clamp(median(dr),-42,42),mg=clamp(median(dg),-42,42),mb=clamp(median(db),-42,42);
 const nr=[],ng=[],nb=[];
 for(let y=43;y<53;y++)for(let x=34;x<46;x++){
  let j=4*(y*N+x);nr.push(pix[j]);ng.push(pix[j+1]);nb.push(pix[j+2])
 }
 const sr=median(nr),sg=median(ng),sb=median(nb);
 let center=0;
 for(let i=0;i<NN;i++){
  let j=i*4,r=pix[j],g=pix[j+1],b=pix[j+2];
  let a=r-bg[j]-mr,d=g-bg[j+1]-mg,f=b-bg[j+2]-mb;
  let diff=sqrt((a*a+2*d*d+f*f)*.25+.65*((a-d)**2+(f-d)**2));
  let color=abs((r-g)-(sr-sg))+abs((b-g)-(sb-sg));
  if(diff>16+min(35,color*.38)&&color<80&&abs(g-sg)<122)fg[i]=1
 }
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
  let i=y*N+x;
  let count=fg[i]+fg[i-1]+fg[i+1]+fg[i-N]+fg[i+N]+fg[i-N-1]+fg[i-N+1]+fg[i+N-1]+fg[i+N+1];
  if(count>=5){mask[i]=1;if(abs(x-40)<=9&&abs(y-48)<=9)center++}
 }
 if(center<87)return null;
 // Keep only the connected hand passing through the reticle.
 const queue=new Int32Array(NN),seen=new Uint8Array(NN);
 let best=null,score=0;
 for(let y=37;y<=59;y+=3)for(let x=28;x<=52;x+=3){
  let k=y*N+x;if(!mask[k]||seen[k])continue;
  let read=0,end=1,value=0;queue[0]=k;seen[k]=1;
  while(read<end){
   let n=queue[read++],xx=n%N,yy=(n/N)|0;
   if(abs(xx-40)<12&&abs(yy-48)<12)value+=6;
   for(let s of [n-1,n+1,n-N,n+N])if(mask[s]&&!seen[s]){seen[s]=1;queue[end++]=s}
  }
  if(value+end>score){score=value+end;best=queue.slice(0,end)}
 }
 if(!best||best.length<235||best.length>NN*.80)return null;
 mask.fill(0);let ymin=N,ymax=0,xmin=N,xmax=0;
 for(const n of best){mask[n]=1;dt[n]=1000;let x=n%N,y=n/N|0;xmin=min(xmin,x);xmax=max(xmax,x);ymin=min(ymin,y);ymax=max(ymax,y)}
 // A chamfer distance transform locates the palm independently of fingertip position.
 for(let i=N+1;i<NN-N-1;i++)if(mask[i])dt[i]=min(dt[i-1]+1,dt[i-N]+1,dt[i-N-1]+1.414,dt[i-N+1]+1.414);
 let rank=0,px=40,py=48,r=0;
 for(let i=NN-N-2;i>N;i--)if(mask[i]){
  dt[i]=min(dt[i],dt[i+1]+1,dt[i+N]+1,dt[i+N+1]+1.414,dt[i+N-1]+1.414);
  let x=i%N,y=i/N|0,weight=dt[i]-.17*hypot(x-40,y-48);
  if(weight>rank&&y<65){px=x;py=y;r=dt[i];rank=weight}
 }
 if(r<5.5||r>30||hypot(px-40,py-48)>22)return null;
 // Finger valleys make multiple separate runs across horizontal scan lines.
 let maxRuns=0,branched=0,lines=0,upper=0,area=0,perimeter=0;
 for(let y=ymin;y<=min(ymax,py+.94*r);y++){
  let runs=0,start=-1;
  for(let x=xmin;x<=xmax+1;x++){
   let n=y*N+x;
   if(mask[n]){
    if(start<0)start=x;
    if(!mask[n-1]||!mask[n+1]||!mask[n-N]||!mask[n+N])perimeter++;
    area++;if(y<py-r*.72)upper++
   }else if(start>=0){if(x-start>=max(2,r*.11))runs++;start=-1}
  }
  if(y<py-.35*r&&runs>0){lines++;maxRuns=max(maxRuns,runs);if(runs>=2)branched+=min(3,runs-1)}
 }
 let width=xmax-xmin+1,height=max(1,min(ymax,py+.94*r)-ymin+1);
 const profile=[];
 for(let i=0;i<24;i++){
  let angle=-1.98+i*3.96/23,dx=sin(angle),dy=-cos(angle),extent=0;
  for(let d=1;d<r*4;d++){
   let x=round(px+d*dx),y=round(py+d*dy);if(x<0||x>=N||y<0||y>=N)break;
   if(mask[y*N+x])extent=d
  }
  profile.push(extent/r)
 }
 const fingers=clamp(branched/max(1,lines),0,2.5),solid=clamp(area/(width*height));
 const reach=clamp((py-ymin)/r,0,3.9),spread=clamp(width/r,0,5.4);
 const features=[fingers*1.5,(1-solid)*2.4,reach*.7,spread*.55,clamp(perimeter/sqrt(area),2,13)*.26,clamp(upper/r/r,0,4)*.54,clamp(maxRuns-1,0,3)*.25,...profile.map(v=>.17*v)];
 const openness=.98*fingers+.45*reach+.38*spread+1.55*(1-solid)+.13*min(12,perimeter/sqrt(area));
 return {features,openness,area:best.length,x:px,y:py,r,xmin,xmax,ymin,ymax,mask}
}
function average(samples){
 const feat=samples[0].features.map((_,i)=>median(samples.map(v=>v.features[i])));
 return {features:feat,openness:median(samples.map(v=>v.openness)),area:median(samples.map(v=>v.area)),r:median(samples.map(v=>v.r))}
}
function featureDistance(a,b){
 let sum=0;for(let i=0;i<a.features.length;i++)sum+=(a.features[i]-b.features[i])**2;return sqrt(sum)
}
function predict(hand,palm,fist){
 if(!hand||hand.r<min(palm.r,fist.r)*.52||hand.r>max(palm.r,fist.r)*1.72)return -1;
 const od=featureDistance(hand,palm),fd=featureDistance(hand,fist),gap=featureDistance(palm,fist);
 if(min(od,fd)>max(1.55,gap*.94))return -1;
 let v=(fd-od)/max(gap,.1);
 const rel=(hand.openness-fist.openness)/max(.18,palm.openness-fist.openness);
 v=.75*v+.25*clamp(rel*2-1,-1,1);
 return v>.17?1:v<-.17?0:-1
}
const feed=$('feed'),mirror=$('mirror'),mp=mirror.getContext('2d'),probe=paper(N),read=probe.getContext('2d',{willReadFrequently:true});
const cam=$('camera'),guide=$('guide'),cal=$('calibrate');
let session=0,stream=null,stage=-1,bg=null,openSample=null,closedSample=null,grabbing=false,takes=[],auto=[],leftBox=true,camFrame=0,prevCam=0,lastClass=-1,stable=0,miss=0,camActive=false,committed=-1;

function labelCam(s){if($('camTitle').textContent!==s)$('camTitle').textContent=s}
function camText(s){if(guide.textContent!==s)guide.textContent=s}
function stageCam(n){
 stage=n;takes=[];auto=[];grabbing=false;cal.hidden=false;cal.disabled=false;
 lastClass=-1;committed=-1;stable=miss=0;$('fold').hidden=n!==3;
 if(n===0){
  bg=null;openSample=null;closedSample=null;cam.classList.remove('mini');
  labelCam('1 / 3 · 空背景');camText('先把手移出方框，避开脸和晃动的物体。点击画面左右两边可换框。');cal.textContent='记录空框'
 }else if(n===1){
  labelCam('2 / 3 · 张开手掌');camText('掌心对准圆点，五指向上分开，整只手放进框。停稳约一秒自动记录。');cal.textContent='手动记录张手'
 }else if(n===2){
  labelCam('3 / 3 · 握紧拳头');camText('保持相同距离，原位握拳，拳心对准圆点。停稳约一秒自动记录。');cal.textContent='手动记录握拳'
 }else{
  labelCam('等待手势');camText('张手展开，握拳收拢。手掌放在圆点处，保持半秒。');cal.textContent='重新校准';
  say('校准完成。张开手掌试试吧。',2400)
 }
}
function capture(hands){
 const mean=average(hands);
 if(stage===1){
  if(mean.openness<2.62){camText('请把五指分开，指尖朝上，对准圆点后再试。');return}
  openSample=mean;stageCam(2)
 }else if(stage===2){
  if(openSample.openness-mean.openness<.35||featureDistance(openSample,mean)<.52){
   camText('两种手势太像了。请在原位握紧拳头，或点击取景画面重新开始。');return
  }
  closedSample=mean;stageCam(3)
 }
}
function acceptFrame(pix){
 if(stage===0){
  if(grabbing){
   takes.push(pix);
   if(takes.length>=7){
    bg=new Float32Array(NN*4);
    for(const p of takes)for(let i=0;i<bg.length;i++)bg[i]+=p[i]/takes.length;
    stageCam(1)
   }
  }
  return null
 }
 const hand=silhouette(pix,bg);
 if(stage===1||stage===2){
  if(grabbing){
   takes.push(hand);
   if(takes.length>=7){
    const enough=takes.filter(Boolean);grabbing=false;cal.disabled=false;takes=[];
    if(enough.length>=4)capture(enough);else camText('没看清手。请让手掌盖住圆点，换到颜色有反差的背景前重试。')
   }
  }else{
   let ok=hand&&(stage===1?(hand.openness>3.56&&hand.features[0]>.36):(hand.openness<openSample.openness-.64&&hand.features[0]<.53&&hand.r>openSample.r*.61));
   if(ok){
    if(auto.length&&(featureDistance(auto[auto.length-1],hand)>.95||abs(auto[0].x-hand.x)>7||abs(auto[0].y-hand.y)>7))auto=[];
    auto.push(hand);
    if(auto.length>=14){capture(auto);auto=[]}
   }else auto=[]
  }
 }else if(stage===3){
  const res=predict(hand,openSample,closedSample);
  if(res===-1){
   stable=0;lastClass=-1;if(++miss>6){committed=-1;labelCam('等待手势')}
  }else{
   miss=0;if(lastClass===res)stable++;else{lastClass=res;stable=1}
   if(stable>=5){
    labelCam(res?'张手 · 展开':'握拳 · 收拢');
    if(committed!==res&&focusIndex<0&&$('instructions').hidden&&!musicPanel.open&&!drag){
     setOpen(res===1);committed=res;
     if(res&&album.length&&!cam.classList.contains('mini'))$('fold').click()
    }
   }
  }
 }
 return hand
}
function stopCamera(msg){
 session++;cancelAnimationFrame(camFrame);camActive=false;
 if(stream)for(const tr of stream.getTracks()){tr.onended=null;tr.stop()}
 stream=null;feed.srcObject=null;cam.hidden=true;stage=-1;bg=openSample=closedSample=null;takes=[];auto=[];
 mp.clearRect(0,0,400,300);read.clearRect(0,0,N,N);
 $('gesture').setAttribute('aria-pressed','false');$('gesture').querySelector('span').textContent='开启手势';
 if(msg)say(msg,5400)
}
function acquire(t){
 if(!camActive)return;
 camFrame=requestAnimationFrame(acquire);
 if(t-prevCam<65||feed.readyState<2||!feed.videoWidth)return;
 prevCam=t;
 let w=feed.videoWidth,h=feed.videoHeight,sw=min(w,h*4/3),sh=sw*3/4;
 mp.save();mp.translate(400,0);mp.scale(-1,1);mp.drawImage(feed,(w-sw)/2,(h-sh)/2,sw,sh,0,0,400,300);mp.restore();
 let x=leftBox?12:164,y=36,wid=224;
 read.drawImage(mirror,x,y,wid,wid,0,0,N,N);
 const data=read.getImageData(0,0,N,N).data,hand=acceptFrame(data);
 mp.fillStyle='#020c1a94';mp.beginPath();mp.rect(0,0,400,300);mp.rect(x,y,wid,wid);mp.fill('evenodd');
 mp.lineWidth=3;mp.strokeStyle=hand?'#8dedcc':'#ffe0a1';mp.strokeRect(x,y,wid,wid);
 mp.beginPath();mp.arc(x+wid*.5,y+wid*.60,8,0,TAU);mp.stroke();ring(mp,x+wid*.5,y+wid*.6,2,'#ffffff');
 if(hand){
  mp.lineWidth=1.8;mp.strokeStyle='#8dedccad';mp.beginPath();
  mp.arc(x+hand.x*wid/N,y+hand.y*wid/N,hand.r*wid/N,0,TAU);mp.stroke()
 }
 let percent=grabbing?takes.length/7:stage<3?auto.length/14:stable/5;
 mp.fillStyle='#ffd792';mp.fillRect(x,y+wid+5,wid*clamp(percent),5)
}
async function startCamera(){
 if(camActive){stopCamera();return}
 if(!navigator.mediaDevices?.getUserMedia){say('当前窗口无法访问摄像头。请下载网页，用电脑上的 Edge 或 Chrome 打开。',5400);return}
 camActive=true;const token=++session;
 cam.classList.remove('mini');$('fold').innerHTML=svg('less');setName($('fold'),'缩小预览');cam.hidden=false;cal.hidden=$('fold').hidden=true;labelCam('等待相机');camText('请允许访问摄像头。画面仅在本机处理。');
 $('gesture').setAttribute('aria-pressed','true');$('gesture').querySelector('span').textContent='关闭手势';
 try{
  const device=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}}});
  if(token!==session){device.getTracks().forEach(tr=>tr.stop());return}
  stream=device;feed.srcObject=device;
  for(const tr of device.getTracks())tr.onended=()=>{if(token===session)stopCamera('相机连接已结束，可重新开启手势。')};
  await feed.play();if(token!==session)return;
  stageCam(0);camFrame=requestAnimationFrame(acquire)
 }catch(e){
  if(token===session)stopCamera(e.name==='NotAllowedError'?'相机权限未开启。请在电脑浏览器中打开本地 HTML，并允许摄像头访问。':e.name==='NotFoundError'?'未检测到摄像头。可点击圣诞树或按空格键开合。':'摄像头暂不可用。请关闭占用相机的程序后再试。')
 }
}
$('gesture').onclick=startCamera;$('camClose').onclick=()=>stopCamera();
mirror.onclick=e=>{if(stage>=0){leftBox=e.clientX<mirror.getBoundingClientRect().left+mirror.getBoundingClientRect().width/2;stageCam(0)}};
cal.onclick=()=>{
 if(stage===3){stageCam(0);return}
 if(stage<0)return;
 grabbing=true;takes=[];auto=[];cal.disabled=true;camText('请保持不动…')
};
$('fold').onclick=()=>{
 let mini=cam.classList.toggle('mini');$('fold').innerHTML=svg(mini?'more':'less');setName($('fold'),mini?'放大预览':'缩小预览')
};




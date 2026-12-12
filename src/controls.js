let quiet=false,quietTimer,tabFocus=false;
function setQuiet(v){
 quiet=v;root.classList.toggle('quiet',v);for(let el of root.querySelectorAll('.ui'))el.inert=v;
 if(v)document.activeElement?.blur?.()
}
function resetQuiet(){
 clearTimeout(quietTimer);setQuiet(false);
 if(document.fullscreenElement===root)quietTimer=setTimeout(()=>{if(focusIndex<0&&$('instructions').hidden&&!musicPanel.open&&!drag&&!camActive)setQuiet(true)},3600)
}
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()
 }catch(e){say('可用电脑浏览器的全屏功能，按 H 隐藏控件。')}
};
document.addEventListener('fullscreenchange',()=>{
 const full=document.fullscreenElement===root;setName($('full'),full?'退出全屏':'全屏观赏');$('full').innerHTML=svg(full?'exitFull':'full');resetQuiet();resize()
});
root.addEventListener('pointermove',()=>{if(document.fullscreenElement===root)resetQuiet()});
root.addEventListener('pointerdown',()=>{tabFocus=false;if(quiet||document.fullscreenElement===root)resetQuiet()});
function help(show){
 $('instructions').hidden=!show;
 if(show)$('helpClose').focus();else $('help').focus()
}
$('help').onclick=()=>help(true);$('helpClose').onclick=()=>help(false);$('instructions').onclick=e=>{if(e.target===$('instructions'))help(false)};
$('switch').onclick=()=>setOpen(!opened);
function coords(ev){let r=sky.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top]}
sky.addEventListener('pointerdown',e=>{
 if(e.button!==0||drag)return;
 const [x,y]=coords(e);
 drag={x,y,prev:x,time:e.timeStamp,id:e.pointerId,moved:false};spin=0;sky.setPointerCapture(e.pointerId)
});
sky.addEventListener('pointermove',e=>{
 const [x,y]=coords(e);
 if(!drag){
  hover=findPhoto(x,y);sky.style.cursor=hover>=0?'pointer':'grab';return
 }
 if(drag.id!==e.pointerId)return;
 if(hypot(x-drag.x,y-drag.y)>6)drag.moved=true;
 if(drag.moved){
  let inc=(x-drag.prev)*3.6/W;
  turn+=inc;spin=clamp(inc*1000/max(10,e.timeStamp-drag.time),-3.1,3.1);
  sky.style.cursor='grabbing';drag.prev=x;drag.time=e.timeStamp
 }
});
sky.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const [x,y]=coords(e),was=drag;drag=null;sky.style.cursor='grab';
 if(!was.moved&&hypot(x-was.x,y-was.y)<8){
  const idx=findPhoto(x,y);if(idx>=0)showPhoto(idx);else setOpen(!opened)
 }else if(opened&&album.length>per&&abs(x-was.x)>W*.17)changePage(x>was.x?-1:1)
});
sky.addEventListener('pointercancel',()=>{drag=null;spin=0});
sky.addEventListener('lostpointercapture',()=>{drag=null});
sky.addEventListener('pointerleave',()=>{hover=-1});
document.addEventListener('keydown',e=>{
 if(musicPanel.open||e.metaKey||e.altKey||e.ctrlKey)return;
 let k=e.key,modal=!$('viewer').hidden?$('viewer'):!$('instructions').hidden?$('instructions'):null;
 if(k==='Tab'){tabFocus=true;if(quiet)setQuiet(false)}
 if(k==='Tab'&&modal){
  const btns=Array.from(modal.querySelectorAll('button')).filter(b=>!b.hidden&&!b.disabled);
  if((e.shiftKey&&document.activeElement===btns[0])||(!e.shiftKey&&document.activeElement===btns[btns.length-1])){
   e.preventDefault();btns[e.shiftKey?btns.length-1:0].focus()
  }return
 }
 if(k==='Escape'){
  if(focusIndex>=0)hidePhoto();else if(!$('instructions').hidden)help(false);else if(quiet)setQuiet(false);else if(camActive)stopCamera();return
 }
 if(k==='ArrowRight'||k==='ArrowLeft'){
  let step=k==='ArrowRight'?1:-1;
  if(focusIndex>=0)showPhoto(focusIndex+step);else if(!modal){if(opened&&album.length>per)changePage(step);else turn+=.28*step}return
 }
 if(modal||e.repeat)return;
 if(k===' '){if(e.target.tagName==='BUTTON'&&tabFocus&&e.target!==$('switch'))return;e.preventDefault();setOpen(!opened)}
 if(k.toLowerCase()==='h'){clearTimeout(quietTimer);setQuiet(!quiet)}
});
let slow=0;
function draw(ms){
 requestAnimationFrame(draw);
 const time=ms*.001;
 if(document.hidden)return;
 const elapsed=last?time-last:1/60;
 if(elapsed<.014&&last)return;
 const dt=clamp(elapsed,0,.08);
 last=time;
 if(!weakMotion){
  clock+=dt;
  if(!drag&&focusIndex<0)turn+=dt*(.12+spin);
  spin*=exp(-3.4*dt)
 }
 const v=ease((time-start)/duration);swell=mix(from,+opened,v);
 if(elapsed>.033&&elapsed<.31)slow++;else slow=max(0,slow-1);
 if(slow>=12){quality=.68;slow=0}
 surround(clock);drawLights(clock);snowfall(clock);showPhotos(clock)
}
window.addEventListener('resize',resize);
if(window.ResizeObserver)new ResizeObserver(resize).observe(root);
window.addEventListener('pagehide',()=>{stopCamera();hush()});
window.addEventListener('beforeunload',e=>{if(dirty&&!embedded){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;prevCam=0}});


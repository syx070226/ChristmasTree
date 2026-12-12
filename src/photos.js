function updateLabels(){
 $('switch').textContent=opened?'点击收拢':'点击展开';$('switch').setAttribute('aria-pressed',String(opened));
 let multi=opened&&album.length>per;$('pages').hidden=!multi;
 $('detail').textContent=multi?'第 '+(page+1)+' / '+Math.ceil(album.length/per)+' 页':album.length?'点击照片放大':W<480?'张手展开':'空格键开合'
}
function setOpen(v){
 if(v===opened)return;
 from=swell;start=performance.now()*.001;duration=weakMotion?.16:(.62+.85*abs(+v-from));
 opened=v;updateLabels();if(playing)chime(opened)
}
function changePage(step){
 if(!album.length)return;
 const pages=Math.ceil(album.length/per);page=(page+step+pages)%pages;arrange();updateLabels()
}
function arrange(){
 const count=min(per,max(0,album.length-page*per));
 layout=[];if(!count)return;
 let top=frameBox.top,bottom=frameBox.bottom,hh=bottom-top;
 const mobile=W<570&&H>W;
 const cols=count<2?1:mobile?2:count<4?count:count===4?2:count<7?3:4;
 const rows=Math.ceil(count/cols);
 const avail=W-(album.length>per?(W<520?92:136):40),dx=avail/cols;
 let d=min(dx*.855,hh/rows*.78,max(136,min(320,th*.77)));
 const stepX=min(dx,d*1.24),stepY=min(hh/rows,d*1.29);
 for(let i=0;i<count;i++){
  const row=floor(i/cols),n=min(count-row*cols,cols),j=i%cols;
  let x=cx+(j-(n-1)/2)*stepX,y=top+hh*.495+(row-(rows-1)*.5)*stepY;
  layout.push({index:i+page*per,x,y,d,r:((i%2===0?-1:1)*(.045+.04*sin(i+2)))*(count===1?.35:1)})
 }
}
function showPhotos(t){
 hits=[];if(!layout.length)return;
 const floating=ease(swell),items=[];
 for(let i=0;i<layout.length;i++){
  const p=layout[i],pic=album[p.index],n=layout.length;
  if(!pic)continue;
  const order=[.43,.68,.24,.82,.55,.89,.365,.725],h=order[i],angle=turn*.76+i*2.399+.4;
  let z=cos(angle),x=cx+sin(angle)*radius*(.09+.86*h),y=ty+th*h+z*radius*.095;
  const width=clamp(th*(n>4?.126:.162),36,min(W*.19,123))*(.91+.13*z);
  let u=floating;
  x=mix(x,p.x+S*3*sin(t*.61+i*1.5),u);y=mix(y,p.y+S*4*cos(t*.88+i*2.34),u);
  let d=mix(width,p.d,u),rotation=mix(.125*sin(i*5.2+1),p.r+.011*sin(t+i),u);
  items.push({pic,x,y,d,rotation,z,index:p.index})
 }
 items.sort((a,b)=>a.z-b.z);
 for(const p of items){
  const {pic,x,y,z,index,rotation}=p;let w=p.d*(hover===index?1.055:1),h=w*1.09;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
  ctx.globalAlpha=mix(.86+.14*z,1,floating);
  ctx.shadowBlur=clamp(w*.17,6,32);ctx.shadowColor='#000a';ctx.shadowOffsetY=w*.054;
  ctx.fillStyle='#fff7e6';ctx.fillRect(-w/2,-h/2,w,h);ctx.shadowBlur=0;ctx.shadowColor='transparent';ctx.shadowOffsetY=0;
  const s=min(pic.img.naturalWidth,pic.img.naturalHeight),side=w*.908;
  ctx.drawImage(pic.img,(pic.img.naturalWidth-s)/2,(pic.img.naturalHeight-s)/2,s,s,-side/2,-h/2+w*.046,side,side);
  ring(ctx,0,-h*.48,w*.032,'#ba7432');ring(ctx,-w*.008,-h*.492,w*.019,'#ffeaab');
  ctx.restore();
  hits.push({x,y,w,h,rotation,index})
 }
}
function findPhoto(x,y){
 for(let i=hits.length-1;i>=0;i--){
  let p=hits[i],c=cos(p.rotation),s=sin(p.rotation),a=x-p.x,b=y-p.y;
  if(abs(a*c+b*s)<=p.w/2&&abs(b*c-a*s)<=p.h/2)return p.index
 }
 return -1
}
function loadImage(src){return new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('无法读取图片'));im.src=src})}
async function compress(file){
 const url=URL.createObjectURL(file);
 try{
  const im=await loadImage(url),k=min(1,1600/max(im.naturalWidth,im.naturalHeight));
  const c=paper(max(1,im.naturalWidth*k),max(1,im.naturalHeight*k)),g=c.getContext("2d");
  g.fillStyle='#fff8ea';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.88)
 }finally{URL.revokeObjectURL(url)}
}
async function addFiles(files,initial=false){
 if(busy||!files.length)return;
 busy=true;$('add').disabled=true;syncExport();
 const before=album.length,available=48-before,limit=min(available,files.length);
 try{
  for(let i=0;i<limit;i++){
   try{
    let file=files[i],url;
    if(initial){if(typeof file!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(file))continue;url=file}
    else{
     if(!/^image\/(jpe?g|png|webp|avif|gif|bmp)$/i.test(file.type)&&!/\.(jpe?g|png|gif|webp|bmp|avif)$/i.test(file.name))continue;
     if(limit>2)say('正在装饰圣诞树 · '+(i+1)+' / '+limit);
     url=await compress(file)
    }
    const img=await loadImage(url);album.push({url,img})
   }catch(err){}
  }
  const count=album.length-before;
  if(count&&!initial){
   page=floor(before/per);dirty=true;
   if(focusIndex>=0)hidePhoto();
   say('已添加 '+count+' 张照片'+(files.length>count?'，跳过 '+(files.length-count)+' 张':'')+'。点「保存离线版」把照片一起带走。',4600)
  }
  if(!count&&!initial)say(available?'未能读取照片，请选择 JPG、PNG 或 WebP。':'相册已满，最多可添加 48 张。');
  if(initial&&count!==files.length)say('部分内嵌照片无法解码。');
  arrange();updateLabels()
 }finally{busy=false;$('add').disabled=false;syncExport()}
}
let confirmDelete=false,rememberFocus=null;
function showPhoto(index){
 if(!album.length)return;confirmDelete=false;
 if(focusIndex<0)rememberFocus=document.activeElement;
 focusIndex=(index+album.length)%album.length;
 $('enlarge').src=album[focusIndex].url;$('viewer').hidden=false;$('counter').textContent=(focusIndex+1)+' / '+album.length;
 $('prev').hidden=$('next').hidden=album.length<2;
 $('discard').querySelector('span').textContent='移除';$('viewClose').focus()
}
function hidePhoto(){
 if(focusIndex>=0)page=clamp(floor(focusIndex/per),0,max(0,Math.ceil(album.length/per)-1));
 $('viewer').hidden=true;$('enlarge').removeAttribute('src');focusIndex=-1;confirmDelete=false;
 arrange();updateLabels();rememberFocus?.focus?.()
}
$('discard').onclick=()=>{
 if(busy)return;
 if(!confirmDelete){confirmDelete=true;$('discard').querySelector('span').textContent='确认移除';return}
 album.splice(focusIndex,1);dirty=true;
 if(!album.length)hidePhoto();else showPhoto(min(focusIndex,album.length-1));arrange();updateLabels()
};
$('prev').onclick=()=>showPhoto(focusIndex-1);$('next').onclick=()=>showPhoto(focusIndex+1);
$('viewClose').onclick=hidePhoto;$('viewer').onclick=e=>{if(e.target===$('viewer'))hidePhoto()};
$('pagePrev').onclick=()=>changePage(-1);$('pageNext').onclick=()=>changePage(1);
$('add').onclick=()=>$('picker').click();
$('picker').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';addFiles(files)};
let dragCount=0;
root.addEventListener('dragenter',e=>{e.preventDefault();if(++dragCount===1)$('drop').hidden=false});
root.addEventListener('dragover',e=>e.preventDefault());
root.addEventListener('dragleave',()=>{if(--dragCount<=0){dragCount=0;$('drop').hidden=true}});
root.addEventListener('drop',e=>{e.preventDefault();dragCount=0;$('drop').hidden=true;if($('instructions').hidden&&focusIndex<0&&!musicPanel.open)addFiles(Array.from(e.dataTransfer.files))});


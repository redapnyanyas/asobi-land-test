(() => {
 const page=$('scratchPaint'), entry=$('openScratchPaint'), layer=$('scratchPale'), color=$('scratchBright');
 const next=$('scratchNext'), reset=$('scratchReset'), done=$('scratchDone');
 if(!page||!entry||!layer||!color)return;
 const pictures=[
  {name:'パトカー',color:'scratch-art/patrol-color.webp',lines:'scratch-art/patrol-lines.webp'}
 ];
 next.hidden=pictures.length<2;
 const size=layer.width, radius=size*.13, grid=30, step=size/grid;
 const pale=layer.getContext('2d'), bright=color.getContext('2d');
 const sourceImages=new Map(), covered=new Uint8Array(grid*grid), weight=new Uint32Array(grid*grid);
 let pointer=null,last=null,index=0,version=0,ready=false,celebrated=false,washed=null,total=0,shown=0;
 let keyPoint={x:size/2,y:size/2};
 function getPicture(src){
  if(!sourceImages.has(src)){
   const image=new Image();
   const promise=new Promise((resolve,reject)=>{
    image.onload=()=>resolve(image);image.onerror=reject;image.src=src;
   }).catch(error=>{sourceImages.delete(src);throw error});
   sourceImages.set(src,promise);
  }
  return sourceImages.get(src);
 }
 function stop(){
  const id=pointer;pointer=null;last=null;
  if(id!==null&&layer.hasPointerCapture(id))layer.releasePointerCapture(id);
 }
 function clear(){
  stop();
  covered.fill(0);shown=0;celebrated=false;
  done.textContent='';page.classList.remove('scratch-complete');
  pale.clearRect(0,0,size,size);
  if(washed){
   pale.fillStyle='#fff';pale.fillRect(0,0,size,size);
   pale.drawImage(washed.image,washed.x,washed.y,washed.w,washed.h);
  }
  keyPoint={x:size/2,y:size/2};
 }
 async function openPicture(){
  const token=++version;
  ready=false;washed=null;clear();bright.clearRect(0,0,size,size);
  const picture=pictures[index];
  layer.setAttribute('aria-label','すくらっちぬりえ：'+picture.name);
  page.setAttribute('aria-busy','true');
  reset.disabled=true;
  try{
   const [img,lines]=await Promise.all([getPicture(picture.color),getPicture(picture.lines)]);
   if(token!==version||page.classList.contains('hidden'))return;
   const scale=size/Math.max(img.naturalWidth,img.naturalHeight);
   const w=img.naturalWidth*scale,h=img.naturalHeight*scale,x=(size-w)/2,y=(size-h)/2;
   if(Math.abs(lines.naturalWidth/lines.naturalHeight-img.naturalWidth/img.naturalHeight)*size>1)
    throw new Error('scratch picture ratio');
   bright.fillStyle='#fff';bright.fillRect(0,0,size,size);
   bright.drawImage(img,x,y,w,h);
   washed={image:lines,x,y,w,h};
   weight.fill(0);total=0;
   for(let row=0;row<grid;row++)for(let col=0;col<grid;col++){
    const cx=(col+.5)*step,cy=(row+.5)*step;
    if(cx>=x&&cx<=x+w&&cy>=y&&cy<=y+h){weight[row*grid+col]=1;total++}
   }
   clear();
   ready=true;reset.disabled=false;
  }catch{
   if(token===version)done.textContent='えを ひらけなかったよ';
  }finally{
   if(token===version)page.removeAttribute('aria-busy');
  }
 }
 function reveal(a,b){
  if(celebrated)return;
  pale.save();
  pale.globalCompositeOperation='destination-out';
  pale.lineCap='round';
  // The center clears at once; the narrow outer rings soften only the edge.
  const dot=a.x===b.x&&a.y===b.y;
  for(const [width,opacity] of [[1,.24],[.98,.47],[.955,1]]){
   const r=radius*width;
   pale.globalAlpha=opacity;pale.lineWidth=r*2;
   pale.beginPath();
   if(dot){pale.arc(b.x,b.y,r,0,Math.PI*2);pale.fill()}
   else{pale.moveTo(a.x,a.y);pale.lineTo(b.x,b.y);pale.stroke()}
  }
  pale.restore();
  if(!total)return;
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  const minX=Math.max(0,Math.floor((Math.min(a.x,b.x)-radius)/step));
  const minY=Math.max(0,Math.floor((Math.min(a.y,b.y)-radius)/step));
  const maxX=Math.min(grid-1,Math.floor((Math.max(a.x,b.x)+radius)/step));
  const maxY=Math.min(grid-1,Math.floor((Math.max(a.y,b.y)+radius)/step));
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const i=y*grid+x;
   if(covered[i])continue;
   const ox=(x+.5)*step-a.x,oy=(y+.5)*step-a.y;
   const t=len?Math.min(1,Math.max(0,(ox*dx+oy*dy)/len)):0;
   if((ox-t*dx)**2+(oy-t*dy)**2<=radius*radius){covered[i]=1;shown+=weight[i]}
  }
  if(shown/total>=.8){
   celebrated=true;
   done.textContent='✨ できた！';page.classList.add('scratch-complete');
  }
 }
 function point(e,rect){
  return {x:Math.max(0,Math.min(size,(e.clientX-rect.left)*size/rect.width)),
   y:Math.max(0,Math.min(size,(e.clientY-rect.top)*size/rect.height))};
 }
 layer.addEventListener('pointerdown',e=>{
  if(!ready||pointer!==null||e.button!==0)return;
  e.preventDefault();
  pointer=e.pointerId;
  layer.setPointerCapture(pointer);
  last=point(e,layer.getBoundingClientRect());reveal(last,last);
 });
 layer.addEventListener('pointermove',e=>{
  if(!ready||e.pointerId!==pointer)return;
  const rect=layer.getBoundingClientRect(),samples=e.getCoalescedEvents?.();
  for(const sample of samples?.length?samples:[e]){
   const to=point(sample,rect);reveal(last,to);last=to;
  }
 });
 layer.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer)return;
  reveal(last,point(e,layer.getBoundingClientRect()));stop();
 });
 for(const event of ['pointercancel','lostpointercapture'])layer.addEventListener(event,e=>{if(e.pointerId===pointer)stop()});
 layer.addEventListener('keydown',e=>{
  if(!ready)return;
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta&&e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();
  const to=delta?{x:Math.max(0,Math.min(size,keyPoint.x+delta[0]*radius)),
   y:Math.max(0,Math.min(size,keyPoint.y+delta[1]*radius))}:keyPoint;
  reveal(keyPoint,to);keyPoint=to;
 });
 entry.addEventListener('click',()=>{index=0;show('scratchPaint');openPicture()});
 next.addEventListener('click',()=>{index=(index+1)%pictures.length;openPicture()});
 let resetTap=null;
 reset.addEventListener('pointerdown',e=>{
  if(e.isPrimary&&e.pointerType!=='mouse')resetTap={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 reset.addEventListener('pointerup',e=>{
  const start=resetTap;resetTap=null;
  if(start?.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=12)clear();
 });
 reset.addEventListener('pointercancel',()=>{resetTap=null});
 reset.addEventListener('click',clear);
 document.addEventListener('asobi-leave',e=>{
  if(e.detail!=='scratchPaint')return;
  version++;ready=false;stop();page.removeAttribute('aria-busy');
 });
 window.addEventListener('blur',stop);
 window.addEventListener('pagehide',stop);
 if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(item=>item.isIntersecting))return;
   observer.disconnect();
   Promise.all([getPicture(pictures[0].color),getPicture(pictures[0].lines)]).catch(()=>{});
  });
  observer.observe(entry);
 }
})();


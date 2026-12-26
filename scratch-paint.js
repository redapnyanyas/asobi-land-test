(() => {
 const page=$('scratchPaint'), gallery=$('colorGallery'), tiles=$('scratchTiles'), layer=$('scratchPale'), color=$('scratchBright');
 const reset=$('scratchReset'), done=$('scratchDone');
 if(!page||!gallery||!tiles||!layer||!color)return;
 const pictures=[
  {name:'パトカー',color:'scratch-art/patrol-coloring.svg',lines:'scratch-art/patrol-coloring-dry.svg'},
  ...[['きゅうきゅうしゃ','rescue'],['しょうぼうしゃ','firetruck'],['ほうせき','gems'],['はなび','fireworks']]
   .map(([name,file])=>({name,color:'scratch-art/'+file+'.webp',lines:'scratch-art/'+file+'-dry.webp'}))
 ];
 const builtins=pictures.length;
 const size=layer.width, radius=size*.085, grid=30, step=size/grid;
 const AUTO_FINISH_COVERAGE=.95;
 const pale=layer.getContext('2d'), bright=color.getContext('2d');
 const sourceImages=new Map(), dryImages=new Map(), covered=new Uint8Array(grid*grid), weight=new Uint32Array(grid*grid);
 let pointer=null,last=null,index=0,version=0,ready=false,celebrated=false,washed=null,total=0,shown=0;
 let returnTile=null,returnScroll=0;
 let confettiLayer=null,confettiTimer=null;
 let keyPoint={x:size/2,y:size/2};
 function getPicture(src){
  if(!sourceImages.has(src)){
   const image=new Image();
   const promise=new Promise((resolve,reject)=>{
    image.onload=()=>resolve(image);image.onerror=reject;image.src=src;
   }).catch(error=>{sourceImages.delete(src);throw error});
   if(sourceImages.size>=8)sourceImages.delete(sourceImages.keys().next().value);
   sourceImages.set(src,promise);
  }
  return sourceImages.get(src);
 }
 function dryImage(picture){
  if(!dryImages.has(picture)){
   const promise=Promise.all([getPicture(picture.color),picture.lines?getPicture(picture.lines):null]).then(([image,lines])=>{
    const scale=size/Math.max(image.naturalWidth,image.naturalHeight);
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale,x=(size-w)/2,y=(size-h)/2;
    const paper=document.createElement('canvas');paper.width=paper.height=size;
    const ctx=paper.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    if(lines){
     if(Math.abs(lines.naturalWidth/lines.naturalHeight-image.naturalWidth/image.naturalHeight)*size>1)
      throw new Error('scratch picture ratio');
     ctx.drawImage(lines,x,y,w,h);
     return {image,paper,x,y,w,h};
    }
    ctx.drawImage(image,x,y,w,h);
    return {image,paper:drawScratchOutline(paper),x,y,w,h};
   }).catch(error=>{dryImages.delete(picture);throw error});
   if(dryImages.size>=4)dryImages.delete(dryImages.keys().next().value);
   dryImages.set(picture,promise);
  }
  return dryImages.get(picture);
 }
 function stop(){
  const id=pointer;pointer=null;last=null;
  if(id!==null&&layer.hasPointerCapture(id))layer.releasePointerCapture(id);
 }
 function clearCelebration(){
  clearTimeout(confettiTimer);confettiTimer=null;
  confettiLayer?.remove();confettiLayer=null;
 }
 function celebrate(){
  done.textContent='🎉 すごい！ できたね！ 🎉';
  page.classList.add('scratch-complete');
  GameCues.clear();
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  confettiLayer=document.createElement('div');
  confettiLayer.className='scratch-confetti';
  confettiLayer.setAttribute('aria-hidden','true');
  const shapes=['⭐','✨','🎉','💛','❤️'];
  for(let i=0;i<36;i++){
   const bit=document.createElement('span');
   bit.className='confetti';bit.textContent=shapes[i%shapes.length];
   bit.style.left=(i*37%96+1)+'%';
   bit.style.animationDelay=(i%8*.07)+'s';confettiLayer.append(bit);
  }
  page.append(confettiLayer);
  confettiTimer=setTimeout(clearCelebration,3400);
 }
 function clear(){
  stop();clearCelebration();GameCues.stop();
  covered.fill(0);shown=0;celebrated=false;
  done.textContent='';page.classList.remove('scratch-complete');
  pale.clearRect(0,0,size,size);
  if(washed){
   pale.fillStyle='#fff';pale.fillRect(0,0,size,size);
   pale.drawImage(washed.image,washed.x,washed.y,washed.w,washed.h);
  }
  keyPoint={x:size/2,y:size/2};
  if(practice)guide.hidden=false;
 }
 async function openPicture(){
  const token=++version;
  ready=false;washed=null;clear();bright.clearRect(0,0,size,size);
  const picture=pictures[index];
  layer.setAttribute('aria-label','すくらっちぬりえ：'+picture.name);
  page.setAttribute('aria-busy','true');
  reset.disabled=true;
  try{
   const {image,paper,x,y,w,h}=await dryImage(picture);
   if(token!==version||page.classList.contains('hidden'))return;
   bright.fillStyle='#fff';bright.fillRect(0,0,size,size);
   bright.drawImage(image,x,y,w,h);
   if(picture.custom&&picture.lines){
    bright.save();bright.globalCompositeOperation='multiply';bright.drawImage(paper,0,0,size,size);bright.restore();
   }
   washed={image:paper,x:0,y:0,w:size,h:size};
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
  if(practice)guide.hidden=true;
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
  if(shown/total>=AUTO_FINISH_COVERAGE){
   celebrated=true;
   celebrate();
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
 // Show the same dry picture as gameplay; no finished colors in the gallery.
 const thumbnails=new Map();
 const renderThumb=button=>{
  if(!thumbnails.has(button))return;
  const {picture,thumb}=thumbnails.get(button);
  dryImage(picture).then(({paper})=>{
   thumb.getContext('2d').drawImage(paper,0,0,thumb.width,thumb.height);
  }).catch(()=>{});
 };
 const galleryObserver=typeof IntersectionObserver==='function'
  ?new IntersectionObserver(list=>{for(const item of list)if(item.isIntersecting){
   galleryObserver.unobserve(item.target);renderThumb(item.target);
  }},{root:gallery,rootMargin:'100px 0px'}):null;
 function addPicture(picture,i){
  const button=document.createElement('button'),thumb=document.createElement('canvas');
  button.type='button';button.className='scratch-card';button.setAttribute('aria-controls','scratchPaint');
  button.setAttribute('aria-label',picture.name);
  thumb.width=thumb.height=280;thumb.setAttribute('aria-hidden','true');
  button.append(thumb);
  button.addEventListener('click',()=>{
   returnTile=button;returnScroll=gallery.scrollTop;
   index=i;show('scratchPaint');openPicture();
  });
  tiles.append(button);thumbnails.set(button,{picture,thumb});
  if(galleryObserver)galleryObserver.observe(button);else renderThumb(button);
 }
 pictures.forEach(addPicture);
 function customGallery(records){
  for(const [button,{picture}] of thumbnails)if(picture.custom){
   galleryObserver?.unobserve(button);thumbnails.delete(button);button.remove();
   dryImages.delete(picture);sourceImages.delete(picture.color);sourceImages.delete(picture.lines);
  }
  pictures.length=builtins;
  for(const entry of records){
   const picture={name:entry.name,color:entry.color,lines:entry.lines,custom:true};
   addPicture(picture,pictures.push(picture)-1);
  }
 }
 window.initScratchLibrary?.(customGallery);

 // Optional practice uses the real reveal path. Restore the exact in-progress layer when it ends.
 let practice=null;
 const help=document.createElement('button'), guide=document.createElement('p');
 help.type='button';help.textContent='？';help.setAttribute('aria-label','すくらっちの あそびかた');
 guide.className='scratch-demo';guide.hidden=true;guide.setAttribute('role','status');
 guide.textContent='ゆびで こすってみよう';
 const hand=document.createElement('span');hand.className='scratch-hand';hand.textContent='☝';hand.setAttribute('aria-hidden','true');
 guide.append(hand);page.querySelector('.scratch-picture').append(guide);
 reset.after(help);
 function endPractice(){
  if(!practice)return;
  stop();clearCelebration();GameCues.stop();pale.putImageData(practice.pixels,0,0);
  covered.set(practice.covered);shown=practice.shown;keyPoint=practice.keyPoint;
  celebrated=practice.celebrated;done.textContent=practice.message;
  page.classList.toggle('scratch-complete',celebrated);practice=null;
  guide.hidden=true;help.textContent='？';help.setAttribute('aria-label','すくらっちの あそびかた');
 }
 help.onclick=()=>{
  if(practice){endPractice();return}
  if(!ready||!washed)return;
  practice={pixels:pale.getImageData(0,0,size,size),covered:covered.slice(),shown,keyPoint,celebrated,message:done.textContent};
  clear();help.textContent='おわる';help.setAttribute('aria-label','れんしゅうを おわる');
  guide.hidden=false;
 };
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
  endPractice();version++;ready=false;stop();clearCelebration();GameCues.stop();page.removeAttribute('aria-busy');
  const previous=returnTile,top=returnScroll;returnTile=null;
  requestAnimationFrame(()=>{
   if(!previous?.isConnected||gallery.classList.contains('hidden'))return;
   gallery.scrollTop=top;
   const card=previous.getBoundingClientRect(),shelf=gallery.getBoundingClientRect();
   if(card.top<shelf.top)gallery.scrollTop+=card.top-shelf.top-4;
   else if(card.bottom>shelf.bottom)gallery.scrollTop+=card.bottom-shelf.bottom+4;
   previous.focus({preventScroll:true});
  });
 });
 window.addEventListener('blur',stop);
 // Only resize the presentation layer. Keep the bitmap and progress intact.
 let fitFrame,settled;
 function fitScratch(){
  if(page.classList.contains('hidden'))return;
  const top=page.getBoundingClientRect().top;
  const v=window.visualViewport;
  const bottom=v&&v.scale===1?v.height+v.offsetTop:innerHeight;
  page.style.setProperty('--available',Math.max(0,Math.floor(bottom-top))+'px');
 }
 function scheduleFit(){
  stop();
  cancelAnimationFrame(fitFrame);
  fitFrame=requestAnimationFrame(fitScratch);
  clearTimeout(settled);
  settled=setTimeout(fitScratch,320);
 }
 window.addEventListener('resize',scheduleFit);
 window.addEventListener('orientationchange',scheduleFit);
 window.visualViewport?.addEventListener('resize',scheduleFit);
 new ResizeObserver(fitScratch).observe(page.parentElement);
 new MutationObserver(scheduleFit).observe(page,{attributes:true,attributeFilter:['class']});
 window.addEventListener('pagehide',()=>{stop();clearCelebration()});
})();

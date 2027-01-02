'use strict';
/* Extra games use their own object stores so existing puzzle images are untouched. */
const EXDB='asobi-land-extra-v1';let exdb=null, colorItems=[],traceItems=[],traceCursor=null,traceParentFrom='traceMenu';
function exOpen(){return new Promise((res,rej)=>{const r=indexedDB.open(EXDB,2);r.onupgradeneeded=()=>{for(const name of ['color','trace','stamp'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function exOp(store,mode,fn){return new Promise((res,rej)=>{const req=fn(exdb.transaction(store,mode).objectStore(store));req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
const exId=()=>String(Date.now())+'-'+Math.random();
const loadPicture=AsobiSecurity.load;
function normalizedImage(im,threshold=false){const size=threshold?600:1200;const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='white';x.fillRect(0,0,size,size);x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";const scale=Math.min((size*14/15)/im.width,(size*14/15)/im.height);x.drawImage(im,(size-im.width*scale)/2,(size-im.height*scale)/2,im.width*scale,im.height*scale);if(threshold){const data=x.getImageData(0,0,size,size);for(let i=0;i<data.data.length;i+=4){const g=.299*data.data[i]+.587*data.data[i+1]+.114*data.data[i+2];const v=g<190?0:255;data.data[i]=data.data[i+1]=data.data[i+2]=v}x.putImageData(data,0,0)}return c.toDataURL('image/png')}
function makeTile(root,src,fn,remove){const b=document.createElement('button');b.className='tile';const im=new Image();im.loading='lazy';im.decoding='async';im.src=src;im.alt='おてほん';b.append(im);b.onclick=fn;if(remove){const del=document.createElement('button');del.className='delete';del.textContent='×';del.onclick=async e=>{e.stopPropagation();if(await AsobiMedia.confirmRemove({data:src}))await remove()};b.append(del)}root.append(b)}
function simpleArt(type){const c=document.createElement('canvas');c.width=c.height=1200;const x=c.getContext('2d');x.scale(2,2);x.fillStyle='white';x.fillRect(0,0,600,600);x.strokeStyle='#111';x.lineWidth=13;x.lineJoin='round';x.lineCap='round';x.beginPath();if(type==='flower'){// Five distinct petals, a round center, a curved stem and two leaves.
 for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;const cx=300+79*Math.cos(a),cy=235+79*Math.sin(a);x.moveTo(cx+61,cy);x.arc(cx,cy,61,0,Math.PI*2)}
 x.moveTo(300,235);x.arc(300,235,53,0,Math.PI*2);
 x.moveTo(300,288);x.bezierCurveTo(315,355,282,425,305,530);
 x.moveTo(300,435);x.bezierCurveTo(255,370,207,385,214,435);x.bezierCurveTo(232,473,280,463,300,435);
 x.moveTo(298,465);x.bezierCurveTo(340,397,392,409,381,458);x.bezierCurveTo(365,485,328,485,298,465);
}else if(type==='sun'){x.arc(300,300,115,0,7);for(let i=0;i<12;i++){const a=i*Math.PI/6;x.moveTo(300+155*Math.cos(a),300+155*Math.sin(a));x.lineTo(300+205*Math.cos(a),300+205*Math.sin(a))}}else if(type==='house'){x.moveTo(130,275);x.lineTo(300,110);x.lineTo(470,275);x.moveTo(165,275);x.lineTo(165,480);x.lineTo(435,480);x.lineTo(435,275);x.moveTo(255,480);x.lineTo(255,350);x.lineTo(345,350);x.lineTo(345,480)}else if(type==='car'){x.rect(115,280,370,140);x.moveTo(190,280);x.lineTo(245,205);x.lineTo(380,205);x.lineTo(435,280);x.moveTo(215,420);x.arc(215,420,40,0,7);x.moveTo(420,420);x.arc(420,420,40,0,7)}else{x.arc(300,300,175,0,7)}x.stroke();return c.toDataURL('image/png')}
function kanaArt(ch){const c=document.createElement('canvas');c.width=c.height=1200;const x=c.getContext('2d');x.scale(2,2);x.fillStyle='white';x.fillRect(0,0,600,600);x.font='440px AsobiTraceKana';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#111';x.fillText(ch,300,310);return c.toDataURL('image/png')}
let paperImage;
const colorPreset=[['はくし',()=>{if(paperImage)return paperImage;const c=document.createElement('canvas');c.width=c.height=600;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,600,600);return paperImage=c.toDataURL('image/png')}],['くるま',()=> 'coloring-car.webp?v=293'],['はたらくくるま',()=> 'coloring-vehicles.webp?v=293'],['どらごん',()=> 'coloring-dragon.webp']];
async function refreshExtra(){if(!exdb){if(screen==='colorGallery')renderColors();return;}colorItems=(await exOp('color','readonly',s=>s.getAll())).filter(x=>x&&AsobiSecurity.storedImage(x.data));const rows=(await exOp('trace','readonly',s=>s.getAll())).filter(x=>x&&AsobiSecurity.storedImage(x.data));
 traceCursor=rows.find(r=>r.id===TraceCustom.cursorId&&r.data.length<=524288&&r.data.startsWith('data:image/png;'))||null;
 traceItems=rows.filter(r=>r.id!==TraceCustom.cursorId);
 AsobiMedia.sorted(colorItems);AsobiMedia.sorted(traceItems);if(['colorGallery','colorParent'].includes(screen))renderColors();if(screen==='traceParent')renderTraceManage();await refreshStamps()}
function renderColors(){const root=$('colorTiles');root.replaceChildren();
 colorPreset.forEach(([label,get])=>{
  const src=get();makeTile(root,src,()=>beginPaint(src));
  root.lastElementChild.setAttribute('aria-label',label);
 });
 colorItems.forEach(it=>makeTile(root,it.data,()=>beginPaint(it.data)));const manage=$('colorManage');manage.replaceChildren();colorItems.forEach(it=>makeTile(manage,it.data,()=>{},async()=>{await exOp('color','readwrite',s=>s.delete(it.id));await refreshExtra()}))}
$('openColor').onclick=()=>{renderColors();show('colorGallery')};$('openKana').onclick=()=>{setWordMode('kana',false);show('kana')};$('openTrace').onclick=()=>show('traceMenu');
function extraUploads(kind,getRows){
 const input=$(kind+'File'),table=kind;
 input.multiple=true;
 async function save(changes){
  await AsobiMedia.commit(exdb,table,changes);
  if(kind==='stamp')await refreshStamps();else await refreshExtra();
 }
 AsobiMedia.install($(kind+'Manage'),kind,getRows,save);
 input.onchange=async e=>{
  const files=Array.from(e.target.files);input.value='';if(!files.length)return;
  input.disabled=true;
  try{
   if(!exdb)throw Error('この端末で保存を開始できません。');
   const batch=await AsobiMedia.prepare(files,async file=>({
    id:exId(),data:kind==='stamp'?await AsobiSecurity.resize(file,512):normalizedImage(await loadPicture(file),kind==='trace')
   }));
   const add=await AsobiMedia.preview(batch,getRows());
   if(!add.length)return;
   if(kind==='stamp'&&getRows().length+add.length>100)throw Error('スタンプは100枚までです。');
   await save({add});
  }catch(err){alert(err.message||'保存できませんでした。空き容量を確認してください。')}
  finally{input.disabled=false}
 };
}
extraUploads('color',()=>colorItems);
/* Coloring: separate outline and paint layers, fill with a small gap closing mask. */
const PAINT_RES=1200,PAINT_SCALE=PAINT_RES/600;
const paint=$('paintCanvas'),pctx=paint.getContext('2d');
function newPaintInk(){
 const layer=document.createElement('canvas');layer.width=layer.height=PAINT_RES;
 const context=layer.getContext('2d',{willReadFrequently:true});
 context.scale(PAINT_SCALE,PAINT_SCALE);context.imageSmoothingQuality='high';
 return [layer,context];
}
let [paintLayer,px]=newPaintInk(),paintPracticeActive=false;
pctx.imageSmoothingQuality='high';
let outlineLayer=null,outlineData=null,paintTool='bucket',paintColor='#e93432',brush=24,paintHistory=[],paintFuture=[],painting=false,lastPaint=null,paintPointer=null;
// Track exact bucket-painted pixels and underlying pen pixels for clean recoloring.
let bucketOwner,bucketBase,bucketSeen,bucketQueue,bucketSerial=0;
function resetBucketRegions(){if(bucketSerial)bucketOwner.fill(0);bucketSerial=0;}
const coupy=[['しろ','#ffffff'],['きいろ','#ffe23c'],['だいだいいろ','#f28a29'],['あか','#e93432'],['ももいろ','#f6a1bb'],['うすだいだい','#f4c59d'],['ちゃいろ','#8e523a'],['こげちゃいろ','#573d34'],['きみどり','#9bc947'],['みどり','#269b50'],['ふかみどり','#156c45'],['みずいろ','#7dd4e7'],['あお','#2876cb'],['ぐんじょういろ','#334aa5'],['むらさき','#8a59ad'],['あかむらさき','#b75493'],['はいいろ','#a0a0a0'],['くろ','#202020'],['おうどいろ','#c6a050'],['やまぶきいろ','#f5ba2f'],['しゅいろ','#ed5837'],['うすむらさき','#c6a2d8'],['あいいろ','#334e80'],['ねずみいろ','#777b7c']];
const coupyEnglish=["White", "Yellow", "Orange", "Red", "Pink", "Peach", "Brown", "Dark Brown", "Yellow Green", "Green", "Dark Green", "Light Blue", "Blue", "Ultramarine", "Purple", "Red Violet", "Gray", "Black", "Ochre", "Golden Yellow", "Vermilion", "Lavender", "Indigo", "Slate Gray"];
let speakEnabled=true;let speechQueueToken=0;
function say(t){if(!speakEnabled||!('speechSynthesis'in window))return;try{const token=++speechQueueToken;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=.92;u.pitch=1;const voices=speechSynthesis.getVoices();const jp=voices.find(v=>v.lang==='ja-JP'&&v.localService)||voices.find(v=>v.lang.startsWith('ja'));if(jp)u.voice=jp; // A tiny deferred enqueue avoids iOS cancel/speak races.
 setTimeout(()=>{if(token===speechQueueToken&&speakEnabled)speechSynthesis.speak(u)},75)}catch(e){}}
let englishNameMode=false;
function sayEnglish(t){if(!speakEnabled||!('speechSynthesis' in window))return;try{const token=++speechQueueToken;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.85;const voices=speechSynthesis.getVoices();const en=voices.find(v=>v.lang.startsWith('en')&&v.localService)||voices.find(v=>v.lang.startsWith('en'));if(en)u.voice=en;setTimeout(()=>{if(token===speechQueueToken&&speakEnabled)speechSynthesis.speak(u)},75)}catch(e){}}
function paintNameRefresh(){const i=coupy.findIndex(c=>c[1]===paintColor);const ja=i<0?'いろを えらぼう':coupy[i][0],en=i<0?'Choose a color':coupyEnglish[i];$('paintColorName').textContent=englishNameMode?en:ja;$('paintColorEnglish').textContent=englishNameMode?ja:en;$('paintColorName').lang=englishNameMode?'en':'ja';$('paintColorEnglish').lang=englishNameMode?'ja':'en';$('paintLangJa').classList.toggle('selected',!englishNameMode);$('paintLangEn').classList.toggle('selected',englishNameMode);}
$('paintNameSwitch').onclick=()=>{englishNameMode=!englishNameMode;paintNameRefresh();const i=coupy.findIndex(c=>c[1]===paintColor);if(i>=0){if(englishNameMode)sayEnglish(coupyEnglish[i]);else say(coupy[i][0]);}};
function palette(){
 const root=$('palette');
 if(!root.childElementCount)coupy.forEach(([name,hex],i)=>{
  const b=document.createElement('button');b.className='swatch';b.style.background=hex;
  b.title=name;b.setAttribute('aria-label',name);
  b.onclick=()=>{if(painting)return;paintColor=hex;palette();closePaintPicker();if(englishNameMode)sayEnglish(coupyEnglish[i]);else say(name)};
  root.append(b);
 });
 Array.from(root.children).forEach((b,i)=>{
  const active=coupy[i][1]===paintColor;
  b.classList.toggle('chosen',active);b.setAttribute('aria-pressed',String(active));
 });
 $('paintColors').querySelector('i').style.backgroundColor=paintColor;
 paintNameRefresh();if(paintTool==='stamp')renderStampChoices();
}
palette();
let paintFrame=0,paintBounds=null,paintLoad=0;
function paintRender(){
 if(paintFrame)cancelAnimationFrame(paintFrame);
 paintFrame=0;paintBounds=null;
 compositePaint(0,0,PAINT_RES,PAINT_RES);
}
function compositePaint(x,y,w,h){
 pctx.fillStyle='white';pctx.fillRect(x,y,w,h);
 pctx.drawImage(paintLayer,x,y,w,h,x,y,w,h);
 if(outlineLayer)pctx.drawImage(outlineLayer,x,y,w,h,x,y,w,h);
}
function queuePaint(x,y,r,b){
 if(!paintBounds)paintBounds={x,y,r,b};
 else{
  const area=paintBounds;
  area.x=Math.min(area.x,x);area.y=Math.min(area.y,y);
  area.r=Math.max(area.r,r);area.b=Math.max(area.b,b);
 }
 if(!paintFrame)paintFrame=requestAnimationFrame(()=>{
  const a=paintBounds;paintBounds=null;paintFrame=0;
  if(a)compositePaint(a.x,a.y,a.r-a.x,a.b-a.y);
 });
}
// For small edits snapshot each touched tile only once, before the first mark.
const tileSize=120;
function syncHistory(){
 $('paintUndo').disabled=!paintHistory.length;
 $('paintRedo').disabled=!paintFuture.length;
}
function snapshot(full=true,image=null){
 const tiles=new Map();
 if(full)tiles.set(0,{x:0,y:0,image:image||px.getImageData(0,0,PAINT_RES,PAINT_RES)});
 paintHistory.push(tiles);if(paintHistory.length>16)paintHistory.shift();
 paintFuture=[];syncHistory();
}
function trackStroke(a,b,radius){
 const pad=radius+2;
 const x=Math.max(0,Math.floor((Math.min(a.x,b.x)-pad)*PAINT_SCALE));
 const y=Math.max(0,Math.floor((Math.min(a.y,b.y)-pad)*PAINT_SCALE));
 const r=Math.min(PAINT_RES,Math.ceil((Math.max(a.x,b.x)+pad)*PAINT_SCALE));
 const bottom=Math.min(PAINT_RES,Math.ceil((Math.max(a.y,b.y)+pad)*PAINT_SCALE));
 const tiles=paintHistory[paintHistory.length-1];
 for(let j=y-y%tileSize;j<bottom;j+=tileSize)for(let i=x-x%tileSize;i<r;i+=tileSize){
  const key=j*PAINT_RES+i;
  if(!tiles.has(key))tiles.set(key,{x:i,y:j,image:px.getImageData(i,j,tileSize,tileSize)});
 }
 queuePaint(x,y,r,bottom);
}
function restorePixels(image,x,y){
 // History patches use physical pixels. Keep these writes independent of the pen scale.
 px.save();px.resetTransform();px.putImageData(image,x,y);px.restore();
}
function swapPaint(from,to){
 if(painting||!from.length)return;
 const tiles=from.pop();
 for(const patch of tiles.values()){
  const {x,y,image}=patch;
  patch.image=px.getImageData(x,y,image.width,image.height);
  restorePixels(image,x,y);
 }
 to.push(tiles);resetBucketRegions();paintRender();syncHistory();
}
function beginPaint(src){
 const token=++paintLoad,im=new Image();
 im.onload=()=>{
  if(token!==paintLoad||screen!=='colorGallery')return;
  const c=document.createElement('canvas');c.width=c.height=PAINT_RES;
  const x=c.getContext('2d');x.imageSmoothingQuality='high';
  x.fillStyle='#fff';x.fillRect(0,0,PAINT_RES,PAINT_RES);x.drawImage(im,0,0,PAINT_RES,PAINT_RES);
  const mask=x.getImageData(0,0,PAINT_RES,PAINT_RES);
  outlineData=new Uint8Array(PAINT_RES*PAINT_RES);
  for(let i=0,k=0;k<mask.data.length;k+=4,i++){
   const v=(mask.data[k]+mask.data[k+1]+mask.data[k+2])/3;
   outlineData[i]=v<=154?1:0;
   mask.data[k]=mask.data[k+1]=mask.data[k+2]=0;
   mask.data[k+3]=Math.max(0,Math.min(255,(245-v)*2.8));
  }
  x.putImageData(mask,0,0);outlineLayer=c;px.clearRect(0,0,600,600);
  paintHistory=[];paintFuture=[];resetBucketRegions();syncHistory();paintRender();show('coloring');updateStampUI();
  updateStampUI();
 };
 im.onerror=()=>{if(token===paintLoad&&screen==='colorGallery')alert('この えを ひらけなかったよ')};
 im.src=src;
}
// Canvas content is square even when the CSS box is letterboxed.
function drawingRect(c){
 const r=c.getBoundingClientRect(),size=Math.max(1,Math.min(c.clientWidth,c.clientHeight));
 return {left:r.left+(r.width-size)/2,top:r.top+(r.height-size)/2,size};
}
function pointOnCanvas(e,c,r=drawingRect(c)){
 const unit=n=>Math.max(0,Math.min(599,n*600/r.size));
 return {x:unit(e.clientX-r.left),y:unit(e.clientY-r.top)};
}
function hexRgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
// Incremental canvas strokes avoid re-rendering the entire history for every Pencil sample.
// Pencil pressure affects opacity only; stroke width stays fixed. Rendered ink is not rebuilt on release.
function drawPaintSegment(a,b,pressure=0.5,pen=false){
 px.save();px.globalCompositeOperation=paintTool==='eraser'?'destination-out':'source-over';
 px.strokeStyle=paintTool==='eraser'?'#000':paintColor;px.fillStyle=px.strokeStyle;
 px.globalAlpha=paintTool==='eraser'?1:(pen?Math.min(.97,.42+.55*Math.max(0,Math.min(1,pressure))):.9);px.lineWidth=brush;px.lineCap='round';px.lineJoin='round';
 px.beginPath();px.moveTo(a.x,a.y);px.lineTo(b.x,b.y);px.stroke();
 px.restore();
}
function bucket(x,y){
 if(!outlineData)return;
 const w=PAINT_RES,h=PAINT_RES,N=w*h,start=Math.max(0,Math.min(h-1,Math.floor(y*PAINT_SCALE)))*w+Math.max(0,Math.min(w-1,Math.floor(x*PAINT_SCALE)));
 const blocked=outlineData;
 if(blocked[start])return;
 snapshot();
 // Use the history copy as the source to avoid a second canvas readback.
 const previous=paintHistory.at(-1).get(0).image,source=px.createImageData(w,h);
 source.data.set(previous.data);
 const p=source.data,rgb=hexRgb(paintColor),byColor=paintTool==='bucketColor';
 if(byColor){
  bucketOwner??=new Uint32Array(N);bucketBase??=new Uint8ClampedArray(N*4);
 }
 const regionId=byColor?bucketOwner[start]:0;
 if(regionId){
  for(let i=0;i<N;i++)if(bucketOwner[i]===regionId){
   const k=i*4,alpha=bucketBase[k+3]/255;
   for(let c=0;c<3;c++)p[k+c]=Math.round(bucketBase[k+c]*alpha+rgb[c]*(1-alpha));
   p[k+3]=255;
  }
  restorePixels(source,0,0);paintRender();return;
 }
 const sk=start*4,targetAlpha=p[sk+3],unpainted=targetAlpha<110;
 const target=[p[sk],p[sk+1],p[sk+2]];
 const canFill=i=>{
  if(blocked[i])return false;
  if(!byColor)return true;
  const k=i*4,a=p[k+3];
  if(unpainted)return a<110;
  return a>=35&&Math.abs(a-targetAlpha)<=95&&Math.abs(p[k]-target[0])<=62&&Math.abs(p[k+1]-target[1])<=62&&Math.abs(p[k+2]-target[2])<=62;
 };
 const seen=bucketSeen??=new Uint8Array(N),queue=bucketQueue??=new Int32Array(N);
 seen.fill(0);
 let head=0,tail=0;queue[tail++]=start;seen[start]=1;
 const add=j=>{if(!seen[j]&&canFill(j)){seen[j]=1;queue[tail++]=j}};
 while(head<tail){
  const i=queue[head++],xx=i%w,yy=(i/w)|0;
  if(xx>0)add(i-1);if(xx<w-1)add(i+1);if(yy>0)add(i-w);if(yy<h-1)add(i+w);
 }
 // In color-aware mode, underpaint the translucent edge of hand-drawn ink
 // without replacing the divider itself or bridging across it.
 if(byColor&&unpainted){
  const count=tail;
  const edge=j=>{
   if(seen[j]||blocked[j]||bucketOwner[j])return;
   const alpha=p[j*4+3];
   if(alpha>=110&&alpha<235){seen[j]=1;queue[tail++]=j;}
  };
  for(let z=0;z<count;z++){
   const i=queue[z],xx=i%w;
   if(xx>0)edge(i-1);if(xx<w-1)edge(i+1);if(i>=w)edge(i-w);if(i<N-w)edge(i+w);
  }
 }
 if(!byColor)resetBucketRegions();
 const newRegion=byColor?++bucketSerial:0;
 for(let z=0;z<tail;z++){
  const i=queue[z],k=i*4;
  const alpha=byColor&&unpainted&&!bucketOwner[i]?p[k+3]/255:0;
  if(!alpha){
   p[k]=rgb[0];p[k+1]=rgb[1];p[k+2]=rgb[2];p[k+3]=255;
   if(byColor){bucketOwner[i]=newRegion;bucketBase[k+3]=0}
   continue;
  }
  if(byColor){
   bucketOwner[i]=newRegion;
   bucketBase[k]=p[k];bucketBase[k+1]=p[k+1];bucketBase[k+2]=p[k+2];bucketBase[k+3]=Math.round(alpha*255);
  }
  for(let c=0;c<3;c++)p[k+c]=Math.round(p[k+c]*alpha+rgb[c]*(1-alpha));
  p[k+3]=255;
 }
 restorePixels(source,0,0);paintRender();
}
paint.addEventListener('pointerdown',e=>{
 if(painting||!e.isPrimary||e.button!==0||!outlineData)return;
 e.preventDefault();const p=pointOnCanvas(e,paint);
 if(paintTool==='stamp'){
  if(!stampSelected||(stampMode==='custom'&&!stampImage(stampSelected))||
     (stampMode==='shape'&&dinosaurIds.includes(stampSelected)&&!dinosaurMasks.has(stampSelected)))return;
  snapshot(false);trackStroke(p,p,stampSize*.6);resetBucketRegions();drawStamp(px,p.x,p.y,stampSize);return;
 }
 if(paintTool==='bucket'||paintTool==='bucketColor'){bucket(p.x,p.y);return}
 paint.setPointerCapture(e.pointerId);painting=true;paintPointer=e.pointerId;lastPaint=p;
 snapshot(false);trackStroke(p,p,brush/2);resetBucketRegions();
 drawPaintSegment(p,{x:p.x+.12,y:p.y+.12},e.pressure,e.pointerType==='pen');
});
function strokeSamples(e){
 const events=e.getCoalescedEvents?.();
 return events?.length?events:[e];
}
paint.addEventListener('pointermove',e=>{
 if(!painting||e.pointerId!==paintPointer||!lastPaint)return;
 e.preventDefault();const r=drawingRect(paint);
 for(const ev of strokeSamples(e)){
  const p=pointOnCanvas(ev,paint,r);if(Math.hypot(p.x-lastPaint.x,p.y-lastPaint.y)<.2)continue;
  trackStroke(lastPaint,p,brush/2);drawPaintSegment(lastPaint,p,ev.pressure,ev.pointerType==='pen');lastPaint=p;
 }
});
function stopPainting(){painting=false;lastPaint=null;paintPointer=null}
for(const t of ['pointerup','pointercancel','lostpointercapture'])paint.addEventListener(t,e=>{if(e.pointerId===paintPointer)stopPainting()});
function chooseControl(selector,b){
 for(const el of document.querySelectorAll(selector)){
  el.classList.toggle('chosen',el===b);el.setAttribute('aria-pressed',String(el===b));
 }
}
// Portrait phone pickers share the stage with the canvas. No layout change on open.
const paintPhone=matchMedia('(orientation:portrait) and (max-width:600px)');
function setPaintPicker(id){
 const panel=$('coloring');
 if(!paintPhone.matches||painting||!id||$(id).hidden)id='';
 panel.dataset.picker=id;
 $('paintDismiss').hidden=!id;
 for(const name of ['paintColors','paintStamps'])$(name).setAttribute('aria-expanded',String(name===id));
}
function closePaintPicker(restoreFocus=true){
 const id=$('coloring').dataset.picker;
 if(!id)return;
 setPaintPicker('');
 if(restoreFocus)$(id).focus({preventScroll:true});
}
function togglePaintPicker(id){
 if($('coloring').dataset.picker===id){closePaintPicker();return}
 setPaintPicker(id);
 if($('coloring').dataset.picker){
  const root=id==='paintColors'?$('palette'):$('stampChoices');
  root.querySelector('button.chosen')?.focus({preventScroll:true});
 }
}
for(const id of ['paintColors','paintStamps'])$(id).onclick=()=>togglePaintPicker(id);
for(const b of document.querySelectorAll('.paint-close,#paintDismiss'))b.onclick=()=>closePaintPicker();
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('coloring').dataset.picker){e.preventDefault();closePaintPicker()}
});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{
 if(painting)return;
 paintTool=b.dataset.tool;
 chooseControl('[data-tool]',b);updateStampUI();
 if(paintPhone.matches&&paintTool==='stamp')togglePaintPicker('paintStamps');
 else closePaintPicker(false);
});
setupBrush(document.querySelector('#coloring .brush-buttons'),size=>{if(painting)return false;brush=size});
$('paintUndo').onclick=()=>swapPaint(paintHistory,paintFuture);
$('paintRedo').onclick=()=>swapPaint(paintFuture,paintHistory);
$('paintClear').onclick=()=>{
 if(painting)return;
 const image=px.getImageData(0,0,PAINT_RES,PAINT_RES);
 let i=3;
 for(;i<image.data.length&&image.data[i]===0;i+=4){}
 if(i>=image.data.length)return;
 snapshot(true,image);px.clearRect(0,0,600,600);resetBucketRegions();paintRender();
};
// iPad web apps cannot write directly to Photos. Open the native share sheet,
// where the user can select “画像を保存”. Do not claim a download is in Photos.
$('paintSave').onclick=async()=>{
 paintRender();const blob=await new Promise(r=>paint.toBlob(r,'image/png'));
 if(!blob){alert('えを つくれなかったよ');return}
 const file=new File([blob],'あそびランド-ぬりえ.png',{type:'image/png'});
 try{
  if(navigator.share&&navigator.canShare?.({files:[file]})){
   await navigator.share({files:[file]});return;
  }
 }catch(e){if(e.name==='AbortError')return;}
 // Fallback: open the image in a new tab so Safari's image save can be used.
 const url=URL.createObjectURL(blob);const tab=window.open(url,'_blank');
 if(!tab){const a=document.createElement('a');a.href=url;a.download=file.name;a.click();}
 alert('しゃしんに のこすときは おうちの ひとと ほぞんしてね。');
 setTimeout(()=>URL.revokeObjectURL(url),60000);
};

const stampTypes=[['heart','ハート'],['star','ほし'],['flower','はな'],['moon','みかづき'],['leaf','はっぱ'],['snow','ゆき'],['circle','まる'],['triangle','さんかく'],['square','しかく'],['cloud','くも'],['sun','たいよう'],['sparkle','キラキラ'],['fire','ほのお'],['house','おうち'],['cat','ねこ'],['rabbit','うさぎ'],['bow','りぼん'],['plane','ひこうき'],['triceratops','トリケラトプス'],['longneck','ブラキオサウルス'],['trex','ティラノサウルス']];
let stampMode='shape',stampSelected='heart',stampSize=90,stampItems=[],stampImages=new Map();
const builtinStamps=[['builtin:police','パトカー','stamp-police.png'],['builtin:ambulance','きゅうきゅうしゃ','stamp-ambulance.png'],['builtin:firetruck','しょうぼうしゃ','stamp-firetruck.png'],['builtin:rainbow','にじ','stamp-rainbow.png'],['builtin:rocket','ロケット','stamp-rocket.png'],['builtin:cake','ケーキ','stamp-cake.png'],['builtin:penguin','ペンギン','stamp-penguin.png'],['builtin:cherry','さくらんぼ','stamp-cherry.png'],['builtin:strawberry','いちご','stamp-strawberry.png']];
const builtinStampImages=new Map();
const dinosaurMasks=new Map(),tintedStampMasks=new Map(),dinosaurIds=['triceratops','longneck','trex','cat','rabbit','bow','plane'];
let stampPage=0;
function trimmedStamp(image){
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w||!h)return image;
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const ctx=c.getContext('2d');
  ctx.drawImage(image,0,0);
  const data=ctx.getImageData(0,0,w,h).data;
  let l=w,r=-1,t=h,b=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(data[(y*w+x)*4+3]<18)continue;
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(r<l)return image;
  const pad=Math.ceil(Math.max(r-l,b-t)*.02)+1;
  c.width=r-l+1+2*pad;c.height=b-t+1+2*pad;
  ctx.drawImage(image,pad-l,pad-t);
  return c;
}
const stampViews=new WeakMap();
function stampImage(id){
 const im=stampImages.get(id);
 if(!im||builtinStampImages.has(id))return builtinStampImages.get(id);
 if(!stampViews.has(im))stampViews.set(im,trimmedStamp(im));
 return stampViews.get(im);
}
function loadBuiltinStamps(){for(const [id,name,src] of builtinStamps){const im=new Image();im.onload=()=>{builtinStampImages.set(id,im);if(paintTool==='stamp'&&stampMode==='custom')renderStampChoices();};im.src=src;}}
function shapeStamp(c,id){
 if(dinosaurIds.includes(id)){const im=dinosaurMasks.get(id);if(im){let cached=tintedStampMasks.get(id);if(!cached||cached.color!==c.fillStyle){const mask=cached?.mask||document.createElement('canvas');mask.width=mask.height=512;const mc=mask.getContext('2d');mc.drawImage(im,0,0,512,512);mc.globalCompositeOperation='source-in';mc.fillStyle=c.fillStyle;mc.fillRect(0,0,512,512);cached={color:c.fillStyle,mask};tintedStampMasks.set(id,cached);}c.drawImage(cached.mask,-50,-50,100,100);}return;}
 const disk=(x,y,r)=>{c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)};
 const polygon=(n,r,inner=r)=>{for(let i=0;i<n;i++){const a=-Math.PI/2+i*2*Math.PI/n,v=i%2?inner:r;const x=Math.cos(a)*v,y=Math.sin(a)*v;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath()};
 c.beginPath();
 switch(id){
 case 'heart':c.moveTo(0,42);c.bezierCurveTo(-75,-9,-43,-58,0,-24);c.bezierCurveTo(43,-58,75,-9,0,42);break;
 case 'star':polygon(10,47,22);break;
 case 'flower':for(let i=0;i<5;i++){const a=i*2*Math.PI/5;disk(25*Math.cos(a),25*Math.sin(a),21)}disk(0,0,24);break;
 case 'moon':c.arc(0,0,44,-1.1,1.1,true);c.quadraticCurveTo(-25,0,20,-39);break;
 case 'leaf':c.moveTo(-42,36);c.bezierCurveTo(-54,-23,5,-44,43,-43);c.bezierCurveTo(43,12,17,48,-42,36);break;
 case 'snow':c.save();c.lineWidth=7;c.lineCap='round';for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-44);c.moveTo(-12,-30);c.lineTo(0,-20);c.lineTo(12,-30);c.stroke();c.restore()}c.restore();return;
 case 'circle':disk(0,0,43);break;
 case 'triangle':polygon(3,48);break;
 case 'square':c.rect(-40,-40,80,80);break;
 case 'cloud':disk(-25,8,21);disk(0,-10,31);disk(27,8,20);c.rect(-25,8,52,21);break;
 case 'sun':disk(0,0,26);for(let i=0;i<8;i++){const a=i*Math.PI/4;disk(Math.cos(a)*40,Math.sin(a)*40,6)}break;
 case 'sparkle':polygon(8,48,13);break;
 case 'house':
  c.moveTo(-48,-7);c.lineTo(0,-46);c.lineTo(48,-7);c.lineTo(38,-7);c.lineTo(38,43);c.lineTo(-38,43);c.lineTo(-38,-7);c.closePath();
  c.rect(-8,15,16,28);c.rect(-28,0,14,13);c.rect(14,0,14,13);c.fill('evenodd');return;
 case 'fire':
  c.moveTo(0,-48);c.bezierCurveTo(12,-29,8,-13,21,-9);c.bezierCurveTo(28,-19,27,-25,27,-27);c.bezierCurveTo(47,-6,48,18,33,34);c.bezierCurveTo(12,55,-35,48,-43,22);c.bezierCurveTo(-49,3,-36,-12,-24,-24);c.bezierCurveTo(-25,-8,-15,-4,-12,-10);c.bezierCurveTo(-4,-22,-7,-34,0,-48);c.closePath();
  c.moveTo(0,7);c.bezierCurveTo(3,18,16,23,15,33);c.bezierCurveTo(15,41,-13,43,-14,32);c.bezierCurveTo(-15,22,-4,17,0,7);c.closePath();c.fill('evenodd');return;
 }
 c.fill();
}
function drawStamp(c,x,y,size,id=stampSelected,mode=stampMode){
 c.save();c.translate(x,y);if(mode==='custom'){const im=stampImage(id);if(im){const k=size/Math.max(im.width,im.height);c.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k)}}else{c.scale(size/100,size/100);c.fillStyle=c.strokeStyle=paintColor;shapeStamp(c,id)}c.restore();
}
function renderStampSizes(){
 if(paintPhone.matches){
  const preview=$('paintStamps').querySelector('canvas').getContext('2d');
  preview.clearRect(0,0,64,64);
  if(stampSelected)drawStamp(preview,32,32,56);
 }
 const sizes=[8,15,24,36];
 document.querySelectorAll('[data-stamp-size]').forEach((b,i)=>{
  const cv=b.querySelector('canvas'),c=cv.getContext('2d');c.clearRect(0,0,44,44);
  if(stampMode==='shape'&&stampSelected)drawStamp(c,22,22,sizes[i],stampSelected,'shape');
  else{c.fillStyle='#43352b';c.beginPath();c.arc(22,22,sizes[i]/2,0,Math.PI*2);c.fill();}
  const selected=Number(b.dataset.stampSize)===stampSize;b.classList.toggle('chosen',selected);b.setAttribute('aria-pressed',String(selected));
 });
}
function renderStampChoices(keepSelection=true){
 const root=$('stampChoices');root.replaceChildren();
 root.classList.toggle('white-shape-stamps',stampMode==='shape'&&paintColor.toLowerCase()==='#ffffff');
 const allChoices=stampMode==='shape'?stampTypes:[...builtinStamps.filter(([id])=>builtinStampImages.has(id)).map(([id,name])=>[id,name]),...stampItems.filter(it=>stampImages.has(it.id)).map((it,i)=>[it.id,'スタンプ '+(i+1)])];
 const tablet=matchMedia('(min-width:701px) and (orientation:landscape) and (min-height:600px)').matches;
 const columns=stampMode==='custom'?6:tablet?5:6;
 let pageSize=tablet?25:12;
 // A collapsed phone picker cannot be measured. Give it two rows on every page.
 if(stampMode==='custom'&&!paintPhone.matches){
  // Use all available space, reserving room for page navigation only if needed.
  const css=getComputedStyle(root),gap=parseFloat(css.columnGap)||3,padX=(parseFloat(css.paddingLeft)||0)+(parseFloat(css.paddingRight)||0),padY=(parseFloat(css.paddingTop)||0)+(parseFloat(css.paddingBottom)||0);
  const pager=$('stampPager'),extra=pager.hidden?0:pager.offsetHeight+5;
  const cell=(root.clientWidth-padX-(columns-1)*gap)/columns;
  const total=Math.max(0,root.clientHeight+extra-padY);
  const maxRows=Math.floor((total+gap)/(cell+gap));
  const needsPager=allChoices.length>Math.min(60,maxRows*columns);
  const rows=Math.floor((total-(needsPager?35:0)+gap)/(cell+gap));
  pageSize=cell>0&&total>0?Math.max(columns,Math.min(60,rows*columns)):12;
 }
 const selectedIndex=allChoices.findIndex(([id])=>id===stampSelected);
 if(keepSelection&&selectedIndex>=0)stampPage=Math.floor(selectedIndex/pageSize);
 const pages=Math.max(1,Math.ceil(allChoices.length/pageSize));stampPage=Math.min(stampPage,pages-1);
 const choices=allChoices.slice(stampPage*pageSize,(stampPage+1)*pageSize);
 root.style.setProperty('--stamp-rows',String(Math.max(1,Math.ceil(choices.length/columns))));
 $('stampPager').hidden=pages<=1;$('stampPageLabel').textContent=(stampPage+1)+' / '+pages;$('stampPrev').disabled=stampPage===0;$('stampNext').disabled=stampPage===pages-1;
 if(!choices.some(t=>t[0]===stampSelected))stampSelected=choices[0]?.[0]||'';
 for(const [id,name] of choices){const b=document.createElement('button');b.type='button';b.classList.toggle('chosen',id===stampSelected);b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(id===stampSelected));const cv=document.createElement('canvas');cv.width=cv.height=64;drawStamp(cv.getContext('2d'),32,32,53,id);b.append(cv);b.onclick=()=>{stampSelected=id;chooseControl('#stampChoices button',b);renderStampSizes();closePaintPicker()};root.append(b)}
 renderStampSizes();
 if(!choices.length){const msg=document.createElement('small');msg.textContent='🔒 おうちのひとに とうろくしてもらってね';root.append(msg)}
}
function updateStampUI(){
 const active=paintTool==='stamp',custom=active&&stampMode==='custom';
 $('coloring').classList.toggle('stamp-active',active);
 $('coloring').classList.toggle('brush-active',paintTool==='pen'||paintTool==='eraser');
 $('stampPanel').hidden=$('paintStamps').hidden=!active;
 $('palette').hidden=$('paintNameSwitch').hidden=$('paintColors').hidden=custom;
 $('stampShapes').classList.toggle('chosen',stampMode==='shape');
 $('stampCustom').classList.toggle('chosen',stampMode==='custom');
 if(active)renderStampChoices();
}
$('stampShapes').onclick=()=>{stampMode='shape';stampPage=0;updateStampUI()};$('stampCustom').onclick=()=>{stampMode='custom';stampPage=0;updateStampUI()};
document.querySelectorAll('[data-stamp-size]').forEach(b=>b.onclick=()=>{stampSize=Number(b.dataset.stampSize);renderStampSizes()});
async function refreshStamps(){
 stampItems=(await exOp('stamp','readonly',s=>s.getAll())).filter(it=>it&&typeof it.id==='string'&&AsobiSecurity.storedImage(it.data)).slice(0,100);
 AsobiMedia.sorted(stampItems);stampImages=new Map();await Promise.all(stampItems.map(it=>new Promise(resolve=>{const im=new Image();im.onload=()=>{if(im.naturalWidth<=512&&im.naturalHeight<=512)stampImages.set(it.id,im);resolve()};im.onerror=resolve;im.src=it.data})));
 const root=$('stampManage');root.replaceChildren();for(const it of stampItems)if(stampImages.has(it.id))makeTile(root,it.data,()=>{},async()=>{await exOp('stamp','readwrite',s=>s.delete(it.id));await refreshStamps()});updateStampUI();
}
$('stampExport').onclick=async()=>{
 const button=$('stampExport'),status=$('stampExportStatus');
 button.disabled=true;
 try{
  const items=stampItems.filter(t=>stampImages.has(t.id)&&AsobiSecurity.storedImage(t.data));
  if(!items.length){status.textContent='登録したスタンプがありません。';return}
  const shrink=items.reduce((n,t)=>n+t.data.length,0)>64*1024*1024-8192;
  const records=items.map((it,i)=>{
   let value=it.data;
   if(shrink){
    const im=stampImages.get(it.id),c=document.createElement('canvas'),k=Math.min(1,256/Math.max(im.width,im.height));
    c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);value=c.toDataURL('image/png');
   }
   return {name:'Stamp '+String(i+1).padStart(3,'0'),value};
  });
  const url=URL.createObjectURL(new Blob([JSON.stringify(records)],{type:'application/json'}));
  const link=document.createElement('a');link.download='custom-stamps.json';link.href=url;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  status.textContent=records.length+'枚を書き出しました。'+(shrink?'保存用に画像を縮小しました。':'');
 }catch{status.textContent='書き出せませんでした。もう一度お試しください。'}
 finally{button.disabled=false}
};
extraUploads('stamp',()=>stampItems);

loadBuiltinStamps();
for(const id of dinosaurIds){const im=new Image();im.onload=()=>{dinosaurMasks.set(id,im);if(paintTool==='stamp'&&stampMode==='shape')renderStampChoices();};im.src='stamp-'+id+'.png';}
$('stampPrev').onclick=()=>{stampPage=Math.max(0,stampPage-1);renderStampChoices(false);};
$('stampNext').onclick=()=>{stampPage++;renderStampChoices(false);};
let stampFrame=0;
window.addEventListener('resize',()=>{
 stopPainting();
 if(!stampFrame&&screen==='coloring'&&paintTool==='stamp')stampFrame=requestAnimationFrame(()=>{
  stampFrame=0;if(screen==='coloring'&&paintTool==='stamp')renderStampChoices();
 });
});


/* Word play uses only local, fixed word data and never changes composed letters. */
const wordMode={kana:false,abc:false},wordChoice={kana:'あ',abc:'A'};
const wordTables={"kana":{"あ":[["あり","🐜"],["あひる","🦆"],["あいす","🍨"]],"い":[["いちご","🍓"],["いぬ","🐶"],["いす","🪑"]],"う":[["うさぎ","🐰"],["うし","🐄"],["うみ","🌊"],["うんち","💩"]],"え":[["えび","🦐"],["えんぴつ","✏️"],["えほん","📖"]],"お":[["おにぎり","🍙"],["おかし","📖"],["おれんじ","📖"]],"か":[["かさ","☂️"],["かめ","🐢"],["かに","🦀"]],"き":[["きりん","🦒"],["きつね","🦊"],["きのこ","🍄"]],"く":[["くるま","🚗"],["くま","🐻"],["くつ","👟"],["くれーんしゃ","📖"]],"け":[["けーき","🍰"],["けむし","🐛"],["けいと","🧶"]],"こ":[["こあら","🐨"],["こっぷ","🥛"],["こいのぼり","🎏"],["こんくりーとみきさーしゃ","📖"]],"さ":[["さかな","🐟"],["さる","🐒"],["さくら","🌸"]],"し":[["しろくま","🐻‍❄️"],["しまうま","🦓"],["しんかんせん","🚄"],["しょべるかー","📖"]],"す":[["すいか","🍉"],["すずめ","🐦"],["すぷーん","🥄"],["すくーるばす","📖"]],"せ":[["せみ","🦗"],["せんべい","📖"],["せっけん","🧼"]],"そ":[["そら","☁️"],["そふとくりーむ","🍦"],["そり","🛷"]],"た":[["たこ","🐙"],["たまご","🥚"],["たぬき","🦝"],["たんくろーりー","📖"]],"ち":[["ちょうちょ","🦋"],["ちーず","🧀"],["ちゅーりっぷ","🌷"]],"つ":[["つき","🌙"],["つる","🐦"],["つみき","🧱"]],"て":[["てぶくろ","🧤"],["てんとうむし","🐞"],["て","🖐️"]],"と":[["とまと","🍅"],["とら","🐯"],["とけい","⏰"],["とらくたー","📖"]],"な":[["なす","🍆"],["なし","🍐"],["なみ","🌊"]],"に":[["にんじん","🥕"],["にじ","🌈"],["にく","🥩"]],"ぬ":[["ぬいぐるみ","🧸"],["ぬりえ","🖍️"],["ぬの","🧵"]],"ね":[["ねこ","🐱"],["ねずみ","🐭"],["ねぎ","🌱"]],"の":[["のり","🍙"],["のこぎり","🪚"],["のーと","📖"]],"は":[["はな","🌷"],["はさみ","✂️"],["はち","🐝"],["はしごしょうぼうしゃ","📖"]],"ひ":[["ひこうき","✈️"],["ひよこ","🐤"],["ひまわり","🌻"]],"ふ":[["ふね","🚢"],["ふうせん","🎈"],["ふくろう","🦉"],["ふぉーくりふと","📖"]],"へ":[["へび","🐍"],["へりこぷたー","🚁"],["へるめっと","⛑️"]],"ほ":[["ほし","⭐"],["ほっとけーき","🥞"],["ほうき","🧹"],["ほいーるろーだー","📖"]],"ま":[["まんぼう","🐟"],["まめ","🫘"],["まくら","🛏️"]],"み":[["みかん","🍊"],["みず","💧"],["みみ","👂"]],"む":[["むし","🐛"],["むぎ","🌾"],["むらさき","🟣"]],"め":[["めがね","👓"],["めろん","🍈"],["め","👁️"]],"も":[["もも","🍑"],["もぐら","🐾"],["もり","🌳"]],"や":[["やぎ","🐐"],["やま","⛰️"],["やきいも","🍠"]],"ゆ":[["ゆきだるま","⛄"],["ゆび","👆"],["ゆびわ","💍"]],"よ":[["よっと","⛵"],["よる","🌙"],["よーぐると","🥣"]],"ら":[["らいおん","🦁"],["らっぱ","🎺"],["らーめん","🍜"]],"り":[["りんご","🍎"],["りす","🐿️"],["りぼん","🎀"]],"る":[["るーれっと","📖"],["るびー","💎"],["るあー","🎣"]],"れ":[["れもん","🍋"],["れいぞうこ","🧊"],["れっしゃ","🚃"],["れっかーしゃ","📖"]],"ろ":[["ろけっと","🚀"],["ろうそく","🕯️"],["ろぼっと","🤖"],["ろーどろーらー","📖"]],"わ":[["わに","🐊"],["わたあめ","🍭"],["わさび","📖"],["わっふる","📖"]],"を":[["ほんをよむ","📖"],["りんごをたべる","🍎"],["くるまをあらう","📖"]],"ん":[],"が":[["がちょう","🪿"],["がいこつ","📖"],["がそりんすたんど","📖"]],"ぎ":[["ぎたー","🎸"],["ぎゅうにゅう","🥛"],["ぎょうざ","📖"]],"ぐ":[["ぐみ","🍬"],["ぐらたん","📖"],["ぐれーぷふるーつ","📖"]],"げ":[["げーむ","🎮"],["げんかん","📖"],["げっぷ","📖"]],"ご":[["ごりら","🦍"],["ごはん","🍚"],["ごみしゅうしゅうしゃ","📖"]],"ざ":[["ざりがに","🦞"],["ざっし","📖"],["ざぶとん","📖"]],"じ":[["じてんしゃ","🚲"],["じどうしゃ","🚗"],["じどうはんばいき","📖"]],"ず":[["ずぼん","👖"],["ずかん","📖"],["ずきん","📖"]],"ぜ":[["ぜりー","🍮"],["かぜ","📖"],["ぜんまい","📖"]],"ぞ":[["ぞう","🐘"],["れいぞうこ","🧊"],["ぞうきん","📖"]],"だ":[["だいこん","📖"],["だんご","🍡"],["だんぷかー","📖"]],"ぢ":[["はなぢ","🩸"],["ちぢみ","📖"],["ちぢれめん","📖"]],"づ":[["みかづき","🌙"],["かたづけ","📖"],["かんづめ","📖"]],"で":[["でんしゃ","🚃"],["でんわ","☎️"],["でんしれんじ","📖"]],"ど":[["どーなつ","🍩"],["どらむ","🥁"],["どんぐり","📖"]],"ば":[["ばなな","🍌"],["ばす","🚌"],["ばいく","📖"]],"び":[["びん","🫙"],["びすけっと","🍪"],["びーだま","📖"]],"ぶ":[["ぶどう","🍇"],["ぶた","🐷"],["ぶるどーざー","📖"]],"べ":[["べっど","🛏️"],["べんとう","🍱"],["べると","📖"]],"ぼ":[["ぼーる","⚽"],["ぼうし","🧢"],["ぼーと","📖"]],"ぱ":[["ぱん","🍞"],["ぱんだ","🐼"],["ぱとかー","📖"]],"ぴ":[["ぴあの","🎹"],["ぴざ","🍕"],["ぴーまん","📖"]],"ぷ":[["ぷりん","🍮"],["ぷーる","🏊"],["ぷれぜんと","📖"]],"ぺ":[["ぺん","✒️"],["ぺんぎん","🐧"],["ぺっとぼとる","📖"]],"ぽ":[["ぽすと","📮"],["ぽてと","🍟"],["ぽっぷこーん","📖"]],"きゃ":[["きゃべつ","🥬"],["きゃんでぃ","🍬"],["きゃんぷ","📖"]],"きゅ":[["きゅうり","🥒"],["きゅうきゅうしゃ","🚑"],["きゅうしょく","📖"]],"きょ":[["きょうりゅう","🦕"],["きょうそう","📖"],["きょうだい","📖"]],"しゃ":[["しゃしん","📷"],["しゃべる","🗣️"],["しゃぼんだま","📖"]],"しゅ":[["しゅりけん","🥷"],["しゅうまい","📖"],["しゅいろ","📖"]],"しょ":[["しょくぱん","🍞"],["しょうぼうしゃ","📖"],["しょうゆ","📖"]],"ちゃ":[["ちゃわん","🍚"],["ちゃわんむし","📖"],["ちゃいろ","📖"]],"ちゅ":[["ちゅーりっぷ","🌷"],["ちゅうしゃ","📖"],["ちゅうしゃじょう","📖"]],"ちょ":[["ちょうちょ","🦋"],["ちょこれーと","🍫"],["ちょうちんあんこう","📖"]],"にゃ":[["にゃんこ","🐱"],["こんにゃく","📖"],["はんにゃ","📖"]],"にゅ":[["にゅうよく","📖"],["にゅうぎゅう","📖"],["にゅうどうぐも","📖"]],"にょ":[["にょっき","📖"]],"ひゃ":[["ひゃく","💯"],["ひゃくえん","📖"],["ひゃっきん","📖"]],"ひゅ":[["ひゅうがなつ","📖"]],"ひょ":[["ひょう","🐆"],["ひょう（雹）","📖"],["ひょうたん","📖"]],"みゃ":[],"みゅ":[["みゅーじっく","🎵"],["みゅーじあむ","📖"],["みゅーじかる","📖"]],"みょ":[["みょうが","🌱"]],"りゃ":[["りゃま","📖"]],"りゅ":[["りゅう","🐉"],["りゅうせい","📖"],["りゅうひょう","📖"]],"りょ":[["りょこう","🧳"],["りょうり","📖"],["りょうて","📖"]],"ぎゃ":[["ぎゃらりー","📖"],["ぎゃく","📖"],["ぎゃっこう","📖"]],"ぎゅ":[["ぎゅうにゅう","🥛"],["ぎゅうにく","📖"],["ぎゅうどん","📖"]],"ぎょ":[["ぎょうざ","🥟"],["ぎょうれつ","📖"],["ぎょにくそーせーじ","📖"]],"じゃ":[["じゃがいも","🥔"],["じゃむ","📖"],["じゃぐち","📖"]],"じゅ":[["じゅーす","🧃"],["じゅうでん","📖"],["しんじゅ","📖"]],"じょ":[["じょうろ","🚿"],["じょうききかんしゃ","📖"],["まじょ","📖"]],"びゃ":[["びゃくや","🌅"]],"びゅ":[["びゅっふぇ","📖"]],"びょ":[["びょういん","🏥"]],"ぴゅ":[["こんぴゅーたー","📖"]],"ぴょ":[["かんぴょう","📖"],["いっぴょう","📖"]],"っ":[["こっぷ","🥛"],["とらっく","📖"],["ほっとけーき","🥞"]],"ゃ":[["おもちゃ","📖"],["きゃべつ","🥬"],["かぼちゃ","📖"]],"ゅ":[],"ょ":[],"ぁ":[["ふぁみりー","📖"],["ふぁすなー","📖"],["ぐぁば","📖"]],"ぃ":[["はろうぃん","📖"],["てぃっしゅ","📖"],["てぃーかっぷ","📖"]],"ぇ":[["ふぇりー","⛴️"],["ぱふぇ","📖"],["しぇふ","📖"]],"ぉ":[["ふぉーく","🍴"],["すまーとふぉん","📖"],["うぉんばっと","📖"]],"ー":[],"ぴゃ":[["はっぴゃく","📖"]],"ぅ":[["とぅくとぅく","📖"],["とぅんかろん","📖"]]},"abc":{"A":[["Apple","🍎"],["Ant","🐜"],["Airplane","✈️"]],"B":[["Banana","🍌"],["Bear","🐻"],["Bus","🚌"]],"C":[["Cat","🐱"],["Car","🚗"],["Cake","🍰"]],"D":[["Dog","🐶"],["Duck","🦆"],["Donut","🍩"]],"E":[["Elephant","🐘"],["Egg","🥚"],["Eye","👁️"]],"F":[["Fish","🐟"],["Fox","🦊"],["Flower","🌷"]],"G":[["Grapes","🍇"],["Goat","🐐"],["Guitar","🎸"]],"H":[["Hat","🧢"],["Horse","🐴"],["House","🏠"]],"I":[["Ice cream","🍦"],["Ice","🧊"],["Ink","📖"]],"J":[["Juice","🧃"],["Jellyfish","🪼"],["Jacket","🧥"]],"K":[["Kite","🪁"],["Key","🔑"],["Koala","🐨"]],"L":[["Lion","🦁"],["Lemon","🍋"],["Leaf","🍃"]],"M":[["Monkey","🐒"],["Milk","🥛"],["Moon","🌙"]],"N":[["Nest","🪺"],["Nose","👃"],["Notebook","📓"]],"O":[["Orange","🍊"],["Octopus","🐙"],["Owl","🦉"]],"P":[["Panda","🐼"],["Pizza","🍕"],["Penguin","🐧"],["Poop","💩"]],"Q":[["Queen","👑"],["Quail","📖"]],"R":[["Rabbit","🐰"],["Rainbow","🌈"],["Rocket","🚀"]],"S":[["Strawberry","🍓"],["Sun","☀️"],["Star","⭐"]],"T":[["Turtle","🐢"],["Train","🚃"],["Tiger","🐯"]],"U":[["Umbrella","☂️"],["Unicorn","🦄"],["Up","⬆️"]],"V":[["Vegetable","📖"],["Violin","🎻"],["Volcano","🌋"]],"W":[["Whale","🐋"],["Water","💧"],["Watch","⌚"]],"X":[["X-ray","🩻"],["Xylophone","🎶"]],"Y":[["Yo-yo","🪀"],["Yacht","⛵"],["Yellow","🟡"]],"Z":[["Zebra","🦓"],["Zoo","🦒"],["Zipper","🤐"]]}};
const wordDescriptions={"びゃくや":"おひさまが しずまない よる","びゅっふぇ":"すきな りょうりを じぶんで えらぶ しょくじ","りゅう":"むかしの おはなしに でてくる そうぞうの いきもの","りゅうせい":"うちゅうの ちりなどが くうきの なかで ひかること","りゅうひょう":"うみに うかんで ながれる こおり","ひょう":"くろい わの もようが ある おおきな やせいの どうぶつ","ひょう（雹）":"そらから ふる こおりの つぶ","ひょうたん":"まんなかが くびれた み","ぎゃらりー":"えを かざる ばしょ","ぎゃく":"はんたいの むき","ぎゃっこう":"ひかりが うしろから あたること","きょうそう":"はやさや かちまけを きそうこと","きょうだい":"おなじ おやの こどもたち","かんぴょう":"ゆうがおの みを ほそく むいて ほしたもの","いっぴょう":"とうひょうの ひとりぶんの ひょう","にゅうよく":"おふろに はいること","にゅうぎゅう":"ちちを しぼるために そだてる うし","にゅうどうぐも":"なつによく みられる おおきな くも","しゅいろ":"すこし おれんじがかった あか","はんにゃ":"おにのような かおの のうのおめん","ひゃっきん":"100えんの しょうひんが おおい おみせ","みゅーじあむ":"はくぶつかんや びじゅつかん","みゅーじかる":"うたや おどりの ある おしばい","じゅうでん":"でんきを ためること","しんじゅ":"かいの なかで できる ほうせき","じょうききかんしゃ":"じょうきの ちからで はしる きかんしゃ","ぐぁば":"あたたかい くにで そだつ くだもの","とぅんかろん":"くりーむを たっぷり はさんだ かんこくの まかろん","とぅくとぅく":"さんりんの ちいさな じどうしゃ","にょっき":"じゃがいもなどで つくる いたりあの りょうり","ひゅうがなつ":"きいろい かわの あまずっぱい くだもの","りゃま":"みなみあめりかで そだてられる くびの ながい どうぶつ","ちょうちんあんこう":"めすが ひかりで えものを よせる ふかいうみの さかな","ぜんまい":"まるく まいた めの でる さんさい","ちぢれめん":"くねくね した めん","はっぴゃく":"800","ひゃくえん":"100えん","はろうぃん":"かそうを たのしむ ぎょうじ","うぉんばっと":"おーすとらりあに すむ どうぶつ","ぎょにくそーせーじ":"さかなの すりみで つくる そーせーじ","みょうが":"かおりの よい やさい","しゅりけん":"にんじゃが つかう どうぐ","はなぢ":"はなから でる ち","ちぢみ":"こむぎこなどで つくる かんこくの りょうり","Quail":"うずら","Ink":"いんく","Vegetable":"やさい"};
const wordImages={'いちご':'ai-strawberry.png','かめ':'ai-turtle.png','にんじん':'ai-carrot.png','みかん':'ai-orange.png','りんご':'ai-apple.png','だいこん':'ai-daikon.png','どーなつ':'ai-donut.png','ばなな':'ai-banana.png','ぶどう':'ai-grapes.png','Apple':'ai-apple.png','Banana':'ai-banana.png','Donut':'ai-donut.png','Grapes':'ai-grapes.png','Orange':'ai-orange.png','Strawberry':'ai-strawberry.png','Turtle':'ai-turtle.png'};
const wordAtlas={"あり":[0,0],"あひる":[0,1],"あいす":[0,2],"いちご":[0,3],"いぬ":[0,4],"いす":[0,5],"うさぎ":[0,6],"うし":[0,7],"うみ":[0,8],"えび":[0,9],"えんぴつ":[0,10],"えいが":[0,11],"おにぎり":[0,12],"おに":[0,13],"おはな":[0,14],"かさ":[0,15],"かめ":[1,0],"かに":[16,0],"きりん":[1,2],"きつね":[1,3],"きのこ":[1,4],"くるま":[1,5],"くま":[1,6],"くつ":[1,7],"けーき":[1,8],"けむし":[1,9],"けいと":[1,10],"こあら":[1,11],"こっぷ":[1,12],"こいのぼり":[1,13],"さかな":[1,14],"さる":[1,15],"さくら":[2,0],"しろくま":[2,1],"しまうま":[2,2],"しんかんせん":[2,3],"すいか":[2,4],"すずめ":[2,5],"すぷーん":[2,6],"せみ":[2,7],"せんす":[2,8],"せっけん":[2,9],"そら":[2,10],"そふとくりーむ":[2,11],"そり":[2,12],"たこ":[16,1],"たまご":[2,14],"たぬき":[2,15],"ちょうちょ":[3,0],"ちーず":[3,1],"ちゅーりっぷ":[3,2],"つき":[3,3],"つる":[3,4],"つみき":[3,5],"てぶくろ":[3,6],"てんとうむし":[3,7],"て":[3,8],"とまと":[3,9],"とら":[3,10],"とけい":[3,11],"なす":[3,12],"なし":[3,13],"なみ":[16,2],"にんじん":[3,15],"にじ":[4,0],"にく":[4,1],"ぬいぐるみ":[4,2],"ぬりえ":[4,3],"ぬの":[4,4],"ねこ":[4,5],"ねずみ":[4,6],"ねぎ":[4,7],"のり":[4,8],"のこぎり":[4,9],"のみもの":[4,10],"はな":[4,11],"はさみ":[4,12],"はち":[4,13],"ひこうき":[4,14],"ひよこ":[4,15],"ひまわり":[5,0],"ふね":[5,1],"ふうせん":[5,2],"ふくろう":[5,3],"へび":[5,4],"へりこぷたー":[5,5],"へるめっと":[5,6],"ほし":[5,7],"ほっとけーき":[5,8],"ほうき":[5,9],"まんぼう":[5,10],"まめ":[5,11],"まくら":[5,12],"みかん":[5,13],"みず":[5,14],"みみ":[5,15],"むし":[6,0],"むぎ":[6,1],"むらさき":[6,2],"めがね":[6,3],"めろん":[6,4],"め":[6,5],"もも":[6,6],"もぐら":[6,7],"もり":[6,8],"やぎ":[6,9],"やま":[6,10],"やきいも":[6,11],"ゆきだるま":[6,12],"ゆび":[6,13],"ゆびわ":[6,14],"よっと":[6,15],"よる":[7,0],"よーぐると":[7,1],"らいおん":[7,2],"らっぱ":[7,3],"らーめん":[7,4],"りんご":[7,5],"りす":[7,6],"りぼん":[7,7],"るーぺ":[7,8],"るびー":[7,9],"れもん":[7,10],"れいぞうこ":[7,11],"れっしゃ":[7,12],"ろけっと":[7,13],"ろうそく":[7,14],"ろぼっと":[7,15],"わに":[16,4],"わたあめ":[8,1],"わっか":[8,2],"ほんをよむ":[8,3],"りんごをたべる":[8,4],"ぱん":[8,5],"がちょう":[8,6],"がらがら":[8,7],"ぎたー":[8,8],"ぎゅうにゅう":[8,9],"ぐみ":[8,10],"ぐろーぶ":[8,11],"げた":[8,12],"げーむ":[8,13],"ごりら":[8,14],"ごはん":[8,15],"ざりがに":[9,0],"ざっし":[9,1],"じてんしゃ":[9,2],"ずぼん":[9,3],"ずこう":[9,4],"ぜりー":[9,5],"ぞう":[9,6],"だいこん":[9,7],"だんご":[9,8],"はなぢ":[9,9],"みかづき":[9,10],"でんしゃ":[9,11],"でんわ":[9,12],"どーなつ":[9,13],"どらむ":[9,14],"ばなな":[9,15],"ばす":[10,0],"びん":[10,1],"びすけっと":[10,2],"ぶどう":[10,3],"ぶた":[10,4],"べっど":[10,5],"べんとう":[10,6],"ぼーる":[10,7],"ぼうし":[10,8],"ぱんだ":[10,9],"ぴあの":[10,10],"ぴざ":[10,11],"ぷりん":[10,12],"ぷーる":[10,13],"ぺん":[10,14],"ぺんぎん":[10,15],"ぽすと":[11,0],"ぽてと":[11,1],"きゃべつ":[11,2],"きゃんでぃ":[11,3],"きゅうり":[11,4],"きゅうきゅうしゃ":[11,5],"きょうりゅう":[16,3],"しゃしん":[11,7],"しゃべる":[11,8],"しゅりけん":[11,9],"しょくぱん":[11,10],"ちゃわん":[11,11],"ちょこれーと":[11,12],"にゅうがく":[11,13],"ひゃく":[11,14],"ひゅー":[11,15],"ひょう":[12,0],"みゅーじっく":[12,1],"みょうが":[12,2],"りゃくず":[12,3],"りゅう":[12,4],"りょこう":[12,5],"ぎゃくさかさま":[12,6],"ぎょうざ":[22,3],"じゃがいも":[12,8],"じゅーす":[12,9],"じょうろ":[12,10],"びゃくや":[12,11],"びゅー":[12,12],"びょういん":[12,13],"ぴゅー":[12,14],"きって":[12,15],"らっこ":[13,0],"おちゃ":[13,1],"ふぁいる":[13,2],"てぃー":[13,3],"ふぇりー":[13,4],"ふぉーく":[13,5],"ばたー":[13,6],"Horse":[13,7],"House":[13,8],"Ice":[13,9],"Igloo":[13,10],"Jellyfish":[13,11],"Jacket":[13,12],"Kite":[13,13],"Key":[13,14],"Leaf":[13,15],"Nest":[14,0],"Nose":[14,1],"Notebook":[14,2],"Queen":[14,3],"Quilt":[14,4],"Sun":[14,6],"Unicorn":[14,7],"Up":[14,8],"Van":[14,9],"Violin":[14,10],"Volcano":[14,11],"Whale":[14,12],"Watch":[14,13],"X-ray":[14,14],"Xylophone":[14,15],"Yo-yo":[15,0],"Yellow":[15,1],"Zoo":[15,2],"Zipper":[15,3],"じどうしゃ":[1,5],"にゃんこ":[4,5],"にょろにょろ":[5,4],"みゃー":[4,5],"ぴょんぴょん":[0,6],"Apple":[7,5],"Ant":[0,0],"Airplane":[4,14],"Banana":[9,15],"Bear":[1,6],"Bus":[10,0],"Cat":[4,5],"Car":[1,5],"Cake":[1,8],"Dog":[0,4],"Duck":[0,1],"Donut":[9,13],"Elephant":[9,6],"Egg":[2,14],"Eye":[6,5],"Fish":[1,14],"Fox":[1,3],"Flower":[4,11],"Grapes":[10,3],"Goat":[6,9],"Guitar":[8,8],"Hat":[10,8],"Ice cream":[2,11],"Juice":[12,9],"Koala":[1,11],"Lion":[7,2],"Lemon":[7,10],"Monkey":[1,15],"Milk":[8,9],"Moon":[3,3],"Orange":[5,13],"Octopus":[16,1],"Owl":[5,3],"Panda":[10,9],"Pizza":[10,11],"Penguin":[10,15],"Rabbit":[0,6],"Rainbow":[4,0],"Rocket":[7,13],"Strawberry":[0,3],"Star":[5,7],"Turtle":[1,0],"Train":[9,11],"Tiger":[3,10],"Umbrella":[0,15],"Water":[5,14],"Yacht":[6,15],"Zebra":[2,2],"のーと":[14,2],"ふぁすなー":[15,3],"ぎゅうにく":[4,1],"てぃーかっぷ":[13,3],"にゅうぎゅう":[0,7],"えほん":[16,5],"おかし":[16,6],"おれんじ":[16,7],"せんべい":[16,8],"くるまをあらう":[16,9],"がいこつ":[16,10],"ずかん":[16,11],"かぜ":[16,12],"ぜんまい":[16,13],"ぞうきん":[16,14],"ちぢみ":[16,15],"ちぢれめん":[17,0],"かたづけ":[17,1],"かんづめ":[17,2],"きゃんぷ":[17,3],"きゅうしょく":[17,4],"きょうそう":[17,5],"きょうだい":[17,6],"しゃぼんだま":[17,7],"しゅうまい":[17,8],"しゅいろ":[17,9],"しょうぼうしゃ":[17,10],"しょうゆ":[17,11],"ちゃわんむし":[17,12],"ちゃいろ":[17,13],"ちゅうしゃ":[17,14],"ちゅうしゃじょう":[17,15],"ちょうちんあんこう":[18,0],"こんにゃく":[18,1],"はんにゃ":[18,2],"にゅうよく":[18,3],"にゅうどうぐも":[18,4],"にょっき":[18,5],"ひゃくえん":[18,6],"ひゃっきん":[18,7],"ひゅうがなつ":[18,8],"ひょう（雹）":[18,9],"ひょうたん":[18,10],"みゅーじあむ":[18,11],"みゅーじかる":[18,12],"りゃま":[18,13],"りゅうせい":[18,14],"りゅうひょう":[18,15],"りょうり":[19,0],"りょうて":[19,1],"ぎゃらりー":[19,2],"ぎゃく":[19,3],"ぎゃっこう":[19,4],"ぎゅうどん":[19,5],"ぎょうれつ":[19,6],"ぎょにくそーせーじ":[19,7],"じゃむ":[19,8],"じゃぐち":[19,9],"じゅうでん":[19,10],"しんじゅ":[19,11],"じょうききかんしゃ":[19,12],"まじょ":[19,13],"びゅっふぇ":[19,14],"こんぴゅーたー":[19,15],"かんぴょう":[20,0],"いっぴょう":[20,1],"とらっく":[20,2],"おもちゃ":[20,3],"かぼちゃ":[20,4],"ふぁみりー":[20,5],"ぐぁば":[20,6],"はろうぃん":[20,7],"てぃっしゅ":[20,8],"ぱふぇ":[20,9],"しぇふ":[20,10],"すまーとふぉん":[20,11],"うぉんばっと":[20,12],"はっぴゃく":[20,13],"とぅくとぅく":[20,14],"とぅんかろん":[20,15],"Ink":[21,0],"Quail":[21,1],"Vegetable":[21,2],"るーれっと":[22,0],"るりかけす":[22,1],"がそりんすたんど":[22,2],"ぐらたん":[22,4],"ぐれーぷふるーつ":[22,5],"げんかん":[22,6],"げっぷ":[22,7],"ごみしゅうしゅうしゃ":[22,8],"ざぶとん":[22,9],"じどうはんばいき":[22,10],"ずきん":[22,11],"だんぷかー":[22,12],"でんしれんじ":[22,13],"どんぐり":[22,14],"ばいく":[22,15],"びーだま":[23,0],"ぶるどーざー":[23,1],"べると":[23,2],"ぼーと":[23,3],"ぱとかー":[23,4],"ぴーまん":[23,5],"ぷれぜんと":[23,6],"ぺっとぼとる":[23,7],"ぽっぷこーん":[23,8],"くれーんしゃ":[23,9],"こんくりーとみきさーしゃ":[23,10],"しょべるかー":[23,11],"すくーるばす":[23,12],"たんくろーりー":[23,13],"とらくたー":[23,14],"はしごしょうぼうしゃ":[23,15],"ふぉーくりふと":[24,0],"ほいーるろーだー":[24,1],"れっかーしゃ":[24,2],"ろーどろーらー":[24,3]};

Object.assign(wordDescriptions,{"あひる":"とりの なかま","るあー":"さかなを つる どうぐ","ちゅうしゃじょう":"くるまを とめる ばしょ","くれーんしゃ":"おもい ものを つりあげる くるま","こんくりーとみきさーしゃ":"こんくりーとを まぜて はこぶ くるま","しょべるかー":"つちを ほる くるま","すくーるばす":"こどもを がっこうへ はこぶ くるま","たんくろーりー":"えきたいを はこぶ くるま","とらくたー":"はたけを たがやす くるま","はしごしょうぼうしゃ":"たかい ところの ひとを たすける しょうぼうしゃ","ふぉーくりふと":"にもつを もちあげる くるま","ほいーるろーだー":"つちや すなを すくう くるま","れっかーしゃ":"うごけない くるまを はこぶ くるま","ろーどろーらー":"どうろを たいらにする くるま","ごみしゅうしゅうしゃ":"ごみを あつめる くるま","だんぷかー":"つちや すなを はこぶ くるま","ぶるどーざー":"つちを おして ならす くるま","とらっく":"にもつを はこぶ くるま","どんぐり":"くぬぎや かしなどの きの み","がちょう":"とりの なかま","つる":"とりの なかま","まんぼう":"うみに すむ さかな","けむし":"からだに けの ある ちょうや がの ようちゅう","もぐら":"つちの なかに すむ どうぶつ","ぬの":"ふくなどを つくる もの","けいと":"あみものに つかう いと","むぎ":"ぱんなどの もとに なる しょくぶつ","がそりんすたんど":"くるまに ねんりょうを いれる ばしょ"});
const revisedPresetImages={"るあー":"word-art/lure.webp","ちゅうしゃじょう":"word-art/parking.webp"};
revisedPresetImages["どーなつ"]=revisedPresetImages.Donut="word-art/donut-clear.png";
revisedPresetImages["たぬき"]=revisedPresetImages["Raccoon dog"]="word-art/tanuki.webp";
revisedPresetImages['むし']="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20256%20256%22%3E%3Cg%20stroke%3D%22%2350382c%22%20stroke-width%3D%227%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M90%2080%2065%2052%2047%2048M166%2080%20191%2052%20209%2048M83%20111%2049%2094%2028%20104M77%20143%2042%20143%2025%20164M86%20176%2053%20196%2042%20218M173%20111%20207%2094%20228%20104M179%20143%20214%20143%20231%20164M170%20176%20203%20196%20214%20218%22%20fill%3D%22none%22%2F%3E%3Cellipse%20cx%3D%22128%22%20cy%3D%2287%22%20rx%3D%2238%22%20ry%3D%2236%22%20fill%3D%22%23a77d45%22%2F%3E%3Cellipse%20cx%3D%22128%22%20cy%3D%22153%22%20rx%3D%2266%22%20ry%3D%2274%22%20fill%3D%22%2382ad51%22%2F%3E%3Cpath%20d%3D%22M128%2082V225%22%20fill%3D%22none%22%2F%3E%3Cpath%20d%3D%22M90%20109Q78%20137%2087%20159%22%20fill%3D%22none%22%20stroke%3D%22%23b8d57d%22%20stroke-width%3D%2210%22%2F%3E%3Ccircle%20cx%3D%22114%22%20cy%3D%2269%22%20r%3D%225%22%20fill%3D%22%2350382c%22%20stroke%3D%22none%22%2F%3E%3Ccircle%20cx%3D%22142%22%20cy%3D%2269%22%20r%3D%225%22%20fill%3D%22%2350382c%22%20stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
wordTables.kana['お'].push(['おーろら','🌌']);
wordTables.abc.A.push(['Aurora','🌌']);
revisedPresetImages['おーろら']=revisedPresetImages.Aurora="word-art/aurora.webp";
Object.assign(wordDescriptions,{'おーろら':'よぞらに ひろがる ひかり','おれんじ':'かわが あつい くだもの','みかん':'てで かわを むきやすい くだもの'});
wordTables.kana['る'].push(['るーびっくきゅーぶ','📖']);
wordTables.abc.R.push(['Rubik\'s Cube','📖']);
wordTables.abc.W.push(['Wasabi','📖'],['Waffle','📖']);
revisedPresetImages['るーびっくきゅーぶ']=revisedPresetImages["Rubik's Cube"]="word-art/rubiks-cube.webp";
revisedPresetImages['わさび']=revisedPresetImages.Wasabi="word-art/wasabi.webp";
revisedPresetImages['わっふる']=revisedPresetImages.Waffle="word-art/waffle.webp";
Object.assign(wordDescriptions,{"るーれっと":"まわして あたりを きめる","るーびっくきゅーぶ":"いろを そろえる ぱずる","るびー":"あかい ほうせき","こいのぼり":"こどものひに そらを およぐ こいの かざり","たぬき":"めの まわりと あしが くろっぽい どうぶつ","ぬの":"ふくなどを つくる もの","ざぶとん":"すわる ときに つかう","ずきん":"あたまに かぶる もの","びーだま":"がらすで できた たま","べると":"ずぼんを とめる もの","ぱふぇ":"あいすや くだものの おかし","ふぇりー":"ひとや くるまを はこぶ ふね","よっと":"かぜの ちからで すすむ ふね","ろうそく":"ひを つけて あかるくする","わさび":"つーんと からい やさい","わっふる":"あみめの かたちの おかし"});
revisedPresetImages['はな']=revisedPresetImages.Flower="word-art/flower.webp";
revisedPresetImages['ひまわり']=revisedPresetImages.Sunflower="word-art/sunflower-clear.webp";
/* Bilingual preset aliases: reuse existing artwork without duplicating image files. */
const bilingualPresetAliases=[["abc","C","Chair","いす"],["abc","C","Cow","うし"],["abc","S","Sea","うみ"],["abc","S","Shrimp","えび"],["abc","P","Pencil","えんぴつ"],["abc","P","Picture book","えほん"],["abc","R","Rice ball","おにぎり"],["abc","S","Snack","おかし"],["abc","C","Crab","かに"],["abc","G","Giraffe","きりん"],["abc","M","Mushroom","きのこ"],["abc","S","Shoes","くつ"],["abc","C","Crane truck","くれーんしゃ"],["abc","C","Caterpillar","けむし"],["abc","Y","Yarn","けいと"],["abc","C","Cup","こっぷ"],["abc","C","Carp streamer","こいのぼり"],["abc","C","Concrete mixer","こんくりーとみきさーしゃ"],["abc","C","Cherry blossom","さくら"],["abc","P","Polar bear","しろくま"],["abc","B","Bullet train","しんかんせん"],["abc","E","Excavator","しょべるかー"],["abc","W","Watermelon","すいか"],["abc","S","Sparrow","すずめ"],["abc","S","Spoon","すぷーん"],["abc","S","School bus","すくーるばす"],["abc","C","Cicada","せみ"],["abc","R","Rice cracker","せんべい"],["abc","S","Soap","せっけん"],["abc","S","Sky","そら"],["abc","S","Soft serve","そふとくりーむ"],["abc","S","Sled","そり"],["abc","R","Raccoon dog","たぬき"],["abc","T","Tanker truck","たんくろーりー"],["abc","B","Butterfly","ちょうちょ"],["abc","C","Cheese","ちーず"],["abc","T","Tulip","ちゅーりっぷ"],["abc","C","Crane","つる"],["abc","B","Building blocks","つみき"],["abc","G","Gloves","てぶくろ"],["abc","L","Ladybug","てんとうむし"],["abc","H","Hand","て"],["abc","T","Tomato","とまと"],["abc","C","Clock","とけい"],["abc","T","Tractor","とらくたー"],["abc","E","Eggplant","なす"],["abc","P","Pear","なし"],["abc","W","Wave","なみ"],["abc","C","Carrot","にんじん"],["abc","M","Meat","にく"],["abc","S","Stuffed toy","ぬいぐるみ"],["abc","C","Coloring","ぬりえ"],["abc","C","Cloth","ぬの"],["abc","M","Mouse","ねずみ"],["abc","G","Green onion","ねぎ"],["abc","S","Seaweed","のり"],["abc","S","Saw","のこぎり"],["abc","S","Scissors","はさみ"],["abc","B","Bee","はち"],["abc","L","Ladder truck","はしごしょうぼうしゃ"],["abc","C","Chick","ひよこ"],["abc","S","Sunflower","ひまわり"],["abc","S","Ship","ふね"],["abc","B","Balloon","ふうせん"],["abc","F","Forklift","ふぉーくりふと"],["abc","S","Snake","へび"],["abc","H","Helicopter","へりこぷたー"],["abc","H","Helmet","へるめっと"],["abc","P","Pancake","ほっとけーき"],["abc","B","Broom","ほうき"],["abc","W","Wheel loader","ほいーるろーだー"],["abc","O","Ocean sunfish","まんぼう"],["abc","B","Beans","まめ"],["abc","P","Pillow","まくら"],["abc","M","Mandarin","みかん"],["abc","E","Ear","みみ"],["abc","I","Insect","むし"],["abc","W","Wheat","むぎ"],["abc","P","Purple","むらさき"],["abc","G","Glasses","めがね"],["abc","M","Melon","めろん"],["abc","P","Peach","もも"],["abc","M","Mole","もぐら"],["abc","F","Forest","もり"],["abc","M","Mountain","やま"],["abc","R","Roasted sweet potato","やきいも"],["abc","S","Snowman","ゆきだるま"],["abc","F","Finger","ゆび"],["abc","R","Ring","ゆびわ"],["abc","N","Night","よる"],["abc","Y","Yogurt","よーぐると"],["abc","T","Trumpet","らっぱ"],["abc","R","Ramen","らーめん"],["abc","S","Squirrel","りす"],["abc","R","Ribbon","りぼん"],["abc","R","Roulette","るーれっと"],["abc","R","Ruby","るびー"],["abc","F","Fishing lure","るあー"],["abc","R","Refrigerator","れいぞうこ"],["abc","T","Tow truck","れっかーしゃ"],["abc","C","Candle","ろうそく"],["abc","R","Robot","ろぼっと"],["abc","R","Road roller","ろーどろーらー"],["abc","C","Crocodile","わに"],["abc","C","Cotton candy","わたあめ"],["abc","G","Goose","がちょう"],["abc","S","Skeleton","がいこつ"],["abc","G","Gas station","がそりんすたんど"],["abc","D","Dumplings","ぎょうざ"],["abc","G","Gummy candy","ぐみ"],["abc","G","Gratin","ぐらたん"],["abc","G","Grapefruit","ぐれーぷふるーつ"],["abc","G","Game","げーむ"],["abc","E","Entrance","げんかん"],["abc","B","Burp","げっぷ"],["abc","G","Gorilla","ごりら"],["abc","R","Rice","ごはん"],["abc","G","Garbage truck","ごみしゅうしゅうしゃ"],["abc","C","Crayfish","ざりがに"],["abc","M","Magazine","ざっし"],["abc","C","Cushion","ざぶとん"],["abc","B","Bicycle","じてんしゃ"],["abc","V","Vending machine","じどうはんばいき"],["abc","P","Pants","ずぼん"],["abc","P","Picture encyclopedia","ずかん"],["abc","H","Hood","ずきん"],["abc","J","Jelly","ぜりー"],["abc","C","Cold","かぜ"],["abc","F","Fern","ぜんまい"],["abc","C","Cleaning cloth","ぞうきん"],["abc","D","Daikon","だいこん"],["abc","D","Dango","だんご"],["abc","D","Dump truck","だんぷかー"],["abc","N","Nosebleed","はなぢ"],["abc","K","Korean pancake","ちぢみ"],["abc","C","Curly noodles","ちぢれめん"],["abc","C","Crescent moon","みかづき"],["abc","T","Tidying up","かたづけ"],["abc","C","Canned food","かんづめ"],["abc","E","Electric train","でんしゃ"],["abc","T","Telephone","でんわ"],["abc","M","Microwave","でんしれんじ"],["abc","D","Drum","どらむ"],["abc","A","Acorn","どんぐり"],["abc","M","Motorcycle","ばいく"],["abc","G","Glass bottle","びん"],["abc","B","Biscuit","びすけっと"],["abc","M","Marble","びーだま"],["abc","P","Pig","ぶた"],["abc","B","Bulldozer","ぶるどーざー"],["abc","B","Bed","べっど"],["abc","L","Lunch box","べんとう"],["abc","B","Belt","べると"],["abc","B","Ball","ぼーる"],["abc","B","Boat","ぼーと"],["abc","B","Bread","ぱん"],["abc","P","Police car","ぱとかー"],["abc","P","Piano","ぴあの"],["abc","G","Green pepper","ぴーまん"],["abc","C","Custard pudding","ぷりん"],["abc","P","Pool","ぷーる"],["abc","P","Present","ぷれぜんと"],["abc","P","Pen","ぺん"],["abc","P","Plastic bottle","ぺっとぼとる"],["abc","M","Mailbox","ぽすと"],["abc","F","French fries","ぽてと"],["abc","P","Popcorn","ぽっぷこーん"],["abc","C","Cabbage","きゃべつ"],["abc","C","Candy","きゃんでぃ"],["abc","C","Camping","きゃんぷ"],["abc","C","Cucumber","きゅうり"],["abc","A","Ambulance","きゅうきゅうしゃ"],["abc","S","School lunch","きゅうしょく"],["abc","D","Dinosaur","きょうりゅう"],["abc","R","Race","きょうそう"],["abc","S","Siblings","きょうだい"],["abc","P","Photo","しゃしん"],["abc","T","Talking","しゃべる"],["abc","B","Bubbles","しゃぼんだま"],["abc","N","Ninja star","しゅりけん"],["abc","S","Shumai","しゅうまい"],["abc","V","Vermilion","しゅいろ"],["abc","S","Sliced bread","しょくぱん"],["abc","F","Fire engine","しょうぼうしゃ"],["abc","S","Soy sauce","しょうゆ"],["abc","R","Rice bowl","ちゃわん"],["abc","C","Chawanmushi","ちゃわんむし"],["abc","B","Brown","ちゃいろ"],["abc","I","Injection","ちゅうしゃ"],["abc","P","Parking lot","ちゅうしゃじょう"],["abc","C","Chocolate","ちょこれーと"],["abc","A","Anglerfish","ちょうちんあんこう"],["abc","K","Konjac","こんにゃく"],["abc","H","Hannya mask","はんにゃ"],["abc","B","Bath","にゅうよく"],["abc","D","Dairy cow","にゅうぎゅう"],["abc","T","Thundercloud","にゅうどうぐも"],["abc","G","Gnocchi","にょっき"],["abc","O","One hundred","ひゃく"],["abc","O","One hundred yen","ひゃくえん"],["abc","H","Hundred-yen shop","ひゃっきん"],["abc","H","Hyuganatsu","ひゅうがなつ"],["abc","L","Leopard","ひょう"],["abc","H","Hail","ひょう（雹）"],["abc","G","Gourd","ひょうたん"],["abc","M","Music","みゅーじっく"],["abc","M","Museum","みゅーじあむ"],["abc","M","Musical","みゅーじかる"],["abc","J","Japanese ginger","みょうが"],["abc","L","Llama","りゃま"],["abc","D","Dragon","りゅう"],["abc","S","Shooting star","りゅうせい"],["abc","D","Drift ice","りゅうひょう"],["abc","T","Travel","りょこう"],["abc","C","Cooking","りょうり"],["abc","B","Both hands","りょうて"],["abc","G","Gallery","ぎゃらりー"],["abc","O","Opposite","ぎゃく"],["abc","B","Backlight","ぎゃっこう"],["abc","B","Beef","ぎゅうにく"],["abc","B","Beef bowl","ぎゅうどん"],["abc","Q","Queue","ぎょうれつ"],["abc","F","Fish sausage","ぎょにくそーせーじ"],["abc","P","Potato","じゃがいも"],["abc","J","Jam","じゃむ"],["abc","F","Faucet","じゃぐち"],["abc","C","Charging","じゅうでん"],["abc","P","Pearl","しんじゅ"],["abc","W","Watering can","じょうろ"],["abc","S","Steam locomotive","じょうききかんしゃ"],["abc","W","Witch","まじょ"],["abc","M","Midnight sun","びゃくや"],["abc","B","Buffet","びゅっふぇ"],["abc","H","Hospital","びょういん"],["abc","C","Computer","こんぴゅーたー"],["abc","D","Dried gourd strips","かんぴょう"],["abc","O","One vote","いっぴょう"],["abc","T","Truck","とらっく"],["abc","T","Toy","おもちゃ"],["abc","P","Pumpkin","かぼちゃ"],["abc","F","Family","ふぁみりー"],["abc","G","Guava","ぐぁば"],["abc","H","Halloween","はろうぃん"],["abc","T","Tissue","てぃっしゅ"],["abc","T","Teacup","てぃーかっぷ"],["abc","F","Ferry","ふぇりー"],["abc","P","Parfait","ぱふぇ"],["abc","C","Chef","しぇふ"],["abc","F","Fork","ふぉーく"],["abc","S","Smartphone","すまーとふぉん"],["abc","W","Wombat","うぉんばっと"],["abc","E","Eight hundred","はっぴゃく"],["abc","T","Tuk-tuk","とぅくとぅく"],["abc","F","Fat macaron","とぅんかろん"],["abc","R","Read a book","ほんをよむ"],["abc","E","Eat an apple","りんごをたべる"],["abc","W","Wash a car","くるまをあらう"],["kana","う","うま","Horse"],["kana","い","いえ","House"],["kana","こ","こおり","Ice"],["kana","い","いんく","Ink"],["kana","く","くらげ","Jellyfish"],["kana","じ","じゃけっと","Jacket"],["kana","た","たこ（凧）","Kite"],["kana","か","かぎ","Key"],["kana","は","はっぱ","Leaf"],["kana","と","とりのす","Nest"],["kana","は","はな（鼻）","Nose"],["kana","じ","じょおう","Queen"],["kana","う","うずら","Quail"],["kana","た","たいよう","Sun"],["kana","ゆ","ゆにこーん","Unicorn"],["kana","う","うえ","Up"],["kana","や","やさい","Vegetable"],["kana","ば","ばいおりん","Violin"],["kana","か","かざん","Volcano"],["kana","く","くじら","Whale"],["kana","う","うでどけい","Watch"],["kana","れ","れんとげん","X-ray"],["kana","も","もっきん","Xylophone"],["kana","よ","よーよー","Yo-yo"],["kana","き","きいろ","Yellow"],["kana","ど","どうぶつえん","Zoo"]];
const presetByName={};
for(const id of ['kana','abc'])presetByName[id]=new Map(Object.values(wordTables[id]).flat().map(item=>[item[0],item]));
for(const [table,key,name,source] of bilingualPresetAliases){
 const list=wordTables[table][key]||(wordTables[table][key]=[]);
 if(list.some(item=>item[0]===name))continue;
 const original=presetByName[table==='kana'?'abc':'kana'].get(source);
 list.push([name,original?.[1]||'📖']);presetByName[table].set(name,list.at(-1));
 if(wordAtlas[source])wordAtlas[name]=wordAtlas[source];
 if(wordImages[source])wordImages[name]=wordImages[source];
 if(revisedPresetImages[source])revisedPresetImages[name]=revisedPresetImages[source];
}
/* Distinct concept illustrations, shared across Japanese and English. */
revisedPresetImages["にく"]=revisedPresetImages["Meat"]="word-art/meat.webp";
revisedPresetImages["ぎゅうにく"]=revisedPresetImages["Beef"]="word-art/beef.webp";
revisedPresetImages["れっしゃ"]=revisedPresetImages["Train"]="word-art/train.webp";
revisedPresetImages["うし"]=revisedPresetImages["Cow"]="word-art/cow.webp";
revisedPresetImages["おれんじ"]=revisedPresetImages["Orange"]="word-art/orange.webp";
revisedPresetImages["みかん"]=revisedPresetImages["Mandarin"]="word-art/mandarin.webp";
revisedPresetImages["ごはん"]=revisedPresetImages["Rice"]="word-art/rice.webp";
revisedPresetImages["ちゃわん"]=revisedPresetImages["Rice bowl"]="word-art/rice-bowl.webp";
wordAtlas['Ice cream']=wordAtlas['あいす'];
wordAtlas['Soft serve']=wordAtlas['そふとくりーむ'];
Object.assign(wordDescriptions,{'ちゃわん':'ごはんを いれる うつわ','にゅうぎゅう':'ぎゅうにゅうを だす うし'});
revisedPresetImages["しゃしん"]=revisedPresetImages["Photo"]="word-art/photo.webp";
Object.assign(wordDescriptions,{'きゃんぷ':'そとで てんとを はって すごす'});
Object.assign(wordDescriptions,{'もり':'きが たくさん はえている ばしょ','れんとげん':'からだの なかの ほねなどを うつす しゃしん','りょこう':'いつもと ちがう ばしょへ でかけること','にゃんこ':'ねこの べつの よびかた','かざん':'ようがんや はいを ふきだす やま'});
revisedPresetImages["りょこう"]=revisedPresetImages["Travel"]="word-art/travel.webp";
revisedPresetImages["うんち"]=revisedPresetImages["Poop"]="word-art/poop.webp";
revisedPresetImages["うえ"]=revisedPresetImages["Up"]="word-art/up.webp";
revisedPresetImages["ゆきだるま"]=revisedPresetImages["Snowman"]="word-art/snowman.webp";
Object.assign(wordDescriptions,{'ゆにこーん':'つのが いっぽん ある そうぞうの うま','ぼーと':'みずの うえを すすむ ちいさな ふね','とりのす':'とりが たまごを うんで ひなを そだてる ばしょ'});
// Additional vocabulary shared between both boards.
for(const [k,j,e,emoji,d] of [
 ['ぱ','ぱんじー','Pansy','🌼','はなびらが ごまいの すみれの なかま'],
 ['ば','ばら','Rose','🌹','えだに とげの ある ものが おおい はな'],
 ['く','くりすますつりー','Christmas tree','🎄','くりすますに かざる き'],
 ['さ','さんすいしゃ','Water sprinkler truck','🚛','みちに みずを まく くるま'],
 ['く','くれーんしゃ','Crane truck','🏗️','おもい ものを つりあげる くるま'],
 ['こ','こううんき','Cultivator','🚜','はたけの つちを たがやす きかい'],
 ['た','たらっぷしゃ','Passenger stairs truck','✈️','ひこうきに のりおりする かいだんの くるま'],
 ['さ','さんたさん','Santa Claus','🎅','くりすますに ぷれぜんとを くばる ひと'],
 ['か','かがみもち','Kagami mochi','🍊','おしょうがつに かざる おもち'],
 ['か','かどまつ','Kadomatsu','🎍','おしょうがつに いえの いりぐちに かざる もの'],
 ['く','くりすますりーす','Christmas wreath','🎀','くりすますに かざる わの かざり'],
 ['ひ','ひつじ','Sheep','🐑','ふわふわの けが ある どうぶつ'],
 ['お','おせちりょうり','Osechi','🍱','おしょうがつに たべる おいわいの りょうり'],
 ['し','しーる','Sticker','✨','うらに のりが ついた かざり'],
 ['ぱ','ぱずる','Puzzle','🧩','ぴーすを はめて えを つくる あそび'],
 ['か','かきごおり','Shaved ice','🍧','こおりを けずって しろっぷを かけた おかし']
]){
 const japanese=wordTables.kana[k]||(wordTables.kana[k]=[]);
 if(!japanese.some(x=>x[0]===j))japanese.push([j,emoji]);
 if(!wordTables.abc[e[0]].some(x=>x[0]===e))wordTables.abc[e[0]].push([e,emoji]);
 if(wordAtlas[j])wordAtlas[e]=wordAtlas[j];
 if(revisedPresetImages[j])revisedPresetImages[e]=revisedPresetImages[j];
 wordDescriptions[j]=d;
}
for(const [category,names] of [
 ['やさいの なかま','なす とまと にんじん ねぎ だいこん きゃべつ きゅうり ぴーまん じゃがいも かぼちゃ みょうが'],
 ['くだものの なかま','いちご すいか なし みかん めろん もも りんご れもん ばなな ぶどう ひゅうがなつ ぐれーぷふるーつ'],
 ['どうぶつの なかま','いぬ うさぎ うし きりん きつね くま こあら さる しろくま しまうま たぬき とら ねこ ねずみ もぐら やぎ らいおん りす ごりら ぞう ぶた ぱんだ'],
 ['とりの なかま','すずめ つる ふくろう がちょう ぺんぎん うずら'],
 ['むしの なかま','あり けむし せみ ちょうちょ てんとうむし はち'],
 ['うみの いきもの','えび かに まんぼう くらげ くじら ちょうちんあんこう'],
 ['のりものの なかま','くるま じどうしゃ しんかんせん ひこうき ふね へりこぷたー よっと れっしゃ でんしゃ ばす ばいく じてんしゃ とらっく'],
 ['たべものの なかま','おにぎり けーき ちーず ほっとけーき らーめん だんご どーなつ びすけっと ぱん ぴざ ぷりん しょくぱん']
])for(const name of names.split(' '))wordDescriptions[name]??=category;
Object.assign(wordDescriptions,{'ひまわり':'なつに さく はな','ぎゅうにく':'うしの にく','ひよこ':'にわとりの ひな','なす':'やさいの なかま','たこ':'うみに すむ あしが 8ほんの いきもの','たこ（凧）':'いとを つけて そらに あげる おもちゃ','はな':'しょくぶつに さく はな','はな（鼻）':'においを かぐ ところ'});
for(const [j,e,file] of [
 ['ぱんじー','Pansy','pansy-flat'],['ばら','Rose','rose-flat'],
 ['しーる','Sticker','sticker'],['ぱずる','Puzzle','puzzle-fit'],['かきごおり','Shaved ice','shaved-ice-fluffy'],
 ['かどまつ','Kadomatsu','kadomatsu-card'],['くりすますりーす','Christmas wreath','christmas-wreath-card'],
 ['くりすますつりー','Christmas tree','christmas-tree'],['さんすいしゃ','Water sprinkler truck','sprinkler-truck'],['こううんき','Cultivator','cultivator'],['たらっぷしゃ','Passenger stairs truck','stairs-truck'],['さんたさん','Santa Claus','santa'],['かがみもち','Kagami mochi','mochi'],['ひつじ','Sheep','sheep'],['おせちりょうり','Osechi','osechi']
]) revisedPresetImages[j]=revisedPresetImages[e]='./word-art/'+file+'.webp';
// Short explanations for existing cards, preserving more specific descriptions.
for(const [name,description] of Object.entries({"あいす": "つめたくて あまい おかし", "いす": "すわる ための もの", "いえ": "ひとが くらす たてもの", "いんく": "もじや えを かく いろの ついた えき", "うみ": "しおからい みずが ひろがる ところ", "うんち": "たべものを しょうかした あとに でる もの", "うま": "はしるのが はやい どうぶつ", "うえ": "たかい ほう", "うでどけい": "うでに つける とけい", "えんぴつ": "もじや えを かく どうぐ", "えほん": "えが たくさん ある ほん", "おかし": "おやつに たべる もの", "かさ": "あめに ぬれないように さす もの", "かめ": "こうらが ある いきもの", "かぎ": "とびらを あけたり しめたりする どうぐ", "きのこ": "かさのような かたちの きんの なかま", "きいろ": "ばななのような いろ", "くつ": "あしに はく もの", "こっぷ": "のみものを いれる うつわ", "こおり": "みずが こおった もの", "さかな": "ひれで およぎ、えらで いきを する いきもの", "さくら": "はるに さく はな", "すぷーん": "たべものを すくう どうぐ", "せんべい": "おこめなどで つくる おかし", "せっけん": "てや からだを あらう もの", "そら": "あたまの うえに ひろがる ところ", "そふとくりーむ": "やわらかい つめたい あいす", "そり": "ゆきの うえを すべる のりもの", "たまご": "とりや さかななどが うみ、なかで こどもが そだつ もの", "たいよう": "ちきゅうを てらす ほし", "ちゅーりっぷ": "はるに さく はな", "つき": "ちきゅうの まわりを まわる いわの かたまり", "つみき": "つんで あそぶ おもちゃ", "てぶくろ": "てに つける もの", "て": "ものを つかむ からだの いちぶ", "とけい": "じかんを しらせる どうぐ", "なみ": "みずの ひょうめんの うごき", "にじ": "あめのあとなどに そらに でる いろの はし", "にく": "どうぶつの からだの たべられる ぶぶん", "ぬいぐるみ": "ぬので できた にんぎょう", "ぬりえ": "えに いろを ぬる あそび", "のり": "うみに そだつ かいそうの なかま", "のこぎり": "きを きる どうぐ", "のーと": "もじや えを かく ほん", "はさみ": "かみなどを きる どうぐ", "はっぱ": "しょくぶつの いちぶ", "ふうせん": "くうきを いれて ふくらませる おもちゃ", "へび": "あしが ない ながい いきもの", "へるめっと": "あたまを まもる ぼうし", "ほし": "うちゅうに ある ひかりを だす もの", "ほうき": "ごみを はきあつめる どうぐ", "まめ": "だいずや あずきなどの たね", "まくら": "ねるときに あたまを のせる もの", "みず": "のんだり あらったりする えきたい", "みみ": "おとを きく ところ", "むし": "ちいさな いきものの なかま", "むらさき": "ぶどうのような いろ", "めがね": "ものを みやすくする どうぐ", "め": "ものを みる ところ", "もっきん": "きを たたいて おとを だす がっき", "やま": "じめんが たかく もりあがった ところ", "やきいも": "さつまいもを やいた たべもの", "やさい": "はたけなどで そだつ たべもの", "ゆきだるま": "ゆきで つくる にんぎょう", "ゆび": "てや あしの さきに ある ところ", "ゆびわ": "ゆびに つける かざり", "よる": "そらが くらくなる じかん", "よーぐると": "ぎゅうにゅうなどから つくる たべもの", "よーよー": "ひもで まわして あそぶ おもちゃ", "らっぱ": "ふいて おとを だす がっき", "りぼん": "かみや ふくなどに つける かざり", "れいぞうこ": "たべものや のみものを ひやす きかい", "ろけっと": "うちゅうへ とぶ のりもの", "ろぼっと": "ひとの かわりに うごく きかい", "わに": "おおきな くちと はを もつ いきもの", "わたあめ": "さとうで つくる ふわふわの おかし", "がいこつ": "からだの ほね", "ぎたー": "げんを はじいて おとを だす がっき", "ぎゅうにゅう": "うしの おちち", "ぎょうざ": "かわで にくや やさいを つつんだ りょうり", "ぐみ": "もちもちした あまい おかし", "ぐらたん": "そーすや ちーずを のせて やく りょうり", "げーむ": "るーるに したがって あそぶ あそび", "げんかん": "いえに はいる ところ", "げっぷ": "おなかの くうきが くちから でること", "ごはん": "おこめを たいた たべもの", "ざりがに": "はさみを もつ みずの いきもの", "ざっし": "いろいろな きじや しゃしんが ある ほん", "じどうはんばいき": "おかねを いれて ものを かう きかい", "じゃけっと": "うわに はおる ふく", "じょおう": "くにを おさめる おんなの ひと", "ずぼん": "あしに はく ふく", "ずかん": "いきものなどを しらべる ほん", "ぜりー": "ぷるぷるした おかし", "かぜ": "せきや はなみずが でる びょうき", "ぞうきん": "ゆかなどを ふく ぬの", "みかづき": "ほそく まがって みえる つき", "かたづけ": "ものを もとの ばしょに もどすこと", "かんづめ": "たべものを かんに つめた もの", "でんわ": "はなれた ひとと はなす どうぐ", "でんしれんじ": "たべものを あたためる きかい", "どらむ": "たたいて おとを だす がっき", "どうぶつえん": "いろいろな どうぶつに あえる ところ", "ばいおりん": "ゆみで げんを こすって おとを だす がっき", "びん": "がらすで できた いれもの", "べっど": "ねる ための かぐ", "べんとう": "もちあるける ごはん", "ぼーる": "ころがしたり なげたりする まるい もの", "ぼうし": "あたまに かぶる もの", "ぱとかー": "けいさつの くるま", "ぴあの": "けんばんを おして おとを だす がっき", "ぷーる": "およいで あそぶ ところ", "ぷれぜんと": "ひとに あげる おくりもの", "ぺん": "もじや えを かく どうぐ", "ぺっとぼとる": "のみものを いれる ぷらすちっくの びん", "ぽすと": "てがみを いれる ところ", "ぽてと": "じゃがいもを あげた たべもの", "ぽっぷこーん": "とうもろこしを はじけさせた おかし", "きゃんでぃ": "さとうで つくる あまい おかし", "きゅうきゅうしゃ": "けがや びょうきの ひとを はこぶ くるま", "きゅうしょく": "がっこうなどで たべる ごはん", "きょうりゅう": "おおむかしに さかえた はちゅうるいの なかま", "しゃしん": "かめらで とった え", "しゃべる": "ことばで はなすこと", "しゃぼんだま": "せっけんの みずで つくる あわ", "しゅうまい": "にくなどを かわで つつんで むす りょうり", "しょうぼうしゃ": "ひを けす くるま", "しょうゆ": "りょうりに つかう ちゃいろの ちょうみりょう", "ちゃわんむし": "たまごと だしを まぜて むす りょうり", "ちゃいろ": "きの みきのような いろ", "ちゅうしゃ": "はりで くすりを いれること", "ちょこれーと": "かかおから つくる おかし", "こんにゃく": "こんにゃくいもから つくる たべもの", "ひゃく": "10が 10こ あつまった かず", "みゅーじっく": "おんがくのこと", "りょうり": "たべものを つくること。または つくった たべもの", "りょうて": "みぎてと ひだりて", "ぎゅうどん": "ごはんに ぎゅうにくを のせた りょうり", "ぎょうれつ": "ひとなどが ならんでいること", "じゃむ": "くだものなどを さとうで にた もの", "じゃぐち": "みずを だしたり とめたりする ところ", "じゅーす": "くだものなどから つくる のみもの", "じょうろ": "はななどに みずを あげる どうぐ", "まじょ": "まほうを つかう おはなしの ひと", "びょういん": "びょうきや けがを なおす ところ", "こんぴゅーたー": "いろいろな じょうほうを あつかう きかい", "おもちゃ": "あそぶ ための もの", "ふぁみりー": "かぞくのこと", "ふぁすなー": "ふくや かばんを あけしめする どうぐ", "てぃっしゅ": "はななどを ふく やわらかい かみ", "てぃーかっぷ": "おちゃを のむ うつわ", "しぇふ": "りょうりを つくる しごとの ひと", "ふぉーく": "たべものを さして たべる どうぐ", "すまーとふぉん": "でんわや しゃしんなどが つかえる きかい"}))wordDescriptions[name]??=description;
// Shared picture cards for number blocks, bread and Japanese rice dishes.
for(const [k,j,e,file,desc] of [
 ['す','すなば','Sandbox','sandbox','すなを ほったり やまを つくったりして あそぶ ばしょ'],
 ['じ','じしゃく','Magnet','magnet','てつを ひきつける もの'],
 ['ば','ばくだん','Bomb','bomb','ばくはつして おおきな おとが する もの'],
 ['ど','どせい','Saturn','saturn','おおきな わの ある わくせい'],
 ['と','とらんぽりん','Trampoline','trampoline','うえに のって とびはねる どうぐ'],
 ['す','すぽーつかー','Sports car','sports-car','はやく はしれる くるま'],
 ['も','もんすたーとらっく','Monster truck','monster-truck','とても おおきな たいやの とらっく'],
 ['ちょ','ちょこれーとけーき','Chocolate cake','chocolate-cake','ちょこれーとを つかった けーき'],
 ['ぶ','ぶろーち','Brooch','brooch','ふくの むねに つける かざり'],
 ['あ','あんぱん','Red bean bun','anpan','あんこを つつんだ ぱん'],
 ['しょ','しょくぱん','Sliced bread',null,'かたに いれて やく、おおきな ぱん'],
 ['か','かれーぱん','Curry bread','curry-bread','かれーが はいった ぱん'],
 ['め','めろんぱん','Melon bread','melon-bread','くっきーの きじを のせた ぱん'],
 ['く','くりーむぱん','Cream bun','cream-bun','かすたーどくりーむが はいった ぱん'],
 ['ろ','ろーるぱん','Bread roll','bread-roll','きじを くるっと まいた ぱん'],
 ['ば','ばたー','Butter',null,'ぎゅうにゅうの あぶらから つくる たべもの'],
 ['か','かれーらいす','Curry rice','curry-rice-bold','ごはんに かれーを かけた りょうり'],
 ['か','かつどん','Katsudon','katsudon','ごはんに とんかつと たまごを のせた りょうり'],
 ['か','かまめし','Kamameshi','kamameshi','かまで おこめと ぐを いっしょに たいた りょうり'],
 ['て','てんどん','Tendon','tendon','ごはんに てんぷらを のせた りょうり']
]){
 const fallback=['magnet','bomb','saturn','trampoline','sandbox','sports-car','monster-truck','chocolate-cake','brooch'].includes(file)?'':'🍞';
 if(!wordTables.kana[k].some(x=>x[0]===j))wordTables.kana[k].push([j,fallback]);
 if(!wordTables.abc[e[0]].some(x=>x[0]===e))wordTables.abc[e[0]].push([e,fallback]);
 if(file)revisedPresetImages[j]=revisedPresetImages[e]='./word-art/'+file+'.webp';
 else if(wordAtlas[j])wordAtlas[e]=wordAtlas[j];
 wordDescriptions[j]=desc;
}
// Only named concepts with a short definition belong in the kana table.
// All variants remain available in StickerArt for the sticker games.
const seasonalArt=new Map();
for(const [name,description] of Object.entries({
 'おばけ':'おはなしに でてくる ふしぎな もの',
 'こうもり':'つばさで そらを とぶ ほにゅうるい',
 'みいら':'からだに ほうたいを ぐるぐる まいた もんすたー',
 'となかい':'さむい ところに すむ しかの なかま',
 'くりすますのくつした':'ぷれぜんとを いれてもらう くつした',
 'べる':'ゆらすと おとが なる すず',
 'はごいた':'はねつきで はねを うつ いた',
 'だるま':'たおしても おきあがる にんぎょう',
 'こま':'くるくる まわして あそぶ おもちゃ',
 'しめかざり':'おしょうがつに かみさまを むかえる かざり',
 'さんかくぼうし':'さきが とがった ぼうし',
 'くらっかー':'ひもを ひくと ぱんと なる おいわいの どうぐ',
 'ふくまめ':'せつぶんの まめまきに つかう だいず',
 'えほうまき':'せつぶんに たべる まきずし',
 'おに':'むかしばなしに でてくる つのの ある ばけもの',
 'ひいらぎいわし':'おにを よける ひいらぎと いわしの あたま',
 'おだいりさま':'ひなだんの いちばん うえに ならぶ ふたり',
 'おひなさま':'ひなまつりに かざる にんぎょう',
 'ぼんぼり':'かみや ぬので おおった あかり',
 'ひしもち':'ひしがたに きった ひなまつりの おもち',
 'かぶと':'むかしの ぶしが あたまを まもる どうぐ',
 'かしわもち':'かしわの はで つつんだ おもち',
 'ちまき':'もちごめなどを ささの はで つつんだ たべもの',
 'きんたろう':'むかしばなしに でてくる ちからもちの おとこのこ',
 'ささかざり':'たんざくなどを つけた たなばたの ささ',
 'たんざく':'たなばたに ねがいごとを かく ほそながい かみ',
 'おりひめ':'たなばたの おはなしで ぬのを おる ひと',
 'ひこぼし':'たなばたの おはなしで うしの せわを する ひと',
 'ちょうちん':'たけなどの ほねに かみを はった あかり',
 'きんぎょすくい':'ぽいで きんぎょを すくう あそび',
 'りんごあめ':'りんごを あめで つつんだ おかし',
 'うきわ':'みずに うかぶ わの かたちの どうぐ',
 'ぱらそる':'ひざしを よける かさ',
 'びーちぼーる':'くうきを いれて あそぶ かるい ぼーる',
 'しゅのーける':'みずに かおを つけて いきを する くだ',
 'すきー':'ながい いたを はいて ゆきの うえを すべる すぽーつ',
 'ゆきかきすこっぷ':'ゆきを すくって どける どうぐ',
 'かまくら':'ゆきを かためて つくる ちいさな いえ',
 'すのーぶーつ':'ゆきの うえを あるく あたたかい くつ',
 'もみじ':'あきに はが あかく なる かえでの なかま',
 'いちょう':'おうぎの かたちの はを つける き',
 'かしわのは':'かしわもちを つつむ きの は',
 'かぼちゃらんたん':'かぼちゃに かおを ほって つくる あかり',
 'わかざり':'かみの わを つないだ かざり',
 'ふきながし':'ほそながい かみや ぬのが かぜに なびく かざり',
 'やたい':'おまつりなどに ならぶ ちいさな おみせ',
 'うちわ':'あおいで かぜを おこす どうぐ',
 'げた':'はなおに ゆびを はさんで はく きの はきもの',
 'はっぴ':'おまつりなどで はおる みじかい うわぎ'
})){
 const initial=/^[ぁ-ゖ][ゃゅょ]/.test(name)?name.slice(0,2):name[0];
 const group=wordTables.kana[initial];
 if(!group||Object.values(wordTables.kana).some(g=>g.some(row=>row[0]===name)))continue;
 if(!wordAtlas[name]&&!revisedPresetImages[name]){
  const item=window.StickerArt?.[name];
  if(!item)continue;
  wordAtlas[name]=[0,item.cell];seasonalArt.set(name,item.atlasAsset);
 }
 group.push([name,'']);wordDescriptions[name]=description;
}
function sheetURL(word,tile){
 return seasonalArt.get(word)||'./word-art/words-'+String(tile[0]).padStart(2,'0')+'.webp?v=2';
}
const wordExpanded={kana:false,abc:false};
function setWordExpanded(id,on){wordExpanded[id]=on;$(id).classList.toggle('word-expanded',on);renderWordCards(id)}
/* Custom word cards: one shared local database for both alphabets. */
let customWords=[],wordDbPromise=null,wordEditKey=null,wordBusy=false;
const wordDrawHistory=new Map();
let kanaGuideExample=false,kanaGuideRestoringCards=false;
function customWordName(raw){
 if(typeof raw!=='string')throw Error('name は文字列にしてください');
 const name=raw.normalize('NFKC').trim().replace(/ +/g,' ');
 if(!name||Array.from(name).length>60||!(/^[ぁ-ゖァ-ヶー]+$/u.test(name)||/^[A-Za-z][A-Za-z '\-]*$/.test(name)))throw Error('単語はひらがな・カタカナ、または英字で入力してください');
 return name;
}
function customWordKey(name){return toHira(name).toLowerCase()}
function customWordMatch(record,id,key){
 const name=customWordKey(record.name);
 if(id==='abc')return /^[a-z]/.test(name)&&name.startsWith(key.toLowerCase());
 if(!/^[ぁ-ゖー]/u.test(name))return false;
 return name.startsWith(key)&&!(key.length===1&&/^[ぁ-ゖ]$/.test(key)&&/[ゃゅょ]/.test(name.charAt(1)));
}
function wordItems(id,key,draw=true){
 if(!key||key==='゛'||key==='゜')return [];
 const base=wordTables[id][key]||[],pool=[...base];
 // The guided example always has the original picture and never shuffles or edits personal cards.
 if(id==='kana'&&kanaGuideExample)return key==='い'
  ?[...pool.filter(card=>card[0]==='いぬ'),...pool.filter(card=>card[0]!=='いぬ')]:pool;
 if(id==='kana'&&['ゃ','ゅ','ょ','ー','ん'].includes(key)){
  for(const entries of Object.values(wordTables.kana))for(const item of entries)if(wordLabel(item[0]).includes(key)&&!pool.some(a=>a[0]===item[0]))pool.push(item);
 }
 const custom=customWords.filter(r=>customWordMatch(r,id,key)).map(r=>[r.name,'',r.value]);
 // Preset and custom cards remain separate.
 const all=[...pool,...custom];
 if(!draw||all.length<2)return all;
 const pick=all.slice();
 for(let i=pick.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pick[i],pick[j]]=[pick[j],pick[i]]}
 const token=id+':'+key,signature=a=>JSON.stringify(a.map(r=>[r[0],!!r[2]]));
 if(signature(pick)===wordDrawHistory.get(token))pick.push(pick.shift());
 wordDrawHistory.set(token,signature(pick));return pick;
}
function openWordDb(){
 if(!wordDbPromise)wordDbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('asobi-custom-word-cards',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('cards'))req.result.createObjectStore('cards',{keyPath:'key'})};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('保存を開けません'));
 }).catch(err=>{wordDbPromise=null;throw err});
 return wordDbPromise;
}
async function getWordRecords(){
 const db=await openWordDb();return new Promise((resolve,reject)=>{
  const req=db.transaction('cards','readonly').objectStore('cards').getAll();
  req.onsuccess=()=>resolve(req.result.filter(r=>{try{return r.key===customWordKey(customWordName(r.name))&&AsobiSecurity.storedImage(r.value)}catch{return false}}));
  req.onerror=()=>reject(req.error);
 });
}
async function saveWordRecords(records,remove=[]){
 const db=await openWordDb();return new Promise((resolve,reject)=>{
  const tx=db.transaction('cards','readwrite'),store=tx.objectStore('cards');
  for(const k of remove)store.delete(k);for(const r of records)store.put(r);
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('保存できません'));tx.onerror=()=>reject(tx.error||Error('保存できません'));
 });
}
function setCustomCardImage(img,value){
 img.decoding='async';img.loading='lazy';
 // Older records can have white margins. Only process a card once it enters view.
 img.onload=()=>{
  img.onload=null;
  AsobiWordCardArt.transparentBackground(value).then(v=>{if(img.isConnected&&v!==value&&img.src===value)img.src=v});
 };
 img.src=value;
}
async function wordImageFromFile(file){return AsobiWordCardArt.transparentBackground(await AsobiSecurity.resize(file,256))}

async function wordImageFromData(value){
 if(!AsobiSecurity.storedImage(value)||value.length>8*1024*1024)throw Error('value は8MB以下の画像データURLにしてください');
 const parts=value.split(','),mime=parts[0].slice(5,-7),raw=atob(parts[1]),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return wordImageFromFile(new File([bytes],'word-image',{type:mime}));
}
async function refreshCustomWords(){
 customWords=AsobiMedia.sorted(await getWordRecords());if($('wordManager').open)renderCustomWordList();
 if(wordMode.kana)renderWordCards('kana');if(wordMode.abc)renderWordCards('abc');
}
function wordManagerStatus(message){$('wordManagerStatus').textContent=message}
function resetWordForm(){wordEditKey=null;$('wordCustomName').value='';$('wordCustomImage').value='';$('wordCustomSave').textContent='登録';$('wordCustomCancel').hidden=true}
function renderCustomWordList(){
 const list=$('wordCustomList');list.replaceChildren();
 $('wordCustomCount').textContent=customWords.length+' 枚';
 for(const record of customWords){
  const row=document.createElement('div');row.className='word-custom-row';
  const im=document.createElement('img');im.loading='lazy';im.decoding='async';im.alt='';im.src=record.value;row.append(im);
  const label=document.createElement('span');label.textContent=record.name;row.append(label);
  const edit=document.createElement('button');edit.type='button';edit.textContent='編集';edit.onclick=()=>{wordEditKey=record.key;$('wordCustomName').value=record.name;$('wordCustomImage').value='';$('wordCustomSave').textContent='保存';$('wordCustomCancel').hidden=false;$('wordCustomName').focus()};row.append(edit);
  const del=document.createElement('button');del.type='button';del.textContent='削除';del.onclick=()=>wordManagerRun(async()=>{if(!await AsobiMedia.confirmRemove(record))return;await saveWordRecords([],[record.key]);if(wordEditKey===record.key)resetWordForm();await refreshCustomWords();wordManagerStatus('削除しました')});row.append(del);list.append(row);
 }
}
async function wordManagerRun(fn){
 if(wordBusy)return;wordBusy=true;
 try{await fn()}catch(err){wordManagerStatus(err?.message||'処理に失敗しました')}finally{wordBusy=false}
}
function openWordManager(){resetWordForm();wordManagerStatus('');$('wordManager').showModal();wordManagerRun(refreshCustomWords)}
function initWordManager(){
 AsobiMedia.install($('wordManager').querySelector('.word-manager-form'),'word',()=>customWords,async changes=>{
  if(changes.remove){
   await saveWordRecords([],changes.remove.map(r=>r.key));resetWordForm();
  }else await AsobiMedia.commit(await openWordDb(),'cards',changes);
  await refreshCustomWords();
 });
 $('wordCustomImage').multiple=true;
 $('wordCustomImage').onchange=()=>wordManagerRun(async()=>{
  const input=$('wordCustomImage'),files=Array.from(input.files);
  if(files.length<=1)return;
  input.value='';
  if(wordEditKey)throw Error('編集中は1枚ずつ選んでください。');
  const rows=await AsobiMedia.prepare(files,async file=>{
   let name='';
   try{name=customWordName(file.name.replace(/\.[^.]+$/,''))}catch{}
   return {name,value:await wordImageFromFile(file)};
  });
  const selected=await AsobiMedia.preview(rows,customWords,{named:true,validateName:customWordName,caption:'名前はかなか英字で入力してください。'});
  if(!selected.length)return;
  const used=new Set(customWords.map(r=>r.key));
  for(const row of selected){
   row.key=customWordKey(row.name);
   if(used.has(row.key))throw Error('同じ名前が登録済みです。名前を変えてもう一度お試しください。');
   used.add(row.key);
  }
  if(used.size>2000)throw Error('登録上限は2000枚です。');
  await saveWordRecords(selected);resetWordForm();await refreshCustomWords();wordManagerStatus(selected.length+'枚を登録しました。');
 });

 $('wordCopy').onclick=async()=>{
  const text=$('wordPrompt');
  try{await navigator.clipboard.writeText(text.value);$('wordCopied').textContent='コピーしました'}
  catch{text.focus();text.select();$('wordCopied').textContent='依頼文を選択しました。長押ししてコピーしてください。'}
 };
 for(const id of ['kanaWordManage','abcWordManage']){
  const b=$(id);
  b.textContent='⚙ えカード（ながおし）';
  b.setAttribute('aria-label','えカードの とうろく（1びょう ながおし）');
  bindHold(b,1000,openWordManager);
 }
 $('wordManager').addEventListener('close',()=>{resetWordForm();$('wordCustomList').replaceChildren()});
 $('wordManagerClose').onclick=()=>$('wordManager').close();
 $('wordCustomCancel').onclick=resetWordForm;
 $('wordCustomSave').onclick=()=>wordManagerRun(async()=>{
  const name=customWordName($('wordCustomName').value),key=customWordKey(name),file=$('wordCustomImage').files[0];
  const prior=customWords.find(r=>r.key===wordEditKey);
  if(!file&&!prior)throw Error('画像を選んでください');
  const existing=customWords.find(r=>r.key===key);
  if(customWords.length>=2000&&!prior&&!existing)throw Error('登録上限は2000枚です');
  const value=file?await wordImageFromFile(file):prior.value;
  if(file&&customWords.some(r=>r!==prior&&r.value===value)){wordManagerStatus('重複 1枚を除外しました。');return}
  await saveWordRecords([{key,name,value,rank:prior?.rank??existing?.rank}],prior&&prior.key!==key?[prior.key]:[]);
  resetWordForm();await refreshCustomWords();wordManagerStatus('保存しました');
 });
 $('wordImport').onchange=()=>wordManagerRun(async()=>{
  const file=$('wordImport').files[0];$('wordImport').value='';if(!file)return;
  if(file.size>64*1024*1024)throw Error('JSONの上限は約67MBです');
  const records=JSON.parse(await file.text());if(!Array.isArray(records)||!records.length||records.length>2000)throw Error('name と value の配列（1〜2000件）を指定してください');
  const staged=new Map();for(let i=0;i<records.length;i++){
   const r=records[i];if(!r||typeof r!=='object'||Array.isArray(r))throw Error((i+1)+'件目の形式が違います');
   const name=customWordName(r.name),key=customWordKey(name);wordManagerStatus('画像を確認中 '+(i+1)+'/'+records.length);
   // Last occurrence wins.
   staged.set(key,{key,name,value:await wordImageFromData(r.value)});
  }
  const selected=await AsobiMedia.preview([...staged.values()],customWords,{caption:'同じ名前は更新されます。'});
  if(!selected.length)return;
  const existing=new Map(customWords.map(r=>[r.key,r]));
  const overlap=selected.filter(r=>existing.has(r.key)).length;
  for(const row of selected)row.rank=existing.get(row.key)?.rank;
  if(customWords.length+selected.length-overlap>2000)throw Error('登録上限は2000枚です');
  await saveWordRecords(selected);await refreshCustomWords();wordManagerStatus(selected.length+'枚を登録しました'+(overlap?'（更新 '+overlap+'枚）':'')+
   (records.length!==staged.size?'。同じ名前のカードは最後の画像を使用しました。':''));
 });
 $('wordExport').onclick=()=>wordManagerRun(async()=>{
  const records=await getWordRecords(),blob=new Blob([JSON.stringify(records.map(({name,value})=>({name,value})),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='asobi-custom-word-cards.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);wordManagerStatus(records.length+'枚を書き出しました');
 });
 refreshCustomWords().catch(()=>{});
}

const wordHomographHints=new Map([
 ['ひょう',['豹','どうぶつ']],['ひょう（雹）',['雹','こおり']],
 ['たこ',['蛸','いきもの']],['たこ（凧）',['凧','おもちゃ']],
 ['はな',['花','しょくぶつ']],['はな（鼻）',['鼻','からだ']]
]);
function wordLabel(w){return w.replace(/（(?:雹|鼻|凧)）$/,'')}
function wordDisplay(id,w){w=wordLabel(w);return id==='kana'?kanaValue(w):abcLower?w.toLowerCase():w;}
const wordColorSwatches=Object.freeze({'むらさき':'#8a59ad','Purple':'#8a59ad','ちゃいろ':'#8e523a','Brown':'#8e523a','しゅいろ':'#ed5837','Vermilion':'#ed5837','きいろ':'#ffe23c','Yellow':'#ffe23c'});
let openCardPractice=null,startKanaGuideActivity=null;
function renderWordCards(id){
 if(id==='kana'&&kanaGuideRestoringCards)return;
 const panel=$(id+'Words');panel.hidden=!wordMode[id];panel.replaceChildren();if(!wordMode[id])return;
 const key=wordChoice[id];const heading=document.createElement('div');heading.className='word-heading';heading.textContent=wordDisplay(id,key)+' の ことば';panel.append(heading);const sound=document.createElement('button');sound.type='button';sound.className='word-sound';sound.textContent=speakEnabled?'🔊':'🔇';sound.setAttribute('aria-label','おと');sound.onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled&&'speechSynthesis'in window){speechQueueToken++;speechSynthesis.cancel()}sound.textContent=speakEnabled?'🔊':'🔇'};heading.append(sound);
 const cards=document.createElement('div');cards.className='word-cards';panel.append(cards);
 const items=wordItems(id,key,!wordExpanded[id]);
 cards.classList.add('word-cards-scroll');cards.setAttribute('aria-label',wordExpanded[id]?'たてに スクロール':'よこに スクロール');
 const expand=document.createElement('button');expand.type='button';expand.className='word-expand';expand.textContent=wordExpanded[id]?'↖':'↘';expand.setAttribute('aria-label',wordExpanded[id]?'もじの ひょうに もどる':'えカード いちらん');expand.onclick=()=>setWordExpanded(id,!wordExpanded[id]);panel.append(expand);
 if(!items.length){const note=document.createElement('p');note.textContent='このもじの えカードは まだないよ';cards.append(note);return;}
 for(const [word,emoji,custom] of items){const group=document.createElement('div');group.className='word-card-group';const card=document.createElement('button');card.type='button';card.className='word-card';const img=wordImages[word],tile=wordAtlas[word],color=wordColorSwatches[word];if(!custom&&color){const frame=document.createElement('span');frame.className='word-picture';frame.setAttribute('aria-hidden','true');const swatch=document.createElement('span');swatch.style.cssText='display:block;width:78%;aspect-ratio:1;border-radius:18%;box-sizing:border-box;border:2px solid #54382d;background:'+color;frame.append(swatch);card.append(frame)}else if(custom||revisedPresetImages[word]){const picture=document.createElement('img');if(custom)setCustomCardImage(picture,custom);else picture.src=revisedPresetImages[word];picture.decoding='async';picture.alt='';picture.onerror=()=>{picture.replaceWith(document.createTextNode(emoji||'📖'))};card.append(picture)}else if(tile){const frame=document.createElement('span');frame.className='word-art';frame.setAttribute('aria-hidden','true');const picture=document.createElement('img');picture.decoding='async';picture.src=sheetURL(word,tile);picture.alt='';picture.style.left=-(tile[1]%4)*100+'%';picture.style.top=-Math.floor(tile[1]/4)*100+'%';picture.onerror=()=>{frame.replaceChildren();frame.className='word-picture';frame.textContent=emoji||'📖'};frame.append(picture);card.append(frame)}else if(img){const picture=document.createElement('img');picture.src='./'+img;picture.alt='';card.append(picture)}else{const picture=document.createElement('span');picture.className='word-picture';picture.textContent=emoji||'📖';picture.setAttribute('aria-hidden','true');card.append(picture)}
 const label=document.createElement('span');label.className='word-label';const shown=wordDisplay(id,word),needle=wordDisplay(id,key);const at=shown.toLowerCase().indexOf(needle.toLowerCase());if(at>=0){label.append(document.createTextNode(shown.slice(0,at)));const mark=document.createElement('strong');mark.textContent=shown.slice(at,at+needle.length);label.append(mark,document.createTextNode(shown.slice(at+needle.length)))}else label.textContent=shown;
 const hint=id==='kana'&&!custom?wordHomographHints.get(word):undefined;
 if(hint){
  const badge=document.createElement('small');badge.className='word-homograph';badge.textContent='（'+hint[0]+'）';
  badge.setAttribute('aria-hidden','true');label.append(badge);
  card.setAttribute('aria-label',shown+'、'+hint[1]);
 }
 card.append(label);card.onclick=()=>id==='kana'?say(kanaValue(wordLabel(word))):abcSpeak(word);group.append(card);const detail=id==='kana'&&!custom&&wordDescriptions[word];if(detail){const explain=document.createElement('button');explain.type='button';explain.className='word-explain';explain.textContent=detail;explain.onclick=()=>say(detail);group.append(explain)}{const practice=document.createElement('button');practice.type='button';practice.className='word-practice';practice.textContent='✏️';practice.title='れんしゅう';practice.setAttribute('aria-label',wordDisplay(id,word)+' を れんしゅう');practice.onclick=()=>openCardPractice?.(id,word,custom??null);group.append(practice)}cards.append(group)}
}
function chooseWord(id,key){wordChoice[id]=key;renderWordCards(id);if(id==='kana')say(kanaValue(key));else abcSpeakLetters(key);document.querySelectorAll('#'+id+'Grid button').forEach(b=>b.classList.toggle('word-selected',b.dataset.wordKey===key));}
function setWordMode(id,on){if(id==='kana'&&kanaRecording)return;wordMode[id]=on;wordExpanded[id]=false;$(id).classList.remove('word-expanded');const screenEl=$(id);screenEl.classList.toggle('word-mode',on);const toggle=$(id+'WordToggle');toggle.textContent=on?'もじあそび':'ことばあそび';toggle.setAttribute('aria-pressed',String(on));if(on)$(id+'DictationWrap').hidden=true;id==='kana'?renderKana():renderABC();}

/* Kana board: units preserve compound sounds as single deletable keys. */
const basicRows=['あかさたなはまやらわ','いきしちにひみーりを','うくすつぬふむゆる゛','えけせてねへめ　れ゜','おこそとのほもよろん'];
const voicedRows=['がざだばぱ','ぎじぢびぴ','ぐずづぶぷ','げぜでべぺ','ごぞどぼぽ'];
const combos=['きゃ','きゅ','きょ','しゃ','しゅ','しょ','ちゃ','ちゅ','ちょ','にゃ','にゅ','にょ','ひゃ','ひゅ','ひょ','みゃ','みゅ','みょ','りゃ','りゅ','りょ','ぎゃ','ぎゅ','ぎょ','じゃ','じゅ','じょ','びゃ','びゅ','びょ','ぴゃ','ぴゅ','ぴょ','ぢゃ','ぢゅ','ぢょ'];
let kanaTab='basic',katakana=false,kanaHiraHint=true,kanaUnits=[],kanaRecording=false,recognition=null;
const toKata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));const toHira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
function kanaValue(s){return katakana?toKata(s):toHira(s)}
function kanaString(){return kanaUnits.map(kanaValue).join('')}
const kanaVoicedMap={'か':'が','き':'ぎ','く':'ぐ','け':'げ','こ':'ご','さ':'ざ','し':'じ','す':'ず','せ':'ぜ','そ':'ぞ','た':'だ','ち':'ぢ','つ':'づ','て':'で','と':'ど','は':'ば','ひ':'び','ふ':'ぶ','へ':'べ','ほ':'ぼ'};
const kanaSemiMap={'は':'ぱ','ひ':'ぴ','ふ':'ぷ','へ':'ぺ','ほ':'ぽ'};
const kanaUnvoiceMap=Object.fromEntries(Object.entries(kanaVoicedMap).map(([k,v])=>[v,k]));
const kanaUnsemiMap=Object.fromEntries(Object.entries(kanaSemiMap).map(([k,v])=>[v,k]));
function kanaMark(mark){if(kanaRecording||!kanaUnits.length)return;const last=kanaUnits[kanaUnits.length-1],chars=Array.from(last),tail=chars.pop();if(!tail)return;let result;if(mark==='゛'){result=kanaVoicedMap[tail]||kanaUnvoiceMap[tail]||kanaVoicedMap[kanaUnsemiMap[tail]];}else{result=kanaSemiMap[tail]||kanaUnsemiMap[tail]||kanaSemiMap[kanaUnvoiceMap[tail]];}if(!result)return;chars.push(result);kanaUnits[kanaUnits.length-1]=chars.join('');kanaRefresh();say(kanaValue(result))}
let kanaMicMessage='';
let kanaInterimText='';
function kanaRefresh(){
 const str=kanaString(),full=Array.from(str).length>=20;
 composition('kana',str);
 $('kanaSmall').textContent=kanaValue('っ');
 $('kanaScript').textContent=katakana?'カタカナ':'ひらがな';
 const hintToggle=$('kanaHiraToggle');hintToggle.hidden=!katakana;hintToggle.textContent=kanaHiraHint?'ひらがなをかくす':'ひらがなをだす';hintToggle.setAttribute('aria-pressed',String(kanaHiraHint));
 $('kanaSound').textContent=speakEnabled?'🔊':'🔇';
 $('kanaMic').textContent=kanaRecording?'⏹ とめる':'🎤';
 $('kanaMic').classList.toggle('listening',kanaRecording);
 $('kanaMic').setAttribute('aria-pressed',String(kanaRecording));
 const status=full?'20もじまでだよ':kanaRecording?'🎤 きいているよ…'+(kanaInterimText?'「'+kanaInterimText+'」':''):kanaMicMessage;
 $('kanaStatus').textContent=status;
 document.querySelectorAll('#kanaGrid button,#kanaSmall,#kanaLong').forEach(b=>{
   const mark=b.classList.contains('kana-mark');
   b.disabled=kanaRecording||b.dataset.empty==='true'||(wordMode.kana?mark:
     mark?!kanaUnits.length:full||Array.from(b.dataset.wordKey||'').length>20-Array.from(str).length);
   if(b.disabled)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled');
 });
}
// Many iOS speech voices pronounce isolated small-ya/yu/yo kana as two
// separate syllables. Speak a familiar example word when a compound key is
// pressed; keep the actual letters on the board unchanged.
// For a compound-kana key, speak precisely the characters on its button.
function kanaSayUnit(s){say(kanaValue(s));}
function kanaAdd(s){if(kanaRecording)return;const remaining=20-Array.from(kanaString()).length;if(remaining<Array.from(s).length)return;const part=s;if(!part)return;kanaUnits.push(toHira(part));kanaRefresh();kanaSayUnit(part)}
// Both the language board and tracing keep the same slots, including blanks.
function fillKana(root,tab,kata,hints,onKey){
 root.replaceChildren();root.classList.toggle('small-mode',['small','voiced','semi'].includes(tab));root.classList.toggle('combo-mode',tab==='combo');
 const map={small:{つ:'っ',や:'ゃ',ゆ:'ゅ',よ:'ょ',あ:'ぁ',い:'ぃ',う:'ぅ',え:'ぇ',お:'ぉ'},voiced:kanaVoicedMap,semi:kanaSemiMap}[tab];
 for(const raw of tab==='combo'?combos:basicRows.join('')){
  const ch=map?map[raw]||'　':raw,b=document.createElement('button');root.append(b);
  if(ch==='　'){b.disabled=true;b.dataset.empty='true';continue}
  const label=kata?toKata(ch):ch;
  b.textContent=label;b.dataset.wordKey=ch;
  if(kata&&hints&&label!==ch){
   const hint=document.createElement('span');hint.className='kana-hira-hint';hint.textContent=ch;hint.setAttribute('aria-hidden','true');b.append(hint);
  }
  if('ー゛゜'.includes(ch))b.classList.add('kana-special');
  if('゛゜'.includes(ch))b.classList.add('kana-mark');
  onKey(b,ch,label);
 }
}
function renderKana(){
 const root=$('kanaGrid');
 fillKana(root,kanaTab,katakana,kanaHiraHint,(b,ch)=>{
  if(wordMode.kana){b.onclick=()=>chooseWord('kana',ch);b.classList.toggle('word-selected',wordChoice.kana===ch)}
  else b.onclick=()=>b.classList.contains('kana-mark')?kanaMark(ch):kanaAdd(ch);
 });
 if(wordMode.kana&&!Array.from(root.children).some(b=>b.dataset.wordKey===wordChoice.kana)){const first=Array.from(root.children).find(b=>wordItems('kana',b.dataset.wordKey,false).length);if(first){wordChoice.kana=first.dataset.wordKey;first.classList.add('word-selected')}}document.querySelectorAll('[data-kana-tab]').forEach(b=>b.classList.toggle('chosen',b.dataset.kanaTab===kanaTab));kanaRefresh();renderWordCards('kana')}
document.querySelectorAll('[data-kana-tab]').forEach(b=>b.onclick=()=>{kanaTab=b.dataset.kanaTab;renderKana()});

$('kanaScript').onclick=()=>{katakana=!katakana;renderKana()};
$('kanaHiraToggle').onclick=()=>{kanaHiraHint=!kanaHiraHint;renderKana()};
$('kanaSmall').onclick=()=>kanaAdd('っ');
$('kanaLong').onclick=()=>kanaAdd('ー');
$('kanaDelete').onclick=()=>{if(kanaRecording)return;kanaUnits.pop();kanaMicMessage='';kanaRefresh()};
$('kanaClear').onclick=()=>{if(kanaRecording)return;kanaUnits=[];kanaMicMessage='';kanaRefresh()};
function kanaReadingText(s){
 // iOS voices sometimes drop a prolonged-sound mark, especially after a
 // contracted mora like しゃー. Expand it to an explicit vowel for speech
 // only; never alter the letters the child has entered.
 const vowelForKana={
  'あ':'あ','い':'い','う':'う','え':'え','お':'お',
  'か':'あ','き':'い','く':'う','け':'え','こ':'お',
  'さ':'あ','し':'い','す':'う','せ':'え','そ':'お',
  'た':'あ','ち':'い','つ':'う','て':'え','と':'お',
  'な':'あ','に':'い','ぬ':'う','ね':'え','の':'お',
  'は':'あ','ひ':'い','ふ':'う','へ':'え','ほ':'お',
  'ま':'あ','み':'い','む':'う','め':'え','も':'お',
  'や':'あ','ゆ':'う','よ':'お',
  'ら':'あ','り':'い','る':'う','れ':'え','ろ':'お',
  'わ':'あ','を':'お','ん':'ん',
  'が':'あ','ぎ':'い','ぐ':'う','げ':'え','ご':'お',
  'ざ':'あ','じ':'い','ず':'う','ぜ':'え','ぞ':'お',
  'だ':'あ','ぢ':'い','づ':'う','で':'え','ど':'お',
  'ば':'あ','び':'い','ぶ':'う','べ':'え','ぼ':'お',
  'ぱ':'あ','ぴ':'い','ぷ':'う','ぺ':'え','ぽ':'お',
  'ゃ':'あ','ゅ':'う','ょ':'お',
  'ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お',
  'っ':'う','ゔ':'う'
 };
 const hira=toHira(s);
 let expanded='';
 for(const ch of hira){
  if(ch==='ー'){
   // Multiple long marks should extend the same vowel, not read as punctuation.
   const previous=expanded.slice(-1);
   expanded+=vowelForKana[previous]||previous||'ー';
  }else expanded+=ch;
 }
 // Avoid interpreting a standalone は as the topic particle in this name.
 return expanded.replace(/ふなはし/g,'ふな、はし');
}
$('kanaPlay').onclick=()=>{const str=kanaString();if(str)say(kanaReadingText(str));};
$('kanaSound').onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled){++speechQueueToken;window.speechSynthesis?.cancel()}kanaRefresh()};
const kanaSpeechCommon={
 '今日は':'こんにちは','今日':'きょう','明日':'あした','昨日':'きのう',
 'お早う':'おはよう','お早うございます':'おはようございます',
 '有難う':'ありがとう','ありがとう御座います':'ありがとうございます',
 '林檎':'りんご','苺':'いちご','蜜柑':'みかん',
 '子供':'こども','お母さん':'おかあさん','お父さん':'おとうさん',
 '名前':'なまえ','花':'はな','犬':'いぬ','猫':'ねこ',
 '船橋':'ふなはし'
};
function kanaSpeechNormalize(raw){
 let t=String(raw||'').normalize('NFKC').trim();
 for(const [k,v] of Object.entries(kanaSpeechCommon)){
  if(t.includes(k))t=t.split(k).join(v);
 }
 return toHira(t.replace(/[\s、。！？!?.,，．「」『』]/g,''));
}
function kanaApplyRecognized(raw){
 const text=kanaSpeechNormalize(raw);
 if(!text){kanaMicMessage='もういちど はなしてね';return false;}
 // Avoid silently inserting unknown kanji with an incorrect pronunciation.
 if(/[一-龯々]/.test(text)){
  showKanaDictation(text);
  kanaMicMessage='かんじが まざったよ。なおして「いれる」を おしてね';
  return false;
 }
 const rest=20-Array.from(kanaString()).length;
 if(rest<=0){kanaMicMessage='20もじまでだよ';return false;}
 let part='',room=rest;
 for(let i=0;i<text.length;){
  const unit=combos.includes(text.slice(i,i+2))?text.slice(i,i+2):String.fromCodePoint(text.codePointAt(i));
  const length=Array.from(unit).length;
  if(length>room)break;
  kanaUnits.push(unit);part+=unit;i+=unit.length;room-=length;
 }
 if(!part){kanaMicMessage='20もじまでだよ';return false}
 kanaMicMessage='「'+kanaValue(part)+'」を いれたよ';
 return true;
}
function showKanaDictation(initial=''){
 const wrap=$('kanaDictationWrap'),field=$('kanaDictation');
 wrap.hidden=false;
 field.value=initial;
 field.focus();
}
function stopKanaRecognition(){
 if(recognition){try{recognition.stop()}catch(e){}}
 kanaRecording=false;kanaInterimText='';kanaRefresh();
}
$('kanaDictationOpen').onclick=()=>showKanaDictation();
$('kanaDictationAdd').onclick=()=>{
 const raw=$('kanaDictation').value,ok=kanaApplyRecognized(raw);
 if(ok){$('kanaDictationWrap').hidden=true;$('kanaDictation').value='';}
 kanaRefresh();
};
$('kanaDictation').addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('kanaDictationAdd').click();}
});
$('kanaMic').onclick=()=>{
 if(kanaRecording){stopKanaRecognition();return;}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){
  kanaMicMessage='キーボードの 🎤を つかってね';
  showKanaDictation();kanaRefresh();return;
 }
 // iOS often needs a short, single recognition session rather than a
 // continuously active recognizer. Keep intermediate text visible too.
 const current=new SR();
 recognition=current;
 current.lang='ja-JP';
 current.interimResults=true;
 current.continuous=false;
 current.maxAlternatives=1;
 let gotResult=false,errorMessage='';
 current.onstart=()=>{if(recognition!==current)return;kanaRecording=true;kanaMicMessage='';kanaRefresh()};
 current.onresult=e=>{
  if(recognition!==current)return;
  for(let i=e.resultIndex;i<e.results.length;i++){
   const result=e.results[i],raw=result[0]?.transcript||'';
   if(result.isFinal){
    gotResult=true;
    kanaInterimText='';
    kanaApplyRecognized(raw);
    kanaRecording=false;
    try{current.stop()}catch(err){}
   }else{
    kanaInterimText=raw;
   }
  }
  kanaRefresh();
 };
 current.onerror=e=>{
  if(recognition!==current)return;
  const code=e.error||'unknown';
  errorMessage=code;
  const info={
    'not-allowed':'マイクを つかうには きょかが いるよ',
    'service-not-allowed':'キーボードの 🎤を つかってね',
    'audio-capture':'マイクが みつからないよ',
    'network':'うまく つながらないよ',
    'no-speech':'こえが きこえなかったよ',
    'aborted':''
  };
  kanaMicMessage=info[code]||'こえを ききとれなかったよ';
  kanaRecording=false;kanaInterimText='';kanaRefresh();
  if(code!=='aborted'&&code!=='no-speech')$('kanaDictationOpen').hidden=false;
 };
 current.onend=()=>{
  if(recognition!==current)return;
  kanaRecording=false;kanaInterimText='';
  recognition=null;if(!gotResult&&!errorMessage)kanaMicMessage='ききとれなかったよ。もういちど おしてね';
  kanaRefresh();
 };
 try{
  if('speechSynthesis'in window){++speechQueueToken;speechSynthesis.cancel();}
  kanaRecording=true;kanaInterimText='';kanaMicMessage='';
  current.start();
  kanaRefresh();
 }catch(e){
  kanaRecording=false;
  kanaMicMessage='マイクを はじめられなかったよ';
  $('kanaDictationOpen').hidden=false;
  kanaRefresh();
 }
};
const traceOnPhone=/^iPhone$/i.test(navigator.platform||'')||/\biPhone\b/i.test(navigator.userAgent||'');
const traceAcceptsPointer=type=>type==='pen'||type==='touch';
const tracePrompt='ゆびや ペンで なぞってね';
const traceCanvas=$('traceCanvas'),tx=traceCanvas.getContext('2d');const traceInk=document.createElement('canvas');traceInk.width=traceInk.height=600;const ix=traceInk.getContext('2d',{willReadFrequently:true});const traceTarget=document.createElement('canvas');traceTarget.width=traceTarget.height=600;const mx=traceTarget.getContext('2d',{willReadFrequently:true});let traceLevel=1,traceIndex=0,traceOptions=[],traceActive=false,tracePrev=null,traceProgress=0;
const traceKanaChars='あいうえおかきくけこさしすせそ';
let traceSamples=null,traceKanaLoading=null;
function tracePresets(){
 if(traceSamples)return Promise.resolve(traceSamples);
 if(!traceKanaLoading){
  const face=new FontFace('AsobiTraceKana','url("./trace-font/tehon-hiragana.otf") format("opentype")');
  traceKanaLoading=face.load().then(loaded=>{
   document.fonts.add(loaded);
   traceSamples=[...traceKanaChars].map(ch=>({label:ch,image:kanaArt(ch),kana:true}))
    .concat(['はな','たいよう','おうち','くるま'].map((label,i)=>({
     label,image:simpleArt(['flower','sun','house','car'][i])
    })));
   return traceSamples;
  }).catch(error=>{traceKanaLoading=null;throw error});
 }
 return traceKanaLoading;
}
TraceCustom.install();
function renderTraceManage(){
 const img=$('traceAvatarPreview');
 img.hidden=$('traceClear').hidden=!traceCursor;
 if(traceCursor)img.src=traceCursor.data;else img.removeAttribute('src');
 $('traceImportStatus').textContent='';
 const root=$('traceManage');root.replaceChildren();traceItems.forEach(it=>makeTile(root,it.data,()=>{},async()=>{await exOp('trace','readwrite',s=>s.delete(it.id));await refreshExtra()}))}
extraUploads('trace',()=>traceItems);
// The same letter path and key colour serve single letters, typed words and cards.
let traceWord=null,traceCompose=false,traceDraft=[],traceSet='basic',traceKata=false,traceLower=false;
for(const tile of document.querySelectorAll('#traceMenu [data-art]')){
 const icon=$(tile.dataset.art).querySelector('.home-art').cloneNode(true);
 if(tile.dataset.glyphs){
  Array.from(icon.children).forEach((span,i)=>{
   for(const part of span.querySelectorAll('.glyph-metrics,text'))part.textContent=tile.dataset.glyphs[i];
  });
  icon.classList.add(tile.dataset.traceLevel==='1'?'shapes-icon':'numbers-icon');
 }
 tile.prepend(icon);
}
const traceTabs=document.querySelector('#kana .kana-tabs').cloneNode(true);
$('traceSwitch').append(traceTabs);
for(const b of traceTabs.children){
 const tab=b.dataset.kanaTab;
 b.removeAttribute('data-kana-tab');b.dataset.traceTab=tab;
 b.onclick=()=>{traceSet=tab;traceBoard()};
}
function letterOption(label){
 const base=toHira(TraceKana.base(label));
 const col=/[a-z]/i.test(label)?(label.toUpperCase().charCodeAt(0)-65)%6:basicRows.join('').indexOf(base)%10;
 const theme=getComputedStyle(document.documentElement).getPropertyValue('--kana-col'+(col+1)).trim();
 return {label,theme,letter:true,strokes:TraceKana.strokes(label)};
}
function marked(ch,mark){
 const map=mark==='゛'?kanaVoicedMap:kanaSemiMap;
 const undo=mark==='゛'?kanaUnvoiceMap:kanaUnsemiMap;
 const plain=toHira(ch);
 const value=undo[plain]||map[TraceKana.base(plain)];
 return value&&(plain===ch?value:toKata(value));
}
function traceDraftView(){
 const draft=traceDraft.join('');
 $('traceCompose').hidden=!traceCompose;
 $('traceDraft').textContent=draft||'ことばを つくろう';
 $('traceDraft').scrollLeft=$('traceDraft').scrollWidth;
 $('traceErase').disabled=$('traceWrite').disabled=!draft;
 $('traceOne').setAttribute('aria-pressed',String(!traceCompose));
 $('traceMany').setAttribute('aria-pressed',String(traceCompose));
 for(const b of $('traceLetters').children){
  const ch=b.dataset.wordKey;
  b.disabled=!ch||('゛゜'.includes(ch)?!traceCompose||!marked(draft.slice(-1),ch):
   traceCompose&&draft.length+ch.length>(traceLevel===8?40:20));
 }
}
function traceBoard(){
 const root=$('traceLetters'),latin=traceLevel===8;
 root.classList.toggle('latin',latin);root.classList.toggle('japanese',!latin);
 traceTabs.hidden=latin;
 $('traceScript').textContent=latin?(traceLower?'こもじ abc':'おおもじ ABC'):(traceKata?'カタカナ':'ひらがな');
 for(const b of traceTabs.children)b.classList.toggle('chosen',b.dataset.traceTab===traceSet);
 const choices=[];
 function key(button,ch,label){
  if(!'゛゜'.includes(ch))choices.push(label);
  button.onclick=()=>{
   if(traceCompose){
    if('゛゜'.includes(ch)){
     const before=traceDraft.pop();
     if(before)traceDraft.push(before.slice(0,-1)+(marked(before.slice(-1),ch)||before.slice(-1)));
    }else traceDraft.push(label);
    traceDraftView();return;
   }
   if(label.length>1){beginTraceWord(label);return}
   traceWord=null;traceOptions=choices.map(letterOption);traceIndex=choices.indexOf(label);traceStart();
  };
 }
 if(latin){
  root.classList.remove('small-mode','combo-mode');fillABC(root,traceLower,key);
 }else fillKana(root,traceSet,traceKata,kanaHiraHint,key);
 traceDraftView();
}
$('traceScript').onclick=()=>{if(traceLevel===8)traceLower=!traceLower;else traceKata=!traceKata;traceBoard()};
$('traceOne').onclick=()=>{traceCompose=false;traceDraftView()};
$('traceMany').onclick=()=>{traceCompose=true;traceDraftView()};
$('traceErase').onclick=()=>{traceDraft.pop();traceDraftView()};
$('traceWrite').onclick=()=>beginTraceWord(traceDraft.join(''));
function traceable(word){
 return word.length>0&&word.length<=40&&[...word].every(TraceKana.supports);
}
function composition(id,value){
 const area=$(id+'Text'),shortcut=$(id+'Trace');
 area.textContent=value;
 shortcut.disabled=!traceable(value)||wordMode[id]||(id==='kana'&&(kanaRecording||kanaGuideExample));
 shortcut.onclick=shortcut.disabled?null:()=>beginTraceWord(value,id);
 area.scrollLeft=area.scrollWidth;
}
function beginTraceWord(word,from=null){
 if(!traceable(word))return;
 traceOptions=[...word].map(letterOption);traceIndex=0;
 traceWord={from,completed:false};
 const strip=$('traceStrip');strip.replaceChildren();
 strip.setAttribute('aria-label',word);
 for(const ch of word){
  const tile=document.createElement('span');
  tile.textContent=ch;strip.append(tile);
 }
 traceStart();
}
function showTraceProgress(){
 const strip=$('traceStrip'),next=$('traceNext');
 strip.hidden=!traceWord;next.disabled=!!traceWord;next.textContent='つぎへ ▶';
 if(!traceWord)return;
 traceWord.completed=false;
 Array.from(strip.children).forEach((tile,i)=>{
  tile.classList.toggle('current',i===traceIndex);
  if(i>=traceIndex)tile.textContent=traceOptions[i].label;
 });
 const current=strip.children[traceIndex];
 strip.scrollLeft=current.offsetLeft-(strip.clientWidth-current.offsetWidth)/2;
 if(traceIndex===traceOptions.length-1)next.textContent='もういちど';
}
function recordLetter(){
 if(!traceWord?.completed)return;
 const tile=$('traceStrip').children[traceIndex];
 let image=tile.querySelector('canvas');
 if(!image){
  image=document.createElement('canvas');image.width=image.height=144;
  image.setAttribute('aria-label',traceOptions[traceIndex].label);
  tile.replaceChildren(image);
 }
 const ctx=image.getContext('2d');ctx.clearRect(0,0,144,144);ctx.drawImage(traceInk,0,0,144,144);
}
const traceQuiet=matchMedia('(prefers-reduced-motion: reduce)');
const traceStage=traceCanvas.closest('.trace-stage');
let traceFlight=null;
function fitTraceResult(){
 const root=$('traceResult'),n=root.childElementCount;
 if(!n||$('traceFinish').hidden)return;
 let size=0,columns=1;
 for(let cols=1;cols<=n;cols++){
  const edge=Math.min(root.clientWidth/cols,root.clientHeight/Math.ceil(n/cols));
  if(edge>size){columns=cols;size=edge}
 }
 // Keep short words together even on portrait phones.
 if(n<=6&&root.clientWidth/n>=75){columns=n;size=Math.min(root.clientWidth/n,root.clientHeight)}
 root.style.gridTemplateColumns='repeat('+columns+', '+Math.floor(size)+'px)';
 root.style.gridAutoRows=Math.floor(size)+'px';
}
function celebrateWord(skip){
 const root=$('traceResult'),letters=[];
 for(const tile of $('traceStrip').children){
  tile.classList.remove('current');
  const src=tile.querySelector('canvas'),copy=src.cloneNode();
  copy.getContext('2d').drawImage(src,0,0);letters.push(copy);
 }
 root.replaceChildren(...letters);
 $('traceFinish').hidden=false;fitTraceResult();
 $('traceNext').disabled=false;traceMessage('ぜんぶ かけたね！');
 guidedGame.stop();
 if(skip)return;
 traceCelebrate();traceClap();
 if(traceQuiet.matches||!root.animate)return;
 const gap=Math.min(300,2400/letters.length);
 letters.forEach((letter,i)=>letter.animate([
  {opacity:0,transform:'translateY(25%) scale(.3)'},
  {opacity:1,transform:'translateY(-10%) scale(1.26)',offset:.6},
  {opacity:1,transform:'scale(1)'}
 ],{duration:gap*1.2,delay:i*gap,fill:'backwards'}));
 root.animate([{transform:'scale(.73)'},{transform:'scale(1.04)',offset:.62},{transform:'scale(1)'}],
  {duration:510,delay:gap*(letters.length+.25),fill:'backwards'});
}
function finishGuided(skip){
 if(traceLesson){
  if(traceIndex+1<traceOptions.length){traceIndex++;traceStart()}
  else traceLesson.coach.finish();
  return;
 }
 if(traceCar.classList.contains('avatar')){traceMark=null;traceCar.style.display='none'}
 if(!traceWord){
  if(!skip){traceCelebrate();traceClap()}
  return;
 }
 const token=traceToken,strip=$('traceStrip'),tile=strip.children[traceIndex];
 const last=traceIndex===traceOptions.length-1;
 traceWord.completed=true;
 function land(){
  if(token!==traceToken)return;
  traceFlight?.remove();traceFlight=null;
  traceCanvas.style.visibility='';recordLetter();
  if(!last){traceIndex++;traceStart();return}
  celebrateWord(skip);
 }
 if(skip||traceQuiet.matches||!traceCanvas.animate){land();return}
 strip.scrollLeft=tile.offsetLeft-(strip.clientWidth-tile.offsetWidth)/2;
 const dest=tile.getBoundingClientRect(),r=drawingRect(traceCanvas);
 const dx=dest.left+dest.width/2-r.left-r.size/2,dy=dest.top+dest.height/2-r.top-r.size/2;
 const ink=traceFlight=traceInk.cloneNode();
 ink.getContext('2d').drawImage(traceInk,0,0);
 ink.className='trace-flight';ink.style.left=r.left+'px';ink.style.top=r.top+'px';ink.style.width=r.size+'px';
 document.body.append(ink);traceCanvas.style.visibility='hidden';
 ink.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+dest.width/r.size+')'}],
  {duration:340,easing:'cubic-bezier(.42,0,.32,1)',fill:'forwards'}).onfinish=land;
}
function shortenTrace(){
 if(!guidedGame)return;
 if(traceFlight){traceFlight.getAnimations().forEach(a=>a.finish());return}
 if(guidedGame.skip())return;
 if(!$('traceFinish').hidden)$('traceResult').getAnimations({subtree:true}).forEach(a=>a.finish());
 if($('tracing').querySelector('.trace-confetti-layer')||!$('traceFinish').hidden){
  GameCues.stop();$('tracing').querySelector('.trace-confetti-layer')?.remove();
 }
}
$('traceFinish').onpointerdown=shortenTrace;
traceStage.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||traceActive||!guidedGame)return;
 const game=guidedGame;
 shortenTrace();
 if(game!==guidedGame||!$('traceFinish').hidden)e.stopPropagation();
},true);
window.addEventListener('resize',fitTraceResult);
document.querySelectorAll('[data-trace-level]').forEach(b=>b.onclick=async()=>{
 const level=Number(b.dataset.traceLevel);
 traceLevel=level;traceIndex=0;traceWord=null;
 $('tracePicker').hidden=level<7;
 $('traceGallery').classList.toggle('letters',level>=7);
 const preset=level===4,guided=level===1||level===6,root=$('traceTiles'),help=$('traceGalleryHelp');
 root.replaceChildren();root.classList.toggle('digits',guided);
 root.classList.toggle('routes',level===1);
 $('traceKanaCredit').hidden=!preset;
 show('traceGallery');
 if(level>=7){
  $('lock').classList.add('hidden');help.textContent='';
  $('traceGalleryTitle').textContent=level===8?'ABC':'あいうえお';
  traceCompose=false;traceDraft=[];traceKata=traceLower=false;traceSet='basic';traceBoard();return;
 }
 if(guided){
  $('lock').classList.add('hidden');
  $('traceGalleryTitle').textContent=level===6?'すうじを えらぼう':'なにを なぞる？';help.textContent='';
  traceOptions=GuidedTrace.options(level);
  traceOptions.forEach((option,i)=>{
   const tile=document.createElement('button');GuidedTrace.preview(tile,option);
   tile.onclick=()=>{traceIndex=i;traceStart()};root.append(tile);
  });
  return;
 }
 $('traceGalleryTitle').textContent=preset?'もじと え':'じゆうなぞり';
 help.textContent=preset?'よみこみちゅう…':'🔒 を1びょう おして おてほんを とうろくできるよ';
 try{
  const options=preset?await tracePresets():traceItems.map((it,i)=>{
   if(it.drawing)try{return {...TraceCustom.option(it.drawing),image:it.data}}catch{}
   return {label:'おてほん '+(i+1),image:it.data};
  });
  if(screen!=='traceGallery'||traceLevel!==level)return;
  traceOptions=options;
  root.replaceChildren();
  traceOptions.forEach((it,i)=>{
   makeTile(root,it.image,()=>{traceIndex=i;traceStart()});
   root.lastElementChild.setAttribute('aria-label',it.label);
  });
  if(preset)help.textContent='';
 }catch{
  if(screen==='traceGallery'&&traceLevel===level)help.textContent='もじを よみこめなかったよ。もどって もういちど ひらいてね。';
 }
});
let guidedGame=null,traceReference=null,tracePointer=null,traceMark=null,traceToken=0,traceFrame=0;
const traceCar=$('traceCar');
if(traceOnPhone)traceCar.classList.add('phone-car');
let traceCarFrom=null,traceCarAngle=0,traceCarRight=false;
function traceMessage(text){if($('traceStatus').textContent!==text)$('traceStatus').textContent=text}
function traceStop(){tracePointer=null;traceActive=false;tracePrev=null;traceCarFrom=null}
function stopGuided(){
 if(!guidedGame)return;
 traceFlight?.getAnimations().forEach(a=>a.cancel());
 traceFlight?.remove();traceFlight=null;traceCanvas.style.visibility='';
 $('traceFinish').hidden=true;$('traceResult').replaceChildren();
 $('traceResult').getAnimations?.().forEach(a=>a.cancel());
 guidedGame.stop();guidedGame=null;GameCues.stop();
}
// Use the normal canvas and stroke validator, without replacing a drawing in progress.
let traceLesson=null;
function startTracePractice(){
 if(screen!=='traceMenu'&&screen!=='traceGallery')return;
 const coach=PlayPractice.create(endTracePractice,()=>{traceIndex=0;traceStart()});
 traceLesson={from:screen,traceOptions,traceIndex,traceWord,coach};
 document.body.classList.add('trace-practice');
 traceWord=null;traceOptions=[GuidedTrace.options(1)[0],GuidedTrace.options(6)[1]];traceIndex=0;
 traceStart();
}
function endTracePractice(){
 const s=traceLesson;
 traceLesson=null;s.coach.stop();
 document.body.classList.remove('trace-practice');
 traceOptions=s.traceOptions;traceIndex=s.traceIndex;traceWord=s.traceWord;
 show(s.from);
 if(s.from==='traceGallery')$('lock').classList.toggle('hidden',traceLevel!==5);
}
function traceHint(){
 const p=guidedGame.guidePoint;
 if(!p){traceLesson.coach.hide();return}
 const prompt=traceIndex?'１を したまで なぞろう ↓':'ここから ほしまで なぞろう →';
 traceLesson.coach.point(prompt,()=>{
  const r=drawingRect(traceCanvas);
  return {x:r.left+r.size*p.x/600,y:r.top+r.size*p.y/600,r:Math.max(15,r.size*.06)};
 });
}
// Keep input and photo scoring in 600-unit coordinates. Allocate once per
// round so rotating the screen never clears a stroke or its checkpoint.
function sizeTraceLayers(guided){
 const side=Math.min(2048,Math.max(600,Math.ceil(Math.min(innerWidth,innerHeight)*(window.devicePixelRatio||1))));
 for(const ctx of [tx,ix]){
  const pixels=ctx===ix&&!guided?600:side;
  if(ctx.canvas.width!==pixels)ctx.canvas.width=ctx.canvas.height=pixels;
  ctx.setTransform(pixels/600,0,0,pixels/600,0,0);
 }
}
function traceStart(){
 stopGuided();
 traceStop();traceMark=null;traceCarAngle=0;traceCarRight=false;traceCar.style.display='none';traceProgress=0;
 $('tracing').querySelectorAll('.trace-confetti-layer').forEach(el=>el.remove());
 const o=traceOptions[traceIndex],label=$('traceLabel');
 label.textContent=o.label;label.style.fontFamily=o.kana?'AsobiTraceKana':'';$('tracing').classList.toggle('digit',!!o.strokes);
 sizeTraceLayers(!!o.strokes);
 const avatar=!!(traceCursor&&o.strokes&&!o.car);
 traceCar.replaceChildren();traceCar.classList.toggle('avatar',avatar);
 $('tracing').classList.toggle('drawing',!!o.drawing);
 if(avatar){const img=new Image();img.alt='';img.src=traceCursor.data;traceCar.append(img)}
 if(o.strokes){
  traceToken++;traceReference=null;
  guidedGame=GuidedTrace.game(tx,o,ix,traceMessage,finishGuided,!!traceWord&&traceOptions.length>1,o.car||avatar?traceCarAt:null);
 }else traceDrawBase();
 show('tracing');showTraceProgress();
 if(traceLesson){traceLesson.coach.reset();traceHint()}
}
function traceDrawBase(){
 const token=++traceToken,o=traceOptions[traceIndex];traceReference=null;
 ix.clearRect(0,0,600,600);mx.clearRect(0,0,600,600);
 tx.fillStyle='white';tx.fillRect(0,0,600,600);tx.imageSmoothingQuality='high';
 function ready(){
  traceReference=mx.getImageData(0,0,600,600).data;
  $('traceDone').disabled=false;traceMessage(tracePrompt);
 }
 $('traceDone').disabled=true;traceMessage('よみこみちゅう…');
  const im=new Image();
  im.onload=()=>{
   if(token!==traceToken)return;
   tx.globalAlpha=.27;tx.drawImage(im,0,0,600,600);tx.globalAlpha=1;
   mx.drawImage(im,0,0,600,600);const d=mx.getImageData(0,0,600,600);
   for(let k=0;k<d.data.length;k+=4){
    const gray=(d.data[k]+d.data[k+1]+d.data[k+2])/3;
    d.data[k+3]=gray<175?255:0;
   }
   mx.putImageData(d,0,0);ready();
  };
  im.onerror=()=>{if(token===traceToken)traceMessage('この えを ひらけなかったよ')};
  im.src=o.image;
}
function traceSegment(p){
 if(!tracePrev){tracePrev=p;traceMessage(tracePrompt)}
 const len=Math.hypot(p.x-tracePrev.x,p.y-tracePrev.y);
 for(const c of [tx,ix]){
  c.beginPath();c.moveTo(tracePrev.x,tracePrev.y);c.lineTo(p.x,p.y);
  c.lineWidth=c===tx?9:34;c.lineCap='round';c.strokeStyle=c===tx?'#f45b48':'#000';c.stroke();
 }
 traceProgress+=len;tracePrev=p;traceCarAt(p);
 if(traceProgress>440)traceMessage('✨ たくさん かけたね！');
}
function traceInput(p,begin=false){
 if(!guidedGame){traceSegment(p);return}
 if(begin)guidedGame.begin(p);else guidedGame.move(p);
}
traceCanvas.addEventListener('pointerdown',e=>{
 if((!traceReference&&!guidedGame)||traceActive)return;
 if(!traceAcceptsPointer(e.pointerType)){traceMessage(tracePrompt);return}
 if(e.pointerType==='touch'&&!e.isPrimary)return;
 e.preventDefault();traceCanvas.setPointerCapture(e.pointerId);
 tracePointer=e.pointerId;traceActive=true;tracePrev=null;
 const p=pointOnCanvas(e,traceCanvas);
 traceInput(p,true);
 if(traceLesson)traceLesson.coach.hide();
});
traceCanvas.addEventListener('pointermove',e=>{
 if(!traceActive||e.pointerId!==tracePointer||!traceAcceptsPointer(e.pointerType))return;
 e.preventDefault();const rect=drawingRect(traceCanvas);
 for(const ev of strokeSamples(e)){
  const p=pointOnCanvas(ev,traceCanvas,rect);
  traceInput(p);
 }
});
for(const t of ['pointerup','pointercancel','lostpointercapture'])traceCanvas.addEventListener(t,e=>{
 if(e.pointerId!==tracePointer)return;
 if(t==='pointerup'&&guidedGame)traceInput(pointOnCanvas(e,traceCanvas));
 guidedGame?.end();
 traceStop();
 if(traceLesson)traceHint();
});
function traceCarAt(p,trackDirection=true,headingTo=null){
 if(!p){traceMark=traceCarFrom=null;traceCar.style.display='none';return}
 if(headingTo)traceCarFrom=p;
 if(trackDirection){
  if(!traceCarFrom)traceCarFrom=p;
  else{
   const aim=headingTo||p;
   const dx=aim.x-traceCarFrom.x,dy=aim.y-traceCarFrom.y;
   const span=Math.hypot(dx,dy);
   if(span>=2.5){
    traceCarFrom=p;
    // Keep the current mirror on almost-vertical strokes so tiny changes
    // in the horizontal direction do not flick the roof from side to side.
    if(Math.abs(dx)>span*.19)traceCarRight=dx>0;
    const heading=Math.atan2(dy,dx)*180/Math.PI;
    // The glyph points left. Mirror it before rotating for rightward travel.
    traceCarAngle=traceCarRight?heading:heading+(heading>0?-180:180);
   }
  }
 }
 traceMark=p;if(traceFrame)return;
 traceFrame=requestAnimationFrame(()=>{
  traceFrame=0;if(!traceMark||screen!=='tracing')return;
  const r=drawingRect(traceCanvas),stage=traceCar.parentElement.getBoundingClientRect();
  traceCar.style.left=(r.left-stage.left+traceMark.x*r.size/600)+'px';
  traceCar.style.top=(r.top-stage.top+traceMark.y*r.size/600)+'px';
  traceCar.style.transform='translate(-50%,-50%) rotate('+traceCarAngle+'deg) scaleX('+(traceCarRight?-1:1)+')';
  traceCar.style.display='block';
 });
}
function alignTraceCar(){
 if(traceMark&&screen==='tracing')traceCarAt(traceMark,false);
}
window.addEventListener('resize',()=>{traceStop();alignTraceCar()});
// The toolbar and square canvas can finish reflowing after a rotation.
if(window.ResizeObserver){
 const observer=new ResizeObserver(alignTraceCar);
 observer.observe(traceStage);observer.observe(traceCanvas);
}
function traceJudge(){
 // Compare sampled reference ink with the child's strokes, with generous 20px tolerance.
 if(!traceReference)return;
 const reference=traceReference, drawn=ix.getImageData(0,0,600,600).data;
 let targets=0,matched=0;const stride=5;
 for(let y=10;y<590;y+=stride)for(let x=10;x<590;x+=stride){const k=(y*600+x)*4;if(reference[k+3]<100)continue;targets++;let found=false;
 for(let dy=-20;dy<=20&&!found;dy+=5)for(let dx=-20;dx<=20;dx+=5){if(dx*dx+dy*dy>400)continue;const xx=x+dx,yy=y+dy;if(xx>=0&&xx<600&&yy>=0&&yy<600&&drawn[(yy*600+xx)*4+3]>30){found=true;break}}
 if(found)matched++}
 const ratio=targets?matched/targets:0;const good=ratio>=.48;
 $('traceStatus').textContent=good?'🌟 できたね！':'💛 あとちょっと！';
 traceChime(good);
 if(good){traceCelebrate();traceClap()}
}
function traceClap(){GameCues.clear()}
function traceCelebrate(){const area=$('tracing');if(area.querySelector('.trace-confetti-layer'))return;const layer=document.createElement('div');layer.className='trace-confetti-layer';const shapes=['🎊','✨','🎉','🟡','🩷','💛','🟢','🔵'];for(let i=0;i<46;i++){const bit=document.createElement('span');bit.className='trace-confetti';bit.textContent=shapes[i%shapes.length];bit.style.left=(i*37%100)+'%';bit.style.animationDelay=(i%11*.08)+'s';bit.style.animationDuration=(2+(i%5)*.2)+'s';layer.append(bit)}area.append(layer);setTimeout(()=>layer.remove(),4000)}
function traceChime(good){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const a=new A();const notes=good?[523.25,659.25,783.99]:[392,440];notes.forEach((hz,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.13;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.11,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.24)});setTimeout(()=>a.close(),850)}catch(e){}}
$('traceDone').onclick=traceJudge;
$('traceReset').onclick=traceStart;
// A tap immediately after a long canvas drag may have a pointerup but no click.
// Handle a complete tap once and keep keyboard / assistive clicks available.
(()=>{
 const next=$('traceNext');
 let pressed=null,lastTap=-Infinity;
 function advance(){
  if(screen!=='tracing'||next.disabled||!traceOptions.length)return;
  traceIndex=(traceIndex+1)%traceOptions.length;traceStart();
 }
 next.addEventListener('pointerdown',e=>{
  if(e.isPrimary&&e.button===0&&!next.disabled&&e.pointerType!=='mouse')pressed=e.pointerId;
 });
 next.addEventListener('pointercancel',()=>{pressed=null});
 next.addEventListener('pointerup',e=>{
  if(pressed!==e.pointerId)return;
  pressed=null;
  if(!next.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
  lastTap=performance.now();advance();
 });
 next.onclick=e=>{
  if(e.detail&&performance.now()-lastTap<500)return;
  advance();
 };
})();
/* Navigation safety: unsaved paint is discarded only after confirmation. */
function quietBoard(){
 speechQueueToken++;
 try{window.speechSynthesis?.cancel()}catch{}
 const current=recognition;recognition=null;kanaRecording=false;kanaInterimText='';
 try{current?.abort()}catch{}
}
document.addEventListener('asobi-leave',({detail:id})=>{
 if(id==='colorGallery')paintLoad++;
 if(id==='coloring'){
  if(paintPracticeActive)stopPaintPractice(false);
  closePaintPicker(false);
  stopPainting();cancelAnimationFrame(paintFrame);paintFrame=0;paintBounds=null;
  paintHistory=[];paintFuture=[];resetBucketRegions();outlineLayer=outlineData=null;
  bucketOwner=bucketBase=bucketSeen=bucketQueue=null;tintedStampMasks.clear();
 }
 if(id==='tracing'){
  stopGuided();traceToken++;traceStop();traceReference=null;traceMark=null;
  $('tracing').querySelectorAll('.trace-confetti-layer').forEach(el=>el.remove());
 }
 if(id==='kana'||id==='abc'||id==='coloring')quietBoard();
});
const oldBack=goBack;
goBack=function(){
 if(traceLesson){endTracePractice();return}
 if(screen==='coloring'&&paintPracticeActive){stopPaintPractice();return}
 if(screen==='coloring'&&$('coloring').dataset.picker){closePaintPicker();return}
 if(screen==='coloring'&&!confirm('ぬりえを おわる？ ぬったいろは きえるよ'))return;
 if(screen==='kana'){
  kanaUnits=[];kanaMicMessage='';$('kanaDictation').value='';$('kanaDictationWrap').hidden=true;
 }
 if(screen==='abc'){
  abcUnits=[];abcInputMessage='';$('abcDictation').value='';$('abcDictationWrap').hidden=true;abcRefresh();
 }
 if(screen==='tracing'&&traceWord?.from){const from=traceWord.from;traceWord=null;show(from);return}
 if(screen==='traceParent'){
  if(traceParentFrom==='traceMenu')show('traceMenu');
  else document.querySelector('[data-trace-level="5"]').click();
  return;
 }
 if(screen==='tracing'&&guidedGame){traceWord=null;show('traceGallery');$('lock').classList.toggle('hidden',traceLevel!==5);return}
 oldBack();
};
$('back').onclick=()=>goBack();
function suspendPlay(){stopPainting();traceStop();quietBoard();if(screen==='kana')kanaRefresh()}
window.addEventListener('pagehide',()=>{if(traceLesson)endTracePractice();suspendPlay()});
window.addEventListener('blur',()=>{stopPainting();traceStop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendPlay()});
exOpen().then(d=>{exdb=d;return refreshExtra()}).catch(()=>{if(screen==='colorGallery')renderColors();console.warn('画像登録は利用できませんが、ぬりえは遊べます')});

/* Shared short button tap sound, independent of speech playback. */
let uiAudio=null;
function uiTap(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;uiAudio=uiAudio||new A();if(uiAudio.state==='suspended')uiAudio.resume();const t=uiAudio.currentTime,o=uiAudio.createOscillator(),g=uiAudio.createGain();o.type='sine';o.frequency.setValueAtTime(730,t);o.frequency.exponentialRampToValueAtTime(940,t+.065);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.105);o.connect(g);g.connect(uiAudio.destination);o.start(t);o.stop(t+.11)}catch(e){}}
document.addEventListener('pointerdown',e=>{const b=e.target.closest('button,.add-btn');if(b&&!b.disabled)uiTap()},{passive:true});

// Keep the current release available until the new test worker activates.
// CacheStorage is shared with other projects under the same origin.
(()=>{
 const btn=$('appUpdate'),status=$('updateStatus');
 const dialog=$('updateDialog'),percent=$('updatePercent'),close=$('updateClose');
 const service=navigator.serviceWorker,original=service?.controller;
 dialog.addEventListener('cancel',e=>{if(btn.disabled)e.preventDefault()});
 close.onclick=()=>dialog.close();
 function activated(worker){
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(false),90000);
   const poll=setInterval(requestProgress,250);
   function requestProgress(){
    if(worker.state==='installing')worker.postMessage({type:'UPDATE_PROGRESS'});
   }
   function progress(e){
    if(e.source!==worker||e.data?.type!=='UPDATE_PROGRESS')return;
    const {done,total}=e.data;
    if(Number.isInteger(total)&&total>0&&Number.isInteger(done)&&done>=0&&done<=total){
     percent.textContent=Math.min(99,Math.floor(done*100/total))+'%';
    }
   }
   function finish(ok){
    clearTimeout(timer);clearInterval(poll);
    service.removeEventListener('message',progress);
    worker.removeEventListener('statechange',check);
    ok?resolve():reject(Error('update incomplete'));
   }
   function check(){
    if(worker.state==='activated')finish(true);
    else if(worker.state==='redundant')finish(false);
    else if(worker.state==='installed')worker.postMessage({type:'SKIP_WAITING'});
   }
   service.addEventListener('message',progress);
   worker.addEventListener('statechange',check);requestProgress();check();
  });
 }
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 btn.addEventListener('click',async()=>{
  if(btn.disabled||dialog.open)return;
  btn.disabled=true;close.hidden=true;dialog.classList.add('busy');
  status.textContent='こうしんちゅう';percent.textContent='かくにんちゅう';
  dialog.showModal();
  let timeout;
  try{
   if(!navigator.onLine)throw Error('offline');
   if(service){
    const check=async()=>{
     const reg=await service.register('./sw.js',{scope:'./'});
     if(!reg.installing&&!reg.waiting)await reg.update();
     return reg;
    };
    const reg=await Promise.race([check(),new Promise((_,reject)=>{
     timeout=setTimeout(()=>reject(Error('timeout')),30000);
    })]);
    clearTimeout(timeout);
    const worker=reg.installing||reg.waiting||(reg.active?.state==='activating'?reg.active:null);
    if(worker)await activated(worker);
    else if(reg.active&&reg.active===original){
     status.textContent='さいしんばんだよ';percent.textContent='100%';
     await delay(800);dialog.close();btn.disabled=false;return;
    }
   }
   status.textContent='よみこみなおします';percent.textContent='100%';
   await delay(300);
   const u=new URL(location.href);u.searchParams.delete('refresh');
   if(u.href===location.href)location.reload();else location.replace(u.href);
  }catch{
   clearTimeout(timeout);dialog.classList.remove('busy');
   status.textContent='こうしんできなかったよ。あとで ためしてね';
   btn.disabled=false;close.hidden=false;close.focus({preventScroll:true});
  }
 });
})();

const savePaint=$('paintSave').onclick;
$('paintSave').onclick=null;
function positionPaintSave(){
 closePaintPicker(false);
 const save=$('paintSave'),phone=paintPhone.matches;
 const parent=document.querySelector(phone?'header .head-right':'.paint-bottom-actions');
 if(save.parentNode!==parent){cancelHolds();parent.append(save)}
 save.textContent=phone?'📷 ほぞん\n1びょう おす':'📷 1びょう おして ほぞん';
}
positionPaintSave();
paintPhone.addEventListener('change',positionPaintSave);
bindHold($('paintSave'),1000,async()=>{
 if(screen!=='coloring'||painting||paintPracticeActive)return;
 $('paintSave').disabled=true;
 try{await savePaint()}finally{$('paintSave').disabled=false}
});

/* English alphabet board with the same compose-and-read interaction. */
let abcLower=false,abcUnits=[];
let abcInputMessage='';
function abcSpeakLetters(s){
 const letters=Array.from(s.toLowerCase()).filter(c=>/[a-z]/.test(c));
 if(letters.length===1&&letters[0]==='a'){say('エイ');return;}
 const names={a:'A',b:'bee',c:'see',d:'dee',e:'ee',f:'eff',g:'gee',h:'aitch',i:'eye',j:'jay',k:'kay',l:'ell',m:'em',n:'en',o:'oh',p:'pee',q:'cue',r:'are',s:'ess',t:'tee',u:'you',v:'vee',w:'double you',x:'ex',y:'why',z:'zee'};
 abcSpeak(letters.map(c=>names[c]).join(', '));
}
function abcSpeak(s){if(!speakEnabled||!('speechSynthesis'in window)||!s)return;try{++speechQueueToken;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);const vs=speechSynthesis.getVoices();const voice=vs.find(v=>v.lang.toLowerCase()==='en-us'&&v.localService)||vs.find(v=>v.lang.toLowerCase()==='en-us')||vs.find(v=>v.lang.toLowerCase().startsWith('en'));if(voice)u.voice=voice;u.lang=voice?.lang||'en-US';u.rate=.86;speechSynthesis.speak(u)}catch(e){}}
function abcReadInput(s){
 const word=s.trim().toLowerCase();if(!word)return;
 if(word.length===1||!/[aeiouy]/.test(word)||/^(abc|tv|dvd|usb|nhk|sns|ok)$/.test(word)){abcSpeakLetters(word);return;}
 if(word==='anpanman'){say('アンパンマン');return;}
 const known=Object.values(wordTables.abc).flat().map(item=>item[0]).find(name=>name.replace(/[^a-z]/gi,'').toLowerCase()===word);
 const custom=customWords.find(item=>item.name.replace(/[^a-z]/gi,'').toLowerCase()===word);
 abcSpeak(custom?.name||known||word);
}
function abcRefresh(){ composition('abc',abcLower?abcUnits.join('').toLowerCase():abcUnits.join('').toUpperCase());$('abcSound').textContent=speakEnabled?'🔊':'🔇';$('abcStatus').textContent=abcUnits.length>=40?'40もじまでだよ':abcInputMessage;for(const b of $('abcGrid').querySelectorAll('button'))b.disabled=(!wordMode.abc&&abcUnits.length>=40)||b.dataset.empty==='true';}
function fillABC(root,lower,onKey){
 root.replaceChildren();
 for(let n=0;n<30;n++){
  const b=document.createElement('button');root.append(b);
  if(n>=26){b.dataset.empty='true';b.disabled=true;continue}
  const letter=String.fromCharCode((lower?97:65)+n);
  b.setAttribute('aria-label',letter);b.dataset.wordKey=letter.toUpperCase();
  for(const small of [false,true]){
   const span=document.createElement('span');span.textContent=String.fromCharCode((small?97:65)+n);
   span.className=small===lower?'abc-primary':'abc-secondary';span.setAttribute('aria-hidden','true');b.append(span);
  }
  onKey(b,b.dataset.wordKey,letter);
 }
}
function renderABC(){
 fillABC($('abcGrid'),abcLower,(b,key,letter)=>{
  b.classList.toggle('word-selected',wordMode.abc&&wordChoice.abc===key);
  b.onclick=()=>{if(wordMode.abc){chooseWord('abc',key);return}if(abcUnits.length<40){abcInputMessage='';abcUnits.push(letter);abcRefresh();abcSpeakLetters(letter)}};
 });
 $('abcScript').textContent=abcLower?'こもじ abc':'おおもじ ABC';abcRefresh();renderWordCards('abc')}
$('openABC').onclick=()=>{setWordMode('abc',false);show('abc')};$('abcScript').onclick=()=>{abcLower=!abcLower;renderABC()};$('abcDelete').onclick=()=>{abcUnits.pop();abcInputMessage='';abcRefresh()};$('abcClear').onclick=()=>{abcUnits=[];abcInputMessage='';abcRefresh()};$('abcPlay').onclick=()=>abcReadInput(abcUnits.join(''));$('abcSound').onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled){++speechQueueToken;window.speechSynthesis?.cancel()}abcRefresh()};

$('abcDictationOpen').onclick=()=>{const field=$('abcDictation');$('abcDictationWrap').hidden=false;field.focus()};
$('abcDictationAdd').onclick=()=>{const field=$('abcDictation');const letters=field.value.normalize('NFKC').replace(/[^a-zA-Z]/g,'');if(!letters){abcInputMessage='ABCの もじを いれてね';abcRefresh();return}abcUnits.push(...Array.from(letters).slice(0,40-abcUnits.length));abcInputMessage='';field.value='';$('abcDictationWrap').hidden=true;abcRefresh()};
$('abcDictation').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('abcDictationAdd').click()}});

for(const id of ['kana','abc'])$(id+'WordToggle').onclick=()=>setWordMode(id,!wordMode[id]);

initWordManager();


/* Guided typing practice: reuse the same keyboard and card artwork. */
(()=>{
 const makeState=()=>({id:null,items:[],index:-1,units:[],pos:0,hint:true,done:false});
 let state=makeState();
 const ui={};
 const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
 const button=(txt,fn)=>{const b=make('button','',txt);b.type='button';b.onclick=fn;return b};
 function unitsFor(id,name){
  if(id==='abc'){const w=wordLabel(name);return /^[A-Za-z][A-Za-z '\u2019-]*$/.test(w)?Array.from(w.toUpperCase().replace(/[^A-Z]/g,'')):[]}
  let w=toHira(wordLabel(name)),out=[];
  while(w){const pair=w.slice(0,2);const ch=combos.includes(pair)?pair:w[0];if(!combos.includes(ch)&&!basicRows.join('').includes(ch)&&!voicedRows.join('').includes(ch)&&!'ぁぃぅぇぉゃゅょっ'.includes(ch))return [];if('　゛゜'.includes(ch))return [];out.push(ch);w=w.slice(ch.length)}
  return out;
 }
 function pool(id,includePresets=false){
  const seen=new Set(),result=[];
  for(const item of [...(includePresets?Object.values(wordTables[id]).flat():[]),...customWords.map(r=>[r.name,'',r.value])]){
   const token=item[0]+(item[2]?'|custom':'|preset'),units=unitsFor(id,item[0]);
   if(!seen.has(token)&&units.length&&units.join('').length<=(id==='kana'?20:40)){seen.add(token);result.push({item,units})}
  }
  return result;
 }
 function art(item){
  const [word,emoji,custom]=item,frame=make('span','practice-art');
  if(!custom&&wordColorSwatches[word]){const sw=make('span','practice-swatch');sw.style.background=wordColorSwatches[word];frame.append(sw);return frame}
  const src=custom||revisedPresetImages[word],tile=wordAtlas[word];
  if(src||tile||wordImages[word]){const img=make('img');img.alt='';if(custom)setCustomCardImage(img,custom);else if(src)img.src=src;else if(tile){frame.classList.add('practice-atlas');img.src=sheetURL(word,tile);img.style.left=-(tile[1]%4)*100+'%';img.style.top=-Math.floor(tile[1]/4)*100+'%'}else img.src='./'+wordImages[word];frame.append(img)}else frame.textContent=emoji||'📖';
  return frame;
 }
 function mark(){
  if(!state.id)return;
  const expected=state.units[state.pos];
  for(const b of $(state.id+'Grid').querySelectorAll('button'))b.classList.toggle('practice-key',state.hint&&!state.done&&b.dataset.wordKey===expected);
 }
 function render(autoTab=true){
  if(!state.id)return;const id=state.id,u=ui[id],entry=state.items[state.index];
  if(!entry)return;
  u.model.textContent=wordDisplay(id,entry.item[0]);
  u.progress.replaceChildren();
  state.units.forEach((ch,i)=>{const span=make('span',i<state.pos?'practice-complete':i===state.pos&&state.hint?'practice-current':'',id==='kana'?kanaValue(ch):abcLower?ch.toLowerCase():ch);u.progress.append(span)});
  u.status.textContent=state.done?'🌟 できた！':'おてほんと おなじ もじを おしてね';
  if(autoTab&&id==='kana'&&state.hint&&!state.done){const ch=state.units[state.pos],tab=combos.includes(ch)?'combo':'ぁぃぅぇぉゃゅょっ'.includes(ch)?'small':'ぱぴぷぺぽ'.includes(ch)?'semi':voicedRows.join('').includes(ch)?'voiced':'basic';if(kanaTab!==tab){kanaTab=tab;renderKana()}}
  mark();
 }
 let celebration=null;
 function clearCelebration(){
  if(!celebration)return;
  clearTimeout(celebration.timer);
  GameCues.stop();
  document.removeEventListener('click',clearCelebration,true);
  celebration.layer.remove();
  celebration=null;
 }
 function celebrate(id){
  clearCelebration();const layer=make('div','practice-celebration');layer.setAttribute('aria-hidden','true');
  const banner=make('div','practice-celebration-banner','🎉 すごい！ できたね！ 🎉');layer.append(banner);
  for(let i=0;i<55;i++){const bit=make('span','confetti',['⭐','✨','🎉','💛','❤️'][i%5]);bit.style.left=Math.random()*100+'%';bit.style.animationDelay=Math.random()*.7+'s';layer.append(bit)}
  // The finishing click has already passed document capture. The next tap
  // can still use visible controls, but cannot hit a key behind the banner.
  banner.style.pointerEvents='auto';
  $(id).append(layer);
  document.addEventListener('click',clearCelebration,true);
  celebration={layer,timer:setTimeout(clearCelebration,3200)};
  if(speakEnabled)GameCues.clear();
 }
 function pick(i){
  clearCelebration();
  if(i<0||i>=state.items.length)return;state.index=i;state.units=state.items[i].units;state.pos=0;state.done=false;
  const u=ui[state.id];u.select.value=String(i);u.picture.replaceChildren(art(state.items[i].item));render();
 }
 function random(){const n=state.items.length;if(!n)return;let i=Math.floor(Math.random()*n);if(n>1&&i===state.index)i=(i+1)%n;pick(i)}
 function stop(){
  clearCelebration();if(!state.id)return;const id=state.id;$(id).classList.remove('practice-mode');ui[id].panel.hidden=true;ui[id].entry.textContent='✏️ ことばれんしゅう';state.id=null;
  for(const b of $(id+'Grid').querySelectorAll('button'))b.classList.remove('practice-key');
  if(id==='kana'){
   const previous=state.beforeKana;
   kanaUnits=previous.units;kanaTab=previous.tab;katakana=previous.katakana;
   $('kanaDictationWrap').hidden=previous.keyboardHidden;
   setWordMode('kana',state.returnToWord);
   if(previous.expanded)setWordExpanded('kana',true);
   const cards=$('kanaWords').querySelector('.word-cards');
   if(cards){cards.scrollLeft=previous.left;cards.scrollTop=previous.top}
   state.beforeKana=null;
  }else if(state.returnToWord)setWordMode(id,true);
  else renderABC();
 }
 function fillPracticeSelect(id){
  const {select}=ui[id];
  select.replaceChildren();
  state.items.forEach(({item},i)=>{
   const option=make('option','',wordDisplay(id,item[0])+(item[2]?' ★':''));
   option.value=String(i);select.append(option);
  });
 }
 function start(id,selectedWord=null,selectedImage=null){
  if(state.id===id){stop();return}if(id==='kana'&&kanaRecording)return;
  stop();state.returnToWord=wordMode[id];
  if(id==='kana'){
   // A full 20-character composition would disable the practice keys.
   // Set it aside, along with the tab and any open word-card view.
   const cards=$('kanaWords').querySelector('.word-cards');
   state.beforeKana={units:kanaUnits,tab:kanaTab,katakana,keyboardHidden:$('kanaDictationWrap').hidden,
    expanded:wordExpanded.kana,left:cards?.scrollLeft||0,top:cards?.scrollTop||0};
   kanaUnits=[];
  }
  setWordMode(id,false);
  if(id==='abc'){abcUnits=[];abcRefresh()}
  state.id=id;
  state.items=id==='kana'&&kanaGuideExample
   ?wordTables.kana['い'].filter(item=>item[0]==='いぬ').map(item=>({item,units:unitsFor('kana',item[0])}))
   :pool(id,id==='kana'||selectedWord!==null);
  state.index=-1;state.hint=true;state.done=false;
  const u=ui[id];fillPracticeSelect(id);u.panel.querySelector('.practice-trace').disabled=!state.items.length;
  $(id+'DictationWrap').hidden=true;$(id).classList.add('practice-mode');u.panel.hidden=false;u.entry.textContent='れんしゅうを おわる';u.hint.textContent='ヒント ON';u.hint.setAttribute('aria-pressed','true');if(state.items.length){const selected=state.items.findIndex(e=>e.item[0]===selectedWord&&(e.item[2]??null)===selectedImage);if(selected>=0)pick(selected);else if(selectedWord!==null){stop();return}else random()}else{state.units=[];state.pos=0;state.done=true;u.picture.replaceChildren();u.model.textContent='';u.progress.replaceChildren();u.status.textContent='れんしゅうできる カスタムえカードを とうろくしてね';mark()}
 }
 for(const id of ['kana','abc']){
  const root=$(id),panel=make('div','practice-panel');panel.hidden=true;
  const picture=make('div','practice-picture'),body=make('div','practice-body'),model=make('div','practice-model'),progress=make('div','practice-progress'),status=make('div','practice-status');status.setAttribute('aria-live','polite');
  const tools=make('div','practice-tools'),select=make('select');select.setAttribute('aria-label','れんしゅうする ことば');select.onchange=()=>pick(Number(select.value));
  const hint=button('ヒント ON',()=>{state.hint=!state.hint;hint.textContent=state.hint?'ヒント ON':'ヒント OFF';hint.setAttribute('aria-pressed',String(state.hint));render()});
  tools.append(select,button('🎲 ランダム',random),hint,button('↻ もういちど',()=>pick(state.index)));
  const heading=make('div','practice-heading');
  const write=button('なぞる',()=>{
   if(state.id!==id||!state.units.length||kanaGuideExample)return;
   const text=state.units.join('');
   beginTraceWord(id==='kana'?kanaValue(text):abcLower?text.toLowerCase():text,id);
  });
  write.id=id==='kana'?'practiceTrace':'abcPracticeTrace';write.className='practice-trace';
  heading.append(model,write);body.append(heading);
  body.append(progress,status,tools);panel.append(picture,body);root.insertBefore(panel,$(id+'Words'));
  const entry=button('✏️ ことばれんしゅう',()=>start(id));entry.className='practice-entry';root.querySelector('.kana-bottom-actions').append(entry);
  ui[id]={panel,picture,model,progress,status,select,hint,entry};
  $(id+'Grid').addEventListener('click',e=>{
   if(state.id!==id)return;const b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
   if(state.done||!b.dataset.wordKey)return;
   if(b.dataset.wordKey!==state.units[state.pos]){status.textContent='もういちど やってみよう';return}
   const ch=state.units[state.pos++];state.done=state.pos===state.units.length;
   if(state.done){const w=state.items[state.index].item[0];id==='kana'?say(kanaValue(wordLabel(w))):abcSpeak(wordLabel(w));celebrate(id)}
   else id==='kana'?kanaSayUnit(ch):abcSpeakLetters(ch);
   render();
  },true);
 }
 openCardPractice=(id,word,image)=>start(id,word,image);
 // Swap in a clean board, not a copy that writes into the player's work.
 // The original practice object and card nodes are parked untouched.
 startKanaGuideActivity=mode=>{
  if(screen!=='kana'||kanaRecording||state.id==='abc'||kanaGuideExample||
     !['letters','advanced','words','practice'].includes(mode))return null;
  const root=$('kana'),wordPanel=$('kanaWords'),input=$('kanaDictation'),u=ui.kana;
  const original={
   state,units:kanaUnits,tab:kanaTab,katakana,hiraHint:kanaHiraHint,
   word:wordMode.kana,key:wordChoice.kana,expanded:wordExpanded.kana,
   cardNodes:[...wordPanel.childNodes],keyboardHidden:$('kanaDictationWrap').hidden,
   input:input.value,selection:[input.selectionStart,input.selectionEnd,input.selectionDirection],
   message:kanaMicMessage,sound:speakEnabled,scroll:[root.scrollLeft,root.scrollTop],
   textScroll:$('kanaText').scrollLeft,practiceStatus:u.status.textContent
  };
  const oldCards=wordPanel.querySelector('.word-cards');
  if(oldCards)original.cardScroll=[oldCards.scrollLeft,oldCards.scrollTop];
  clearCelebration();quietBoard();cancelHolds();
  state=makeState();kanaGuideExample=true;
  $('practiceTrace').hidden=true;
  root.classList.remove('practice-mode');u.panel.hidden=true;u.entry.textContent='✏️ ことばれんしゅう';
  kanaUnits=[];kanaTab='basic';katakana=false;wordChoice.kana='あ';kanaMicMessage='';
  $('kanaDictationWrap').hidden=true;input.value='';
  setWordMode('kana',mode==='words');
  root.scrollTop=0;root.scrollLeft=0;
  if(mode==='practice')start('kana','いぬ');
  let closed=false;
  return ()=>{
   if(closed)return;closed=true;
   clearCelebration();quietBoard();cancelHolds();
   kanaGuideExample=false;$('practiceTrace').hidden=false;state=original.state;
   kanaUnits=original.units;kanaTab=original.tab;katakana=original.katakana;kanaHiraHint=original.hiraHint;
   wordChoice.kana=original.key;wordExpanded.kana=original.expanded;wordMode.kana=original.word;
   kanaMicMessage=original.message;speakEnabled=original.sound;
   root.classList.toggle('word-mode',original.word);root.classList.toggle('word-expanded',original.expanded);
   const toggle=$('kanaWordToggle');toggle.textContent=original.word?'もじあそび':'ことばあそび';
   toggle.setAttribute('aria-pressed',String(original.word));
   root.classList.toggle('practice-mode',state.id==='kana');u.panel.hidden=state.id!=='kana';
   u.entry.textContent=state.id==='kana'?'れんしゅうを おわる':'✏️ ことばれんしゅう';
   $('kanaDictationWrap').hidden=original.keyboardHidden;
   input.value=original.input;
   if(original.selection[0]!==null)input.setSelectionRange(...original.selection);
   wordPanel.replaceChildren(...original.cardNodes);wordPanel.hidden=!original.word;
   kanaGuideRestoringCards=true;
   try{renderKana()}finally{kanaGuideRestoringCards=false;}
   if(state.id==='kana'){
    fillPracticeSelect('kana');
    u.select.value=String(state.index);
    u.hint.textContent=state.hint?'ヒント ON':'ヒント OFF';u.hint.setAttribute('aria-pressed',String(state.hint));
    const item=state.items[state.index]?.item;u.picture.replaceChildren(...(item?[art(item)]:[]));
    if(item)render(false);else{u.model.textContent='';u.progress.replaceChildren()}
    u.status.textContent=original.practiceStatus;
   }
   $('kanaText').scrollLeft=original.textScroll;
   [root.scrollLeft,root.scrollTop]=original.scroll;
   if(oldCards&&original.cardScroll)[oldCards.scrollLeft,oldCards.scrollTop]=original.cardScroll;
  };
 };
 function withPractice(id,renderBoard){
  return function(){
   renderBoard();
   if(state.id!==id)return;
   ui[id].model.textContent=wordDisplay(id,state.items[state.index]?.item[0]||'');
   mark();
  };
 }
 renderKana=withPractice('kana',renderKana);
 renderABC=withPractice('abc',renderABC);
 for(const id of ['kana','abc'])$(id+'Script').addEventListener('click',()=>{if(state.id===id)render()});
 const back=goBack;goBack=function(){if(state.id&&screen===state.id){stop();return}back()};
})();

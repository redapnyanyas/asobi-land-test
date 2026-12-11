'use strict';
/* Extra games use their own object stores so existing puzzle images are untouched. */
const EXDB='asobi-land-extra-v1';let exdb=null, colorItems=[],traceItems=[];
function exOpen(){return new Promise((res,rej)=>{const r=indexedDB.open(EXDB,2);r.onupgradeneeded=()=>{for(const name of ['color','trace','stamp'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function exOp(store,mode,fn){return new Promise((res,rej)=>{const req=fn(exdb.transaction(store,mode).objectStore(store));req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
const exId=()=>String(Date.now())+'-'+Math.random();
const loadPicture=AsobiSecurity.load;
function normalizedImage(im,threshold=false){const size=threshold?600:1200;const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='white';x.fillRect(0,0,size,size);x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";const scale=Math.min((size*14/15)/im.width,(size*14/15)/im.height);x.drawImage(im,(size-im.width*scale)/2,(size-im.height*scale)/2,im.width*scale,im.height*scale);if(threshold){const data=x.getImageData(0,0,size,size);for(let i=0;i<data.data.length;i+=4){const g=.299*data.data[i]+.587*data.data[i+1]+.114*data.data[i+2];const v=g<190?0:255;data.data[i]=data.data[i+1]=data.data[i+2]=v}x.putImageData(data,0,0)}return c.toDataURL('image/png')}
function makeTile(root,src,fn,remove){const b=document.createElement('button');b.className='tile';const im=new Image();im.src=src;im.alt='おてほん';b.append(im);b.onclick=fn;if(remove){const del=document.createElement('button');del.className='delete';del.textContent='×';del.onclick=async e=>{e.stopPropagation();if(confirm('この おてほんを けす？'))await remove()};b.append(del)}root.append(b)}
function simpleArt(type){const c=document.createElement('canvas');c.width=c.height=1200;const x=c.getContext('2d');x.scale(2,2);x.fillStyle='white';x.fillRect(0,0,600,600);x.strokeStyle='#111';x.lineWidth=13;x.lineJoin='round';x.lineCap='round';x.beginPath();if(type==='flower'){// Five distinct petals, a round center, a curved stem and two leaves.
 for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;const cx=300+79*Math.cos(a),cy=235+79*Math.sin(a);x.moveTo(cx+61,cy);x.arc(cx,cy,61,0,Math.PI*2)}
 x.moveTo(300,235);x.arc(300,235,53,0,Math.PI*2);
 x.moveTo(300,288);x.bezierCurveTo(315,355,282,425,305,530);
 x.moveTo(300,435);x.bezierCurveTo(255,370,207,385,214,435);x.bezierCurveTo(232,473,280,463,300,435);
 x.moveTo(298,465);x.bezierCurveTo(340,397,392,409,381,458);x.bezierCurveTo(365,485,328,485,298,465);
}else if(type==='sun'){x.arc(300,300,115,0,7);for(let i=0;i<12;i++){const a=i*Math.PI/6;x.moveTo(300+155*Math.cos(a),300+155*Math.sin(a));x.lineTo(300+205*Math.cos(a),300+205*Math.sin(a))}}else if(type==='house'){x.moveTo(130,275);x.lineTo(300,110);x.lineTo(470,275);x.moveTo(165,275);x.lineTo(165,480);x.lineTo(435,480);x.lineTo(435,275);x.moveTo(255,480);x.lineTo(255,350);x.lineTo(345,350);x.lineTo(345,480)}else if(type==='car'){x.rect(115,280,370,140);x.moveTo(190,280);x.lineTo(245,205);x.lineTo(380,205);x.lineTo(435,280);x.moveTo(215,420);x.arc(215,420,40,0,7);x.moveTo(420,420);x.arc(420,420,40,0,7)}else{x.arc(300,300,175,0,7)}x.stroke();return c.toDataURL('image/png')}
function kanaArt(ch){const c=document.createElement('canvas');c.width=c.height=1200;const x=c.getContext('2d');x.scale(2,2);x.fillStyle='white';x.fillRect(0,0,600,600);x.font='440px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#111';x.fillText(ch,300,310);return c.toDataURL('image/png')}
const colorPreset=[['はくし',()=>{const c=document.createElement('canvas');c.width=c.height=600;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,600,600);return c.toDataURL('image/png')}],['くるま',()=> 'coloring-car.webp']];
async function refreshExtra(){if(!exdb){renderColors();return;}colorItems=(await exOp('color','readonly',s=>s.getAll())).filter(x=>x&&AsobiSecurity.storedImage(x.data));traceItems=(await exOp('trace','readonly',s=>s.getAll())).filter(x=>x&&AsobiSecurity.storedImage(x.data));renderColors();renderTraceManage();await refreshStamps()}
function renderColors(){const root=$('colorTiles');root.replaceChildren();colorPreset.forEach(([label,get])=>makeTile(root,get(),()=>beginPaint(get())));colorItems.forEach(it=>makeTile(root,it.data,()=>beginPaint(it.data)));const manage=$('colorManage');manage.replaceChildren();colorItems.forEach(it=>makeTile(manage,it.data,()=>{},async()=>{await exOp('color','readwrite',s=>s.delete(it.id));await refreshExtra()}))}
$('openColor').onclick=()=>{renderColors();show('colorGallery')};$('openKana').onclick=()=>{setWordMode('kana',false);show('kana')};$('openTrace').onclick=()=>show('traceMenu');
$('colorFile').onchange=async e=>{const files=Array.from(e.target.files);e.target.value='';if(!files.length)return;try{for(const file of files){const data=normalizedImage(await loadPicture(file),false);await exOp('color','readwrite',s=>s.put({id:exId(),data}))}await refreshExtra()}catch(err){alert('画像を登録できませんでした')}};
/* Coloring: separate outline and paint layers, fill with a small gap closing mask. */
const PAINT_RES=1200,PAINT_SCALE=PAINT_RES/600;
const paint=$('paintCanvas'),pctx=paint.getContext('2d'),paintLayer=document.createElement('canvas'),px=paintLayer.getContext('2d',{willReadFrequently:true});paintLayer.width=paintLayer.height=PAINT_RES;px.scale(PAINT_SCALE,PAINT_SCALE);px.imageSmoothingQuality='high';pctx.imageSmoothingQuality='high';
let outline=new Image(),outlineLayer=null,outlineData=null,paintTool='bucket',paintColor='#e93432',brush=24,paintHistory=[],paintFuture=[],painting=false,lastPaint=null,paintPointer=null;
// Track exact bucket-painted pixels and underlying pen pixels for clean recoloring.
let bucketOwner=new Uint32Array(PAINT_RES*PAINT_RES),bucketBase=new Uint8ClampedArray(PAINT_RES*PAINT_RES*4),bucketSerial=0;
function resetBucketRegions(){bucketOwner.fill(0);bucketSerial=0;}
const coupy=[['しろ','#ffffff'],['きいろ','#ffe23c'],['だいだいいろ','#f28a29'],['あか','#e93432'],['ももいろ','#f6a1bb'],['うすだいだい','#f4c59d'],['ちゃいろ','#8e523a'],['こげちゃいろ','#573d34'],['きみどり','#9bc947'],['みどり','#269b50'],['ふかみどり','#156c45'],['みずいろ','#7dd4e7'],['あお','#2876cb'],['ぐんじょういろ','#334aa5'],['むらさき','#8a59ad'],['あかむらさき','#b75493'],['はいいろ','#a0a0a0'],['くろ','#202020'],['おうどいろ','#c6a050'],['やまぶきいろ','#f5ba2f'],['しゅいろ','#ed5837'],['うすむらさき','#c6a2d8'],['あいいろ','#334e80'],['ねずみいろ','#777b7c']];
const coupyEnglish=["White", "Yellow", "Orange", "Red", "Pink", "Peach", "Brown", "Dark Brown", "Yellow Green", "Green", "Dark Green", "Light Blue", "Blue", "Ultramarine", "Purple", "Red Violet", "Gray", "Black", "Ochre", "Golden Yellow", "Vermilion", "Lavender", "Indigo", "Slate Gray"];
let speakEnabled=true;let speechQueueToken=0;
function say(t){if(!speakEnabled||!('speechSynthesis'in window))return;try{const token=++speechQueueToken;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=.92;u.pitch=1;const voices=speechSynthesis.getVoices();const jp=voices.find(v=>v.lang==='ja-JP'&&v.localService)||voices.find(v=>v.lang.startsWith('ja'));if(jp)u.voice=jp; // A tiny deferred enqueue avoids iOS cancel/speak races.
 setTimeout(()=>{if(token===speechQueueToken&&speakEnabled)speechSynthesis.speak(u)},75)}catch(e){}}
let englishNameMode=false;
function sayEnglish(t){if(!speakEnabled||!('speechSynthesis' in window))return;try{const token=++speechQueueToken;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.85;const voices=speechSynthesis.getVoices();const en=voices.find(v=>v.lang.startsWith('en')&&v.localService)||voices.find(v=>v.lang.startsWith('en'));if(en)u.voice=en;setTimeout(()=>{if(token===speechQueueToken&&speakEnabled)speechSynthesis.speak(u)},75)}catch(e){}}
function paintNameRefresh(){const i=coupy.findIndex(c=>c[1]===paintColor);const ja=i<0?'いろを えらぼう':coupy[i][0],en=i<0?'Choose a color':coupyEnglish[i];$('paintColorName').textContent=englishNameMode?en:ja;$('paintColorEnglish').textContent=englishNameMode?ja:en;$('paintColorName').lang=englishNameMode?'en':'ja';$('paintColorEnglish').lang=englishNameMode?'ja':'en';$('paintLangJa').classList.toggle('selected',!englishNameMode);$('paintLangEn').classList.toggle('selected',englishNameMode);}
$('paintNameSwitch').onclick=()=>{englishNameMode=!englishNameMode;paintNameRefresh();const i=coupy.findIndex(c=>c[1]===paintColor);if(i>=0){if(englishNameMode)sayEnglish(coupyEnglish[i]);else say(coupy[i][0]);}};
function palette(){const root=$('palette');root.replaceChildren();coupy.forEach(([name,hex],i)=>{const b=document.createElement('button');b.className='swatch'+(hex===paintColor?' chosen':'');b.style.background=hex;b.title=name;b.setAttribute('aria-label',name);const select=()=>{paintColor=hex;palette();if(englishNameMode)sayEnglish(coupyEnglish[i]);else say(name)};b.onpointerdown=e=>{if(e.pointerType==='touch'||e.pointerType==='pen'){e.preventDefault();select()}};b.onclick=e=>{if(e.detail!==0&&window.PointerEvent&&e.pointerType)return;select()};root.append(b)});const selected=coupy.findIndex(c=>c[1]===paintColor);paintNameRefresh();if(paintTool==='stamp')renderStampChoices()}palette();
function paintRender(){pctx.fillStyle='white';pctx.fillRect(0,0,PAINT_RES,PAINT_RES);pctx.drawImage(paintLayer,0,0);if(outlineLayer)pctx.drawImage(outlineLayer,0,0,PAINT_RES,PAINT_RES)}
function snapshot(){paintHistory.push(px.getImageData(0,0,PAINT_RES,PAINT_RES));if(paintHistory.length>16)paintHistory.shift();paintFuture=[]}
function beginPaint(src){outlineLayer=null;outline=new Image();outline.onload=()=>{const c=document.createElement('canvas');c.width=c.height=PAINT_RES;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(outline,0,0,PAINT_RES,PAINT_RES);const mask=x.getImageData(0,0,PAINT_RES,PAINT_RES);outlineData=new Uint8ClampedArray(mask.data);for(let k=0;k<mask.data.length;k+=4){const v=(mask.data[k]+mask.data[k+1]+mask.data[k+2])/3;mask.data[k]=mask.data[k+1]=mask.data[k+2]=0;mask.data[k+3]=Math.max(0,Math.min(255,(245-v)*2.8))}x.putImageData(mask,0,0);outlineLayer=c;px.clearRect(0,0,600,600);paintHistory=[];paintFuture=[];resetBucketRegions();paintRender();show('coloring')};outline.src=src}
function pointOnCanvas(e,c){const r=c.getBoundingClientRect();return{x:Math.max(0,Math.min(599,(e.clientX-r.left)*600/r.width)),y:Math.max(0,Math.min(599,(e.clientY-r.top)*600/r.height))}}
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
 const source=px.getImageData(0,0,w,h),p=source.data,rgb=hexRgb(paintColor),byColor=paintTool==='bucketColor';
 // Only fully opaque original ink is a barrier. The visible antialiasing belongs
 // to the paint beneath the outline; never dilate the barrier into narrow passages.
 const blocked=new Uint8Array(N);
 for(let i=0;i<N;i++){
  const k=i*4;blocked[i]=((outlineData[k]+outlineData[k+1]+outlineData[k+2])/3<=154)?1:0;
 }
 if(blocked[start])return;
 const regionId=byColor?bucketOwner[start]:0;
 if(regionId){
  for(let i=0;i<N;i++)if(bucketOwner[i]===regionId){
   const k=i*4,alpha=bucketBase[k+3]/255;
   for(let c=0;c<3;c++)p[k+c]=Math.round(bucketBase[k+c]*alpha+rgb[c]*(1-alpha));
   p[k+3]=255;
  }
  px.putImageData(source,0,0);paintRender();return;
 }
 const sk=start*4,targetAlpha=p[sk+3],unpainted=targetAlpha<110;
 const target=[p[sk],p[sk+1],p[sk+2]];
 const canFill=i=>{
  if(blocked[i])return false;
  if(!byColor)return true;
  const k=i*4,a=p[k+3];
  if(unpainted)return a<110;
  return a>=35&&Math.abs(a-targetAlpha)<=95&&target.every((v,c)=>Math.abs(p[k+c]-v)<=62);
 };
 const seen=new Uint8Array(N),queue=new Int32Array(N);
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
  for(let z=0;z<count;z++){
   const i=queue[z],xx=i%w,yy=(i/w)|0;
   for(const j of [xx>0?i-1:-1,xx<w-1?i+1:-1,yy>0?i-w:-1,yy<h-1?i+w:-1]){
    if(j<0||seen[j]||blocked[j]||bucketOwner[j])continue;
    const alpha=p[j*4+3];
    if(alpha>=110&&alpha<235){seen[j]=1;queue[tail++]=j;}
   }
  }
 }
 if(!byColor)resetBucketRegions();
 const newRegion=byColor?++bucketSerial:0;
 for(let z=0;z<tail;z++){
  const i=queue[z],k=i*4;
  const alpha=byColor&&unpainted&&!bucketOwner[i]?p[k+3]/255:0;
  if(byColor){
   bucketOwner[i]=newRegion;
   bucketBase[k]=p[k];bucketBase[k+1]=p[k+1];bucketBase[k+2]=p[k+2];bucketBase[k+3]=Math.round(alpha*255);
  }
  for(let c=0;c<3;c++)p[k+c]=Math.round(p[k+c]*alpha+rgb[c]*(1-alpha));
  p[k+3]=255;
 }
 px.putImageData(source,0,0);paintRender();
}
paint.addEventListener('pointerdown',e=>{if(painting)return;e.preventDefault();paint.setPointerCapture(e.pointerId);painting=true;paintPointer=e.pointerId;const p=pointOnCanvas(e,paint);if(paintTool==='stamp'){if(stampMode==='custom'&&!stampImage(stampSelected)) {painting=false;paintPointer=null;return}snapshot();resetBucketRegions();drawStamp(px,p.x,p.y,stampSize);paintRender();painting=false;paintPointer=null;lastPaint=null;return}snapshot();if(paintTool==='pen'||paintTool==='eraser'){resetBucketRegions();drawPaintSegment(p,{x:p.x+.12,y:p.y+.12},e.pressure,e.pointerType==='pen');paintRender()}if(paintTool==='bucket'||paintTool==='bucketColor'){bucket(p.x,p.y);painting=false;paintPointer=null;return}lastPaint=p;drawPaintSegment(p,p,e.pressure,e.pointerType==='pen');paintRender()});
paint.addEventListener('pointermove',e=>{if(!painting||e.pointerId!==paintPointer||!lastPaint)return;e.preventDefault();const events=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[e];for(const ev of events){const p=pointOnCanvas(ev,paint);if(Math.hypot(p.x-lastPaint.x,p.y-lastPaint.y)<.2)continue;drawPaintSegment(lastPaint,p,ev.pressure,ev.pointerType==='pen');lastPaint=p}paintRender()});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>paint.addEventListener(t,e=>{if(e.pointerId===paintPointer){painting=false;lastPaint=null;paintPointer=null;paintRender()}}));
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{paintTool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('chosen',x===b));updateStampUI()});
document.querySelectorAll('[data-brush]').forEach(b=>b.onclick=()=>{brush=Number(b.dataset.brush);document.querySelectorAll('[data-brush]').forEach(x=>x.classList.toggle('chosen',x===b))});
$('paintUndo').onclick=()=>{if(!paintHistory.length)return;paintFuture.push(px.getImageData(0,0,PAINT_RES,PAINT_RES));px.putImageData(paintHistory.pop(),0,0);resetBucketRegions();paintRender()};
$('paintRedo').onclick=()=>{if(!paintFuture.length)return;paintHistory.push(px.getImageData(0,0,PAINT_RES,PAINT_RES));px.putImageData(paintFuture.pop(),0,0);resetBucketRegions();paintRender()};
$('paintClear').onclick=()=>{if(confirm('ぬった いろを ぜんぶ けす？')){snapshot();px.clearRect(0,0,600,600);resetBucketRegions();paintRender()}};
// iPad web apps cannot write directly to Photos. Open the native share sheet,
// where the user can select “画像を保存”. Do not claim a download is in Photos.
$('paintSave').onclick=async()=>{
 paintRender();const blob=await new Promise(r=>paint.toBlob(r,'image/png'));
 if(!blob){alert('画像を作成できませんでした');return}
 const file=new File([blob],'あそびランド-ぬりえ.png',{type:'image/png'});
 try{
  if(navigator.share&&navigator.canShare?.({files:[file]})){
   await navigator.share({files:[file]});return;
  }
 }catch(e){if(e.name==='AbortError')return;}
 // Fallback: open the image in a new tab so Safari's image save can be used.
 const url=URL.createObjectURL(blob);const tab=window.open(url,'_blank');
 if(!tab){const a=document.createElement('a');a.href=url;a.download=file.name;a.click();}
 alert('写真に保存するには、画像の共有メニューで「画像を保存」を選んでね。');
 setTimeout(()=>URL.revokeObjectURL(url),60000);
};

const stampTypes=[['heart','ハート'],['star','ほし'],['flower','はな'],['moon','みかづき'],['leaf','はっぱ'],['snow','ゆき'],['circle','まる'],['triangle','さんかく'],['square','しかく'],['cloud','くも'],['sun','たいよう'],['sparkle','キラキラ'],['fire','ほのお'],['house','おうち'],['cat','ねこ'],['rabbit','うさぎ'],['bow','りぼん'],['plane','ひこうき'],['triceratops','トリケラトプス'],['longneck','ブラキオサウルス'],['trex','ティラノサウルス']];
let stampMode='shape',stampSelected='heart',stampSize=90,stampItems=[],stampImages=new Map();
const builtinStamps=[['builtin:police','パトカー','stamp-police.png'],['builtin:ambulance','きゅうきゅうしゃ','stamp-ambulance.png'],['builtin:firetruck','しょうぼうしゃ','stamp-firetruck.png'],['builtin:rainbow','にじ','stamp-rainbow.png'],['builtin:rocket','ロケット','stamp-rocket.png'],['builtin:cake','ケーキ','stamp-cake.png'],['builtin:penguin','ペンギン','stamp-penguin.png'],['builtin:cherry','さくらんぼ','stamp-cherry.png'],['builtin:strawberry','いちご','stamp-strawberry.png']];
const builtinStampImages=new Map();
const dinosaurMasks=new Map(),tintedStampMasks=new Map(),dinosaurIds=['triceratops','longneck','trex','cat','rabbit','bow','plane'];
let stampPage=0;
function stampImage(id){return builtinStampImages.get(id)||stampImages.get(id);}
function loadBuiltinStamps(){for(const [id,name,src] of builtinStamps){const im=new Image();im.onload=()=>{builtinStampImages.set(id,im);if(paintTool==='stamp'&&stampMode==='custom')renderStampChoices();};im.src=src;}}
function shapeStamp(c,id){
 if(dinosaurIds.includes(id)){const im=dinosaurMasks.get(id);if(im){let cached=tintedStampMasks.get(id);if(!cached||cached.color!==c.fillStyle){const mask=document.createElement('canvas');mask.width=mask.height=512;const mc=mask.getContext('2d');mc.drawImage(im,0,0,512,512);mc.globalCompositeOperation='source-in';mc.fillStyle=c.fillStyle;mc.fillRect(0,0,512,512);cached={color:c.fillStyle,mask};tintedStampMasks.set(id,cached);}c.drawImage(cached.mask,-50,-50,100,100);}return;}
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
 const sizes=[8,15,24,36];
 document.querySelectorAll('[data-stamp-size]').forEach((b,i)=>{
  const cv=b.querySelector('canvas'),c=cv.getContext('2d');c.clearRect(0,0,44,44);
  if(stampMode==='shape'&&stampSelected)drawStamp(c,22,22,sizes[i],stampSelected,'shape');
  else{c.fillStyle='#43352b';c.beginPath();c.arc(22,22,sizes[i]/2,0,Math.PI*2);c.fill();}
  const selected=Number(b.dataset.stampSize)===stampSize;b.classList.toggle('chosen',selected);b.setAttribute('aria-pressed',String(selected));
 });
}
function renderStampChoices(){
 const root=$('stampChoices');root.replaceChildren();
 root.classList.toggle('white-shape-stamps',stampMode==='shape'&&paintColor.toLowerCase()==='#ffffff');
 const allChoices=stampMode==='shape'?stampTypes:[...builtinStamps.filter(([id])=>builtinStampImages.has(id)).map(([id,name])=>[id,name]),...stampItems.filter(it=>stampImages.has(it.id)).map((it,i)=>[it.id,'スタンプ '+(i+1)])];
 const tablet=matchMedia('(min-width:701px) and (orientation:landscape)').matches;
 const columns=stampMode==='custom'?6:tablet?5:6;
 let pageSize=tablet?25:12;
 if(stampMode==='custom'){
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
 const pages=Math.max(1,Math.ceil(allChoices.length/pageSize));stampPage=Math.min(stampPage,pages-1);
 const choices=allChoices.slice(stampPage*pageSize,(stampPage+1)*pageSize);
 root.style.setProperty('--stamp-rows',String(Math.max(1,Math.ceil(choices.length/columns))));
 $('stampPager').hidden=pages<=1;$('stampPageLabel').textContent=(stampPage+1)+' / '+pages;$('stampPrev').disabled=stampPage===0;$('stampNext').disabled=stampPage===pages-1;
 if(!choices.some(t=>t[0]===stampSelected))stampSelected=choices[0]?.[0]||'';
 for(const [id,name] of choices){const b=document.createElement('button');b.type='button';b.classList.toggle('chosen',id===stampSelected);b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(id===stampSelected));const cv=document.createElement('canvas');cv.width=cv.height=64;drawStamp(cv.getContext('2d'),32,32,53,id);b.append(cv);b.onclick=()=>{stampSelected=id;renderStampChoices()};root.append(b)}
 renderStampSizes();
 if(!choices.length){const msg=document.createElement('small');msg.textContent='🔒 おうちのひとに とうろくしてもらってね';root.append(msg)}
}
function updateStampUI(){const active=paintTool==='stamp';$('stampPanel').hidden=!active;$('coloring').classList.toggle('stamp-active',active);$('palette').hidden=active&&stampMode==='custom';$('paintNameSwitch').hidden=active&&stampMode==='custom';$('stampShapes').classList.toggle('chosen',stampMode==='shape');$('stampCustom').classList.toggle('chosen',stampMode==='custom');if(active)renderStampChoices()}
$('stampShapes').onclick=()=>{stampMode='shape';stampPage=0;updateStampUI()};$('stampCustom').onclick=()=>{stampMode='custom';stampPage=0;updateStampUI()};
document.querySelectorAll('[data-stamp-size]').forEach(b=>b.onclick=()=>{stampSize=Number(b.dataset.stampSize);renderStampSizes()});
async function refreshStamps(){
 stampItems=(await exOp('stamp','readonly',s=>s.getAll())).filter(it=>it&&typeof it.id==='string'&&AsobiSecurity.storedImage(it.data)).slice(0,100);
 stampImages=new Map();await Promise.all(stampItems.map(it=>new Promise(resolve=>{const im=new Image();im.onload=()=>{if(im.naturalWidth<=512&&im.naturalHeight<=512)stampImages.set(it.id,im);resolve()};im.onerror=resolve;im.src=it.data})));
 const root=$('stampManage');root.replaceChildren();for(const it of stampItems)if(stampImages.has(it.id))makeTile(root,it.data,()=>{},async()=>{await exOp('stamp','readwrite',s=>s.delete(it.id));await refreshStamps()});updateStampUI();
}
$('stampFile').onchange=async e=>{const files=Array.from(e.target.files);e.target.value='';try{if(!exdb||stampItems.length+files.length>100)throw Error('limit');for(const file of files){const data=await AsobiSecurity.resize(file,512);await exOp('stamp','readwrite',s=>s.put({id:exId(),data}))}await refreshStamps()}catch(e){await refreshStamps().catch(()=>{});alert('スタンプを登録できませんでした（最大100個）')}};

loadBuiltinStamps();
for(const id of dinosaurIds){const im=new Image();im.onload=()=>{dinosaurMasks.set(id,im);if(paintTool==='stamp'&&stampMode==='shape')renderStampChoices();};im.src='stamp-'+id+'.png';}
$('stampPrev').onclick=()=>{stampPage=Math.max(0,stampPage-1);renderStampChoices();};
$('stampNext').onclick=()=>{stampPage++;renderStampChoices();};
window.addEventListener('resize',()=>{if(paintTool==='stamp')renderStampChoices();});


/* Word play uses only local, fixed word data and never changes composed letters. */
const wordMode={kana:false,abc:false},wordChoice={kana:'あ',abc:'A'};
const wordTables={"kana":{"あ":[["あり","🐜"],["あひる","🦆"],["あいす","🍨"]],"い":[["いちご","🍓"],["いぬ","🐶"],["いす","🪑"]],"う":[["うさぎ","🐰"],["うし","🐄"],["うみ","🌊"]],"え":[["えび","🦐"],["えんぴつ","✏️"],["えほん","📖"]],"お":[["おにぎり","🍙"],["おかし","📖"],["おれんじ","📖"]],"か":[["かさ","☂️"],["かめ","🐢"],["かに","🦀"]],"き":[["きりん","🦒"],["きつね","🦊"],["きのこ","🍄"]],"く":[["くるま","🚗"],["くま","🐻"],["くつ","👟"],["くれーんしゃ","📖"]],"け":[["けーき","🍰"],["けむし","🐛"],["けいと","🧶"]],"こ":[["こあら","🐨"],["こっぷ","🥛"],["こいのぼり","🎏"],["こんくりーとみきさーしゃ","📖"]],"さ":[["さかな","🐟"],["さる","🐒"],["さくら","🌸"]],"し":[["しろくま","🐻‍❄️"],["しまうま","🦓"],["しんかんせん","🚄"],["しょべるかー","📖"]],"す":[["すいか","🍉"],["すずめ","🐦"],["すぷーん","🥄"],["すくーるばす","📖"]],"せ":[["せみ","🦗"],["せんべい","📖"],["せっけん","🧼"]],"そ":[["そら","☁️"],["そふとくりーむ","🍦"],["そり","🛷"]],"た":[["たこ","🐙"],["たまご","🥚"],["たぬき","🦝"],["たんくろーりー","📖"]],"ち":[["ちょうちょ","🦋"],["ちーず","🧀"],["ちゅーりっぷ","🌷"]],"つ":[["つき","🌙"],["つる","🐦"],["つみき","🧱"]],"て":[["てぶくろ","🧤"],["てんとうむし","🐞"],["て","🖐️"]],"と":[["とまと","🍅"],["とら","🐯"],["とけい","⏰"],["とらくたー","📖"]],"な":[["なす","🍆"],["なし","🍐"],["なみ","🌊"]],"に":[["にんじん","🥕"],["にじ","🌈"],["にく","🥩"]],"ぬ":[["ぬいぐるみ","🧸"],["ぬりえ","🖍️"],["ぬの","🧵"]],"ね":[["ねこ","🐱"],["ねずみ","🐭"],["ねぎ","🌱"]],"の":[["のり","🍙"],["のこぎり","🪚"],["のーと","📖"]],"は":[["はな","🌷"],["はさみ","✂️"],["はち","🐝"],["はしごしゃ","📖"]],"ひ":[["ひこうき","✈️"],["ひよこ","🐤"],["ひまわり","🌻"]],"ふ":[["ふね","🚢"],["ふうせん","🎈"],["ふくろう","🦉"],["ふぉーくりふと","📖"]],"へ":[["へび","🐍"],["へりこぷたー","🚁"],["へるめっと","⛑️"]],"ほ":[["ほし","⭐"],["ほっとけーき","🥞"],["ほうき","🧹"],["ほいーるろーだー","📖"]],"ま":[["まんぼう","🐟"],["まめ","🫘"],["まくら","🛏️"]],"み":[["みかん","🍊"],["みず","💧"],["みみ","👂"]],"む":[["むし","🐛"],["むぎ","🌾"],["むらさき","🟣"]],"め":[["めがね","👓"],["めろん","🍈"],["め","👁️"]],"も":[["もも","🍑"],["もぐら","🐾"],["もり","🌳"]],"や":[["やぎ","🐐"],["やま","⛰️"],["やきいも","🍠"]],"ゆ":[["ゆき","⛄"],["ゆび","👆"],["ゆびわ","💍"]],"よ":[["よっと","⛵"],["よる","🌙"],["よーぐると","🥣"]],"ら":[["らいおん","🦁"],["らっぱ","🎺"],["らーめん","🍜"]],"り":[["りんご","🍎"],["りす","🐿️"],["りぼん","🎀"]],"る":[["るーれっと","📖"],["るびー","💎"],["るあー","🎣"]],"れ":[["れもん","🍋"],["れいぞうこ","🧊"],["れっしゃ","🚃"],["れっかーしゃ","📖"]],"ろ":[["ろけっと","🚀"],["ろうそく","🕯️"],["ろぼっと","🤖"],["ろーどろーらー","📖"]],"わ":[["わに","🐊"],["わたあめ","🍭"],["わっか","⭕"]],"を":[["ほんをよむ","📖"],["りんごをたべる","🍎"],["くるまをあらう","📖"]],"ん":[],"が":[["がちょう","🪿"],["がいこつ","📖"],["がそりんすたんど","📖"]],"ぎ":[["ぎたー","🎸"],["ぎゅうにゅう","🥛"],["ぎょうざ","📖"]],"ぐ":[["ぐみ","🍬"],["ぐらたん","📖"],["ぐれーぷふるーつ","📖"]],"げ":[["げーむ","🎮"],["げんかん","📖"],["げっぷ","📖"]],"ご":[["ごりら","🦍"],["ごはん","🍚"],["ごみしゅうしゅうしゃ","📖"]],"ざ":[["ざりがに","🦞"],["ざっし","📖"],["ざぶとん","📖"]],"じ":[["じてんしゃ","🚲"],["じどうしゃ","🚗"],["じどうはんばいき","📖"]],"ず":[["ずぼん","👖"],["ずかん","📖"],["ずきん","📖"]],"ぜ":[["ぜりー","🍮"],["かぜ","📖"],["ぜんまい","📖"]],"ぞ":[["ぞう","🐘"],["れいぞうこ","🧊"],["ぞうきん","📖"]],"だ":[["だいこん","📖"],["だんご","🍡"],["だんぷかー","📖"]],"ぢ":[["はなぢ","🩸"],["ちぢみ","📖"],["ちぢれめん","📖"]],"づ":[["みかづき","🌙"],["かたづけ","📖"],["かんづめ","📖"]],"で":[["でんしゃ","🚃"],["でんわ","☎️"],["でんしれんじ","📖"]],"ど":[["どーなつ","🍩"],["どらむ","🥁"],["どんぐり","📖"]],"ば":[["ばなな","🍌"],["ばす","🚌"],["ばいく","📖"]],"び":[["びん","🫙"],["びすけっと","🍪"],["びーだま","📖"]],"ぶ":[["ぶどう","🍇"],["ぶた","🐷"],["ぶるどーざー","📖"]],"べ":[["べっど","🛏️"],["べんとう","🍱"],["べると","📖"]],"ぼ":[["ぼーる","⚽"],["ぼうし","🧢"],["ぼーと","📖"]],"ぱ":[["ぱん","🍞"],["ぱんだ","🐼"],["ぱとかー","📖"]],"ぴ":[["ぴあの","🎹"],["ぴざ","🍕"],["ぴーまん","📖"]],"ぷ":[["ぷりん","🍮"],["ぷーる","🏊"],["ぷれぜんと","📖"]],"ぺ":[["ぺん","✒️"],["ぺんぎん","🐧"],["ぺっとぼとる","📖"]],"ぽ":[["ぽすと","📮"],["ぽてと","🍟"],["ぽっぷこーん","📖"]],"きゃ":[["きゃべつ","🥬"],["きゃんでぃ","🍬"],["きゃんぷ","📖"]],"きゅ":[["きゅうり","🥒"],["きゅうきゅうしゃ","🚑"],["きゅうしょく","📖"]],"きょ":[["きょうりゅう","🦕"],["きょうそう","📖"],["きょうだい","📖"]],"しゃ":[["しゃしん","📷"],["しゃべる","🗣️"],["しゃぼんだま","📖"]],"しゅ":[["しゅりけん","🥷"],["しゅうまい","📖"],["しゅいろ","📖"]],"しょ":[["しょくぱん","🍞"],["しょうぼうしゃ","📖"],["しょうゆ","📖"]],"ちゃ":[["ちゃわん","🍚"],["ちゃわんむし","📖"],["ちゃいろ","📖"]],"ちゅ":[["ちゅーりっぷ","🌷"],["ちゅうしゃ","📖"],["ちゅうしゃじょう","📖"]],"ちょ":[["ちょうちょ","🦋"],["ちょこれーと","🍫"],["ちょうちんあんこう","📖"]],"にゃ":[["にゃんこ","🐱"],["こんにゃく","📖"],["はんにゃ","📖"]],"にゅ":[["にゅうよく","📖"],["にゅうぎゅう","📖"],["にゅうどうぐも","📖"]],"にょ":[["にょっき","📖"]],"ひゃ":[["ひゃく","💯"],["ひゃくえん","📖"],["ひゃっきん","📖"]],"ひゅ":[["ひゅうがなつ","📖"]],"ひょ":[["ひょう","🐆"],["ひょう（雹）","📖"],["ひょうたん","📖"]],"みゃ":[],"みゅ":[["みゅーじっく","🎵"],["みゅーじあむ","📖"],["みゅーじかる","📖"]],"みょ":[["みょうが","🌱"]],"りゃ":[["りゃま","📖"]],"りゅ":[["りゅう","🐉"],["りゅうせい","📖"],["りゅうひょう","📖"]],"りょ":[["りょこう","🧳"],["りょうり","📖"],["りょうて","📖"]],"ぎゃ":[["ぎゃらりー","📖"],["ぎゃく","📖"],["ぎゃっこう","📖"]],"ぎゅ":[["ぎゅうにゅう","🥛"],["ぎゅうにく","📖"],["ぎゅうどん","📖"]],"ぎょ":[["ぎょうざ","🥟"],["ぎょうれつ","📖"],["ぎょにくそーせーじ","📖"]],"じゃ":[["じゃがいも","🥔"],["じゃむ","📖"],["じゃぐち","📖"]],"じゅ":[["じゅーす","🧃"],["じゅうでん","📖"],["しんじゅ","📖"]],"じょ":[["じょうろ","🚿"],["じょうききかんしゃ","📖"],["まじょ","📖"]],"びゃ":[["びゃくや","🌅"]],"びゅ":[["びゅっふぇ","📖"]],"びょ":[["びょういん","🏥"]],"ぴゅ":[["こんぴゅーたー","📖"]],"ぴょ":[["かんぴょう","📖"],["いっぴょう","📖"]],"っ":[["こっぷ","🥛"],["とらっく","📖"],["ほっとけーき","🥞"]],"ゃ":[["おもちゃ","📖"],["きゃべつ","🥬"],["かぼちゃ","📖"]],"ゅ":[],"ょ":[],"ぁ":[["ふぁみりー","📖"],["ふぁすなー","📖"],["ぐぁば","📖"]],"ぃ":[["はろうぃん","📖"],["てぃっしゅ","📖"],["てぃーかっぷ","📖"]],"ぇ":[["ふぇりー","⛴️"],["ぱふぇ","📖"],["しぇふ","📖"]],"ぉ":[["ふぉーく","🍴"],["すまーとふぉん","📖"],["うぉんばっと","📖"]],"ー":[],"ぴゃ":[["はっぴゃく","📖"]],"ぅ":[["とぅくとぅく","📖"],["とぅんかろん","📖"]]},"abc":{"A":[["Apple","🍎"],["Ant","🐜"],["Airplane","✈️"]],"B":[["Banana","🍌"],["Bear","🐻"],["Bus","🚌"]],"C":[["Cat","🐱"],["Car","🚗"],["Cake","🍰"]],"D":[["Dog","🐶"],["Duck","🦆"],["Donut","🍩"]],"E":[["Elephant","🐘"],["Egg","🥚"],["Eye","👁️"]],"F":[["Fish","🐟"],["Fox","🦊"],["Flower","🌷"]],"G":[["Grapes","🍇"],["Goat","🐐"],["Guitar","🎸"]],"H":[["Hat","🧢"],["Horse","🐴"],["House","🏠"]],"I":[["Ice cream","🍦"],["Ice","🧊"],["Ink","📖"]],"J":[["Juice","🧃"],["Jellyfish","🪼"],["Jacket","🧥"]],"K":[["Kite","🪁"],["Key","🔑"],["Koala","🐨"]],"L":[["Lion","🦁"],["Lemon","🍋"],["Leaf","🍃"]],"M":[["Monkey","🐒"],["Milk","🥛"],["Moon","🌙"]],"N":[["Nest","🪺"],["Nose","👃"],["Notebook","📓"]],"O":[["Orange","🍊"],["Octopus","🐙"],["Owl","🦉"]],"P":[["Panda","🐼"],["Pizza","🍕"],["Penguin","🐧"]],"Q":[["Queen","👑"],["Quail","📖"],["Question","❓"]],"R":[["Rabbit","🐰"],["Rainbow","🌈"],["Rocket","🚀"]],"S":[["Strawberry","🍓"],["Sun","☀️"],["Star","⭐"]],"T":[["Turtle","🐢"],["Train","🚃"],["Tiger","🐯"]],"U":[["Umbrella","☂️"],["Unicorn","🦄"],["Up","⬆️"]],"V":[["Vegetable","📖"],["Violin","🎻"],["Volcano","🌋"]],"W":[["Whale","🐋"],["Water","💧"],["Watch","⌚"]],"X":[["X-ray","🩻"],["Xylophone","🎶"]],"Y":[["Yo-yo","🪀"],["Yacht","⛵"],["Yellow","🟡"]],"Z":[["Zebra","🦓"],["Zoo","🦒"],["Zipper","🤐"]]}};
const wordDescriptions={"びゃくや":"おひさまが しずまない よる","びゅっふぇ":"すきな りょうりを じぶんで えらぶ しょくじ","りゅう":"むかしの おはなしに でてくる いきもの","りゅうせい":"よぞらを ながれる ほし","りゅうひょう":"うみに うかんで ながれる こおり","ひょう":"（豹）くろい もようの ある おおきな ねこ","ひょう（雹）":"（雹）そらから ふる こおりの つぶ","ひょうたん":"まんなかが くびれた み","ぎゃらりー":"えを かざる ばしょ","ぎゃく":"はんたいの むき","ぎゃっこう":"ひかりが うしろから あたること","きょうそう":"はやさや かちまけを きそうこと","きょうだい":"おなじ おやの こどもたち","かんぴょう":"ゆうがおの みを ほそく むいて ほしたもの","いっぴょう":"とうひょうの ひとりぶんの ひょう","にゅうよく":"おふろに はいること","にゅうぎゅう":"ちちを しぼるために そだてる うし","にゅうどうぐも":"なつによく みられる おおきな くも","しゅいろ":"すこし おれんじがかった あか","はんにゃ":"おにのような かおの のうのおめん","ひゃっきん":"100えんの しょうひんが おおい おみせ","みゅーじあむ":"はくぶつかんや びじゅつかん","みゅーじかる":"うたや おどりの ある おしばい","じゅうでん":"でんきを ためること","しんじゅ":"かいの なかで できる ほうせき","じょうききかんしゃ":"じょうきの ちからで はしる きかんしゃ","ぐぁば":"あたたかい くにで そだつ くだもの","とぅんかろん":"くりーむを たっぷり はさんだ かんこくの まかろん","とぅくとぅく":"さんりんの ちいさな じどうしゃ","にょっき":"じゃがいもなどで つくる いたりあの りょうり","ひゅうがなつ":"きいろい みかんの なかま","りゃま":"ながい くびの らくだの なかま","ちょうちんあんこう":"あたまに ひかる つのが ある さかな","ぜんまい":"まるく まいた めの でる さんさい","ちぢれめん":"くねくね した めん","はっぴゃく":"800","ひゃくえん":"100えん","はろうぃん":"かそうを たのしむ ぎょうじ","うぉんばっと":"おーすとらりあに すむ どうぶつ","ぎょにくそーせーじ":"さかなの すりみで つくる そーせーじ","みょうが":"かおりの よい やさい","しゅりけん":"にんじゃが つかう どうぐ","はなぢ":"はなから でる ち","ちぢみ":"こむぎこなどで つくる かんこくの りょうり","Quail":"うずら","Ink":"いんく","Vegetable":"やさい"};
const wordImages={'いちご':'ai-strawberry.png','かめ':'ai-turtle.png','にんじん':'ai-carrot.png','みかん':'ai-orange.png','りんご':'ai-apple.png','だいこん':'ai-daikon.png','どーなつ':'ai-donut.png','ばなな':'ai-banana.png','ぶどう':'ai-grapes.png','Apple':'ai-apple.png','Banana':'ai-banana.png','Donut':'ai-donut.png','Grapes':'ai-grapes.png','Orange':'ai-orange.png','Strawberry':'ai-strawberry.png','Turtle':'ai-turtle.png'};
const wordAtlas={"あり":[0,0],"あひる":[0,1],"あいす":[0,2],"いちご":[0,3],"いぬ":[0,4],"いす":[0,5],"うさぎ":[0,6],"うし":[0,7],"うみ":[0,8],"えび":[0,9],"えんぴつ":[0,10],"えいが":[0,11],"おにぎり":[0,12],"おに":[0,13],"おはな":[0,14],"かさ":[0,15],"かめ":[1,0],"かに":[16,0],"きりん":[1,2],"きつね":[1,3],"きのこ":[1,4],"くるま":[1,5],"くま":[1,6],"くつ":[1,7],"けーき":[1,8],"けむし":[1,9],"けいと":[1,10],"こあら":[1,11],"こっぷ":[1,12],"こいのぼり":[1,13],"さかな":[1,14],"さる":[1,15],"さくら":[2,0],"しろくま":[2,1],"しまうま":[2,2],"しんかんせん":[2,3],"すいか":[2,4],"すずめ":[2,5],"すぷーん":[2,6],"せみ":[2,7],"せんす":[2,8],"せっけん":[2,9],"そら":[2,10],"そふとくりーむ":[2,11],"そり":[2,12],"たこ":[16,1],"たまご":[2,14],"たぬき":[2,15],"ちょうちょ":[3,0],"ちーず":[3,1],"ちゅーりっぷ":[3,2],"つき":[3,3],"つる":[3,4],"つみき":[3,5],"てぶくろ":[3,6],"てんとうむし":[3,7],"て":[3,8],"とまと":[3,9],"とら":[3,10],"とけい":[3,11],"なす":[3,12],"なし":[3,13],"なみ":[16,2],"にんじん":[3,15],"にじ":[4,0],"にく":[4,1],"ぬいぐるみ":[4,2],"ぬりえ":[4,3],"ぬの":[4,4],"ねこ":[4,5],"ねずみ":[4,6],"ねぎ":[4,7],"のり":[4,8],"のこぎり":[4,9],"のみもの":[4,10],"はな":[4,11],"はさみ":[4,12],"はち":[4,13],"ひこうき":[4,14],"ひよこ":[4,15],"ひまわり":[5,0],"ふね":[5,1],"ふうせん":[5,2],"ふくろう":[5,3],"へび":[5,4],"へりこぷたー":[5,5],"へるめっと":[5,6],"ほし":[5,7],"ほっとけーき":[5,8],"ほうき":[5,9],"まんぼう":[5,10],"まめ":[5,11],"まくら":[5,12],"みかん":[5,13],"みず":[5,14],"みみ":[5,15],"むし":[6,0],"むぎ":[6,1],"むらさき":[6,2],"めがね":[6,3],"めろん":[6,4],"め":[6,5],"もも":[6,6],"もぐら":[6,7],"もり":[6,8],"やぎ":[6,9],"やま":[6,10],"やきいも":[6,11],"ゆき":[6,12],"ゆび":[6,13],"ゆびわ":[6,14],"よっと":[6,15],"よる":[7,0],"よーぐると":[7,1],"らいおん":[7,2],"らっぱ":[7,3],"らーめん":[7,4],"りんご":[7,5],"りす":[7,6],"りぼん":[7,7],"るーぺ":[7,8],"るびー":[7,9],"れもん":[7,10],"れいぞうこ":[7,11],"れっしゃ":[7,12],"ろけっと":[7,13],"ろうそく":[7,14],"ろぼっと":[7,15],"わに":[16,4],"わたあめ":[8,1],"わっか":[8,2],"ほんをよむ":[8,3],"りんごをたべる":[8,4],"ぱん":[8,5],"がちょう":[8,6],"がらがら":[8,7],"ぎたー":[8,8],"ぎゅうにゅう":[8,9],"ぐみ":[8,10],"ぐろーぶ":[8,11],"げた":[8,12],"げーむ":[8,13],"ごりら":[8,14],"ごはん":[8,15],"ざりがに":[9,0],"ざっし":[9,1],"じてんしゃ":[9,2],"ずぼん":[9,3],"ずこう":[9,4],"ぜりー":[9,5],"ぞう":[9,6],"だいこん":[9,7],"だんご":[9,8],"はなぢ":[9,9],"みかづき":[9,10],"でんしゃ":[9,11],"でんわ":[9,12],"どーなつ":[9,13],"どらむ":[9,14],"ばなな":[9,15],"ばす":[10,0],"びん":[10,1],"びすけっと":[10,2],"ぶどう":[10,3],"ぶた":[10,4],"べっど":[10,5],"べんとう":[10,6],"ぼーる":[10,7],"ぼうし":[10,8],"ぱんだ":[10,9],"ぴあの":[10,10],"ぴざ":[10,11],"ぷりん":[10,12],"ぷーる":[10,13],"ぺん":[10,14],"ぺんぎん":[10,15],"ぽすと":[11,0],"ぽてと":[11,1],"きゃべつ":[11,2],"きゃんでぃ":[11,3],"きゅうり":[11,4],"きゅうきゅうしゃ":[11,5],"きょうりゅう":[16,3],"しゃしん":[11,7],"しゃべる":[11,8],"しゅりけん":[11,9],"しょくぱん":[11,10],"ちゃわん":[11,11],"ちょこれーと":[11,12],"にゅうがく":[11,13],"ひゃく":[11,14],"ひゅー":[11,15],"ひょう":[12,0],"みゅーじっく":[12,1],"みょうが":[12,2],"りゃくず":[12,3],"りゅう":[12,4],"りょこう":[12,5],"ぎゃくさかさま":[12,6],"ぎょうざ":[22,3],"じゃがいも":[12,8],"じゅーす":[12,9],"じょうろ":[12,10],"びゃくや":[12,11],"びゅー":[12,12],"びょういん":[12,13],"ぴゅー":[12,14],"きって":[12,15],"らっこ":[13,0],"おちゃ":[13,1],"ふぁいる":[13,2],"てぃー":[13,3],"ふぇりー":[13,4],"ふぉーく":[13,5],"ばたー":[13,6],"Horse":[13,7],"House":[13,8],"Ice":[13,9],"Igloo":[13,10],"Jellyfish":[13,11],"Jacket":[13,12],"Kite":[13,13],"Key":[13,14],"Leaf":[13,15],"Nest":[14,0],"Nose":[14,1],"Notebook":[14,2],"Queen":[14,3],"Quilt":[14,4],"Question":[14,5],"Sun":[14,6],"Unicorn":[14,7],"Up":[14,8],"Van":[14,9],"Violin":[14,10],"Volcano":[14,11],"Whale":[14,12],"Watch":[14,13],"X-ray":[14,14],"Xylophone":[14,15],"Yo-yo":[15,0],"Yellow":[15,1],"Zoo":[15,2],"Zipper":[15,3],"じどうしゃ":[1,5],"にゃんこ":[4,5],"にょろにょろ":[5,4],"みゃー":[4,5],"ぴょんぴょん":[0,6],"Apple":[7,5],"Ant":[0,0],"Airplane":[4,14],"Banana":[9,15],"Bear":[1,6],"Bus":[10,0],"Cat":[4,5],"Car":[1,5],"Cake":[1,8],"Dog":[0,4],"Duck":[0,1],"Donut":[9,13],"Elephant":[9,6],"Egg":[2,14],"Eye":[6,5],"Fish":[1,14],"Fox":[1,3],"Flower":[4,11],"Grapes":[10,3],"Goat":[6,9],"Guitar":[8,8],"Hat":[10,8],"Ice cream":[2,11],"Juice":[12,9],"Koala":[1,11],"Lion":[7,2],"Lemon":[7,10],"Monkey":[1,15],"Milk":[8,9],"Moon":[3,3],"Orange":[5,13],"Octopus":[16,1],"Owl":[5,3],"Panda":[10,9],"Pizza":[10,11],"Penguin":[10,15],"Rabbit":[0,6],"Rainbow":[4,0],"Rocket":[7,13],"Strawberry":[0,3],"Star":[5,7],"Turtle":[1,0],"Train":[9,11],"Tiger":[3,10],"Umbrella":[0,15],"Water":[5,14],"Yacht":[6,15],"Zebra":[2,2],"のーと":[14,2],"ふぁすなー":[15,3],"ぎゅうにく":[4,1],"てぃーかっぷ":[13,3],"にゅうぎゅう":[0,7],"えほん":[16,5],"おかし":[16,6],"おれんじ":[16,7],"せんべい":[16,8],"くるまをあらう":[16,9],"がいこつ":[16,10],"ずかん":[16,11],"かぜ":[16,12],"ぜんまい":[16,13],"ぞうきん":[16,14],"ちぢみ":[16,15],"ちぢれめん":[17,0],"かたづけ":[17,1],"かんづめ":[17,2],"きゃんぷ":[17,3],"きゅうしょく":[17,4],"きょうそう":[17,5],"きょうだい":[17,6],"しゃぼんだま":[17,7],"しゅうまい":[17,8],"しゅいろ":[17,9],"しょうぼうしゃ":[17,10],"しょうゆ":[17,11],"ちゃわんむし":[17,12],"ちゃいろ":[17,13],"ちゅうしゃ":[17,14],"ちゅうしゃじょう":[17,15],"ちょうちんあんこう":[18,0],"こんにゃく":[18,1],"はんにゃ":[18,2],"にゅうよく":[18,3],"にゅうどうぐも":[18,4],"にょっき":[18,5],"ひゃくえん":[18,6],"ひゃっきん":[18,7],"ひゅうがなつ":[18,8],"ひょう（雹）":[18,9],"ひょうたん":[18,10],"みゅーじあむ":[18,11],"みゅーじかる":[18,12],"りゃま":[18,13],"りゅうせい":[18,14],"りゅうひょう":[18,15],"りょうり":[19,0],"りょうて":[19,1],"ぎゃらりー":[19,2],"ぎゃく":[19,3],"ぎゃっこう":[19,4],"ぎゅうどん":[19,5],"ぎょうれつ":[19,6],"ぎょにくそーせーじ":[19,7],"じゃむ":[19,8],"じゃぐち":[19,9],"じゅうでん":[19,10],"しんじゅ":[19,11],"じょうききかんしゃ":[19,12],"まじょ":[19,13],"びゅっふぇ":[19,14],"こんぴゅーたー":[19,15],"かんぴょう":[20,0],"いっぴょう":[20,1],"とらっく":[20,2],"おもちゃ":[20,3],"かぼちゃ":[20,4],"ふぁみりー":[20,5],"ぐぁば":[20,6],"はろうぃん":[20,7],"てぃっしゅ":[20,8],"ぱふぇ":[20,9],"しぇふ":[20,10],"すまーとふぉん":[20,11],"うぉんばっと":[20,12],"はっぴゃく":[20,13],"とぅくとぅく":[20,14],"とぅんかろん":[20,15],"Ink":[21,0],"Quail":[21,1],"Vegetable":[21,2],"るーれっと":[22,0],"るりかけす":[22,1],"がそりんすたんど":[22,2],"ぐらたん":[22,4],"ぐれーぷふるーつ":[22,5],"げんかん":[22,6],"げっぷ":[22,7],"ごみしゅうしゅうしゃ":[22,8],"ざぶとん":[22,9],"じどうはんばいき":[22,10],"ずきん":[22,11],"だんぷかー":[22,12],"でんしれんじ":[22,13],"どんぐり":[22,14],"ばいく":[22,15],"びーだま":[23,0],"ぶるどーざー":[23,1],"べると":[23,2],"ぼーと":[23,3],"ぱとかー":[23,4],"ぴーまん":[23,5],"ぷれぜんと":[23,6],"ぺっとぼとる":[23,7],"ぽっぷこーん":[23,8],"くれーんしゃ":[23,9],"こんくりーとみきさーしゃ":[23,10],"しょべるかー":[23,11],"すくーるばす":[23,12],"たんくろーりー":[23,13],"とらくたー":[23,14],"はしごしゃ":[23,15],"ふぉーくりふと":[24,0],"ほいーるろーだー":[24,1],"れっかーしゃ":[24,2],"ろーどろーらー":[24,3]};

Object.assign(wordDescriptions,{"あひる":"とりの なかま","るあー":"さかなを つる どうぐ","ちゅうしゃじょう":"くるまを とめる ばしょ","くれーんしゃ":"おもい ものを つりあげる くるま","こんくりーとみきさーしゃ":"こんくりーとを まぜて はこぶ くるま","しょべるかー":"つちを ほる くるま","すくーるばす":"こどもを がっこうへ はこぶ くるま","たんくろーりー":"えきたいを はこぶ くるま","とらくたー":"はたけを たがやす くるま","はしごしゃ":"たかい ところに のぼる くるま","ふぉーくりふと":"にもつを もちあげる くるま","ほいーるろーだー":"つちや すなを すくう くるま","れっかーしゃ":"うごけない くるまを はこぶ くるま","ろーどろーらー":"どうろを たいらにする くるま","ごみしゅうしゅうしゃ":"ごみを あつめる くるま","だんぷかー":"つちや すなを はこぶ くるま","ぶるどーざー":"つちを おして ならす くるま","とらっく":"にもつを はこぶ くるま","どんぐり":"きの み","がちょう":"とりの なかま","つる":"とりの なかま","まんぼう":"うみに すむ さかな","けむし":"ちょうや がの あかちゃん","もぐら":"つちの なかに すむ どうぶつ","ぬの":"ふくなどを つくる もの","けいと":"あみものに つかう いと","むぎ":"ぱんなどの もとに なる しょくぶつ","がそりんすたんど":"くるまに ねんりょうを いれる ばしょ"});
const revisedPresetImages={"るあー":"data:image/webp;base64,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","ちゅうしゃじょう":"data:image/webp;base64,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"};
/* Custom word cards: one shared local database for both alphabets. */
let customWords=[],wordDbPromise=null,wordEditKey=null,wordBusy=false;
const wordDrawHistory=new Map();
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
 if(id==='kana'&&['ゃ','ゅ','ょ','ー','ん'].includes(key)){
  for(const entries of Object.values(wordTables.kana))for(const item of entries)if(wordLabel(item[0]).includes(key)&&!pool.some(a=>a[0]===item[0]))pool.push(item);
 }
 const custom=customWords.filter(r=>customWordMatch(r,id,key)).map(r=>[r.name,'',r.value]);
 // Preset and custom cards remain separate.
 const all=[...pool,...custom];
 if(!draw||all.length<=3)return all;
 const shuffle=a=>{const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r};
 let pick=shuffle(all).slice(0,3);
 if(custom.length&&!pick.some(r=>r[2]))pick[2]=shuffle(custom)[0];
 const token=id+':'+key,signature=a=>a.map(r=>r[0]).sort().join('|');
 if(signature(pick)===wordDrawHistory.get(token)){
  const other=shuffle(all.filter(r=>!pick.includes(r)))[0];
  if(other){let index=pick.findIndex(r=>!r[2]||pick.filter(x=>x[2]).length>1||other[2]);if(index<0)index=0;pick[index]=other}
 }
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
async function wordImageFromFile(file){return AsobiSecurity.resize(file,256)}
async function wordImageFromData(value){
 if(!AsobiSecurity.storedImage(value)||value.length>8*1024*1024)throw Error('value は8MB以下の画像データURLにしてください');
 const parts=value.split(','),mime=parts[0].slice(5,-7),raw=atob(parts[1]),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return wordImageFromFile(new File([bytes],'word-image',{type:mime}));
}
async function refreshCustomWords(){
 customWords=await getWordRecords();renderCustomWordList();
 if(wordMode.kana)renderWordCards('kana');if(wordMode.abc)renderWordCards('abc');
}
function wordManagerStatus(message){$('wordManagerStatus').textContent=message}
function resetWordForm(){wordEditKey=null;$('wordCustomName').value='';$('wordCustomImage').value='';$('wordCustomSave').textContent='登録';$('wordCustomCancel').hidden=true}
function renderCustomWordList(){
 const list=$('wordCustomList');list.replaceChildren();
 $('wordCustomCount').textContent=customWords.length+' 枚';
 for(const record of customWords){
  const row=document.createElement('div');row.className='word-custom-row';
  const im=document.createElement('img');im.src=record.value;im.alt='';im.loading='lazy';row.append(im);
  const label=document.createElement('span');label.textContent=record.name;row.append(label);
  const edit=document.createElement('button');edit.type='button';edit.textContent='編集';edit.onclick=()=>{wordEditKey=record.key;$('wordCustomName').value=record.name;$('wordCustomImage').value='';$('wordCustomSave').textContent='保存';$('wordCustomCancel').hidden=false;$('wordCustomName').focus()};row.append(edit);
  const del=document.createElement('button');del.type='button';del.textContent='削除';del.onclick=()=>wordManagerRun(async()=>{if(!confirm(record.name+' を削除しますか？'))return;await saveWordRecords([],[record.key]);if(wordEditKey===record.key)resetWordForm();await refreshCustomWords();wordManagerStatus('削除しました')});row.append(del);list.append(row);
 }
}
async function wordManagerRun(fn){
 if(wordBusy)return;wordBusy=true;
 try{await fn()}catch(err){wordManagerStatus(err?.message||'処理に失敗しました')}finally{wordBusy=false}
}
function openWordManager(){resetWordForm();wordManagerStatus('');$('wordManager').showModal();wordManagerRun(refreshCustomWords)}
function initWordManager(){
 $('kanaWordManage').onclick=openWordManager;$('abcWordManage').onclick=openWordManager;
 $('wordManagerClose').onclick=()=>$('wordManager').close();
 $('wordCustomCancel').onclick=resetWordForm;
 $('wordCustomSave').onclick=()=>wordManagerRun(async()=>{
  const name=customWordName($('wordCustomName').value),key=customWordKey(name),file=$('wordCustomImage').files[0];
  const prior=customWords.find(r=>r.key===wordEditKey);
  if(!file&&!prior)throw Error('画像を選んでください');
  const existing=customWords.find(r=>r.key===key);
  if(customWords.length>=2000&&!prior&&!existing)throw Error('登録上限は2000枚です');
  const value=file?await wordImageFromFile(file):prior.value;
  await saveWordRecords([{key,name,value}],prior&&prior.key!==key?[prior.key]:[]);
  resetWordForm();await refreshCustomWords();wordManagerStatus('保存しました');
 });
 $('wordImport').onchange=()=>wordManagerRun(async()=>{
  const file=$('wordImport').files[0];$('wordImport').value='';if(!file)return;
  if(file.size>64*1024*1024)throw Error('JSONは64MB以下にしてください');
  const records=JSON.parse(await file.text());if(!Array.isArray(records)||!records.length||records.length>2000)throw Error('name と value の配列（1〜2000件）を指定してください');
  const staged=new Map();for(let i=0;i<records.length;i++){
   const r=records[i];if(!r||typeof r!=='object'||Array.isArray(r))throw Error((i+1)+'件目の形式が違います');
   const name=customWordName(r.name),key=customWordKey(name);wordManagerStatus('画像を確認中 '+(i+1)+'/'+records.length);
   // Last occurrence wins.
   staged.set(key,{key,name,value:await wordImageFromData(r.value)});
  }
  const overlap=[...staged.keys()].filter(k=>customWords.some(r=>r.key===k)).length;
  if(customWords.length+staged.size-overlap>2000)throw Error('登録上限は2000枚です');
  
  await saveWordRecords([...staged.values()]);await refreshCustomWords();wordManagerStatus(staged.size+'枚を登録しました');
 });
 $('wordExport').onclick=()=>wordManagerRun(async()=>{
  const records=await getWordRecords(),blob=new Blob([JSON.stringify(records.map(({name,value})=>({name,value})),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='asobi-custom-word-cards.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);wordManagerStatus(records.length+'枚を書き出しました');
 });
 refreshCustomWords().catch(()=>{});
}

function wordLabel(w){return w.replace(/（雹）$/,'')}
function wordDisplay(id,w){w=wordLabel(w);return id==='kana'?kanaValue(w):abcLower?w.toLowerCase():w;}
function renderWordCards(id){
 const panel=$(id+'Words');panel.hidden=!wordMode[id];if(!wordMode[id])return;
 panel.replaceChildren();const key=wordChoice[id];const heading=document.createElement('div');heading.className='word-heading';heading.textContent=wordDisplay(id,key)+' の ことば';panel.append(heading);const sound=document.createElement('button');sound.type='button';sound.className='word-sound';sound.textContent=speakEnabled?'🔊':'🔇';sound.setAttribute('aria-label','おと');sound.onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled&&'speechSynthesis'in window){speechQueueToken++;speechSynthesis.cancel()}sound.textContent=speakEnabled?'🔊':'🔇'};heading.append(sound);
 const cards=document.createElement('div');cards.className='word-cards';panel.append(cards);
 const items=wordItems(id,key);
 if(!items.length){const note=document.createElement('p');note.textContent='このもじの えカードは まだないよ';cards.append(note);return;}
 for(const [word,emoji,custom] of items){const group=document.createElement('div');group.className='word-card-group';const card=document.createElement('button');card.type='button';card.className='word-card';const img=wordImages[word],tile=wordAtlas[word];if(custom||revisedPresetImages[word]){const picture=document.createElement('img');picture.src=custom||revisedPresetImages[word];picture.alt='';picture.onerror=()=>{picture.remove()};card.append(picture)}else if(tile){const frame=document.createElement('span');frame.className='word-art';frame.setAttribute('aria-hidden','true');const picture=document.createElement('img');picture.src='./word-art/words-'+String(tile[0]).padStart(2,'0')+'.webp?v=2';picture.alt='';picture.style.left=-(tile[1]%4)*100+'%';picture.style.top=-Math.floor(tile[1]/4)*100+'%';picture.onerror=()=>{frame.replaceChildren();frame.className='word-picture';frame.textContent=emoji||'📖'};frame.append(picture);card.append(frame)}else if(img){const picture=document.createElement('img');picture.src='./'+img;picture.alt='';card.append(picture)}else{const picture=document.createElement('span');picture.className='word-picture';picture.textContent=emoji||'📖';picture.setAttribute('aria-hidden','true');card.append(picture)}
 const label=document.createElement('span');label.className='word-label';const shown=wordDisplay(id,word),needle=wordDisplay(id,key);const at=shown.toLowerCase().indexOf(needle.toLowerCase());if(at>=0){label.append(document.createTextNode(shown.slice(0,at)));const mark=document.createElement('strong');mark.textContent=shown.slice(at,at+needle.length);label.append(mark,document.createTextNode(shown.slice(at+needle.length)))}else label.textContent=shown;card.append(label);card.onclick=()=>id==='kana'?say(kanaValue(wordLabel(word))):abcSpeak(word);group.append(card);const detail=!custom&&wordDescriptions[word];if(detail){const explain=document.createElement('button');explain.type='button';explain.className='word-explain';explain.textContent=detail;explain.onclick=()=>say(detail);group.append(explain)}cards.append(group)}
}
function chooseWord(id,key){wordChoice[id]=key;renderWordCards(id);if(id==='kana')say(kanaValue(key));else abcSpeak(key);document.querySelectorAll('#'+id+'Grid button').forEach(b=>b.classList.toggle('word-selected',b.dataset.wordKey===key));}
function setWordMode(id,on){if(id==='kana'&&kanaRecording)return;wordMode[id]=on;const screenEl=$(id);screenEl.classList.toggle('word-mode',on);const toggle=$(id+'WordToggle');toggle.textContent=on?'もじあそび':'ことばあそび';toggle.setAttribute('aria-pressed',String(on));if(on)$(id+'DictationWrap').hidden=true;id==='kana'?renderKana():renderABC();}

/* Kana board: units preserve compound sounds as single deletable keys. */
const basicRows=['あかさたなはまやらわ','いきしちにひみーりを','うくすつぬふむゆる゛','えけせてねへめ　れ゜','おこそとのほもよろん'];
const voicedRows=['がざだばぱ','ぎじぢびぴ','ぐずづぶぷ','げぜでべぺ','ごぞどぼぽ'];
const combos=['きゃ','きゅ','きょ','しゃ','しゅ','しょ','ちゃ','ちゅ','ちょ','にゃ','にゅ','にょ','ひゃ','ひゅ','ひょ','みゃ','みゅ','みょ','りゃ','りゅ','りょ','ぎゃ','ぎゅ','ぎょ','じゃ','じゅ','じょ','びゃ','びゅ','びょ','ぴゃ','ぴゅ','ぴょ','ぢゃ','ぢゅ','ぢょ'];
let kanaTab='basic',katakana=false,kanaHiraHint=false,kanaUnits=[],kanaRecording=false,recognition=null;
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
 $('kanaText').textContent=str;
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
   b.disabled=kanaRecording||b.dataset.empty==='true'||(wordMode.kana&&b.classList.contains('kana-mark'))||(!wordMode.kana&&(full||(b.classList.contains('kana-mark')&&!kanaUnits.length)));
 });
 document.querySelectorAll('#kanaGrid button:disabled,#kanaSmall:disabled,#kanaLong:disabled').forEach(b=>b.setAttribute('aria-disabled','true'));
 document.querySelectorAll('#kanaGrid button:not(:disabled),#kanaSmall:not(:disabled),#kanaLong:not(:disabled)').forEach(b=>b.removeAttribute('aria-disabled'));
}
// Many iOS speech voices pronounce isolated small-ya/yu/yo kana as two
// separate syllables. Speak a familiar example word when a compound key is
// pressed; keep the actual letters on the board unchanged.
// For a compound-kana key, speak precisely the characters on its button.
function kanaSayUnit(s){say(kanaValue(s));}
function kanaAdd(s){if(kanaRecording)return;const remaining=20-Array.from(kanaString()).length;if(remaining<=0)return;const part=Array.from(s).slice(0,remaining).join('');if(!part)return;kanaUnits.push(toHira(part));kanaRefresh();kanaSayUnit(part)}
function renderKana(){const root=$('kanaGrid');root.replaceChildren();root.classList.toggle('small-mode',kanaTab==='small');const values=(kanaTab==='basic'||kanaTab==='small')?basicRows.join('').split(''):kanaTab==='voiced'?voicedRows.map(r=>r.padEnd(10,'　')).join('').split(''):combos;values.forEach(ch=>{const b=document.createElement('button');if(kanaTab==='small'){const smallMap={つ:'っ',や:'ゃ',ゆ:'ゅ',よ:'ょ',あ:'ぁ',い:'ぃ',う:'ぅ',え:'ぇ',お:'ぉ'};ch=smallMap[ch]||'　'}if(ch==='　'){b.disabled=true;b.dataset.empty='true';b.textContent='';}else{b.textContent=kanaValue(ch);if(katakana&&kanaHiraHint&&toKata(ch)!==ch){const hint=document.createElement('span');hint.className='kana-hira-hint';hint.textContent=toHira(ch);hint.setAttribute('aria-hidden','true');b.append(hint)}if(ch==='っ'||ch==='ー'||ch==='゛'||ch==='゜')b.classList.add('kana-special');if(ch==='゛'||ch==='゜'){b.classList.add('kana-mark');b.onclick=()=>kanaMark(ch)}else b.onclick=()=>kanaAdd(ch);b.dataset.wordKey=ch;if(wordMode.kana){b.onclick=()=>chooseWord('kana',ch);b.classList.toggle('word-selected',wordChoice.kana===ch)}}root.append(b)});if(wordMode.kana&&!Array.from(root.children).some(b=>b.dataset.wordKey===wordChoice.kana)){const first=Array.from(root.children).find(b=>wordItems('kana',b.dataset.wordKey,false).length);if(first){wordChoice.kana=first.dataset.wordKey;first.classList.add('word-selected')}}document.querySelectorAll('[data-kana-tab]').forEach(b=>b.classList.toggle('chosen',b.dataset.kanaTab===kanaTab));kanaRefresh();renderWordCards('kana')}
document.querySelectorAll('[data-kana-tab]').forEach(b=>b.onclick=()=>{kanaTab=b.dataset.kanaTab;renderKana()});

$('kanaScript').onclick=()=>{katakana=!katakana;renderKana()};
$('kanaHiraToggle').onclick=()=>{kanaHiraHint=!kanaHiraHint;renderKana()};
$('kanaSmall').onclick=()=>kanaAdd('っ');
$('kanaLong').onclick=()=>kanaAdd('ー');
$('kanaDelete').onclick=()=>{if(kanaRecording)return;kanaUnits.pop();kanaRefresh()};
$('kanaClear').onclick=()=>{if(kanaRecording)return;kanaUnits=[];kanaRefresh()};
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
$('kanaSound').onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled)speechSynthesis?.cancel();kanaRefresh()};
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
 const part=Array.from(text).slice(0,rest).join('');
 if(!part)return false;
 kanaUnits.push(part);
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
 if(e.key==='Enter'){e.preventDefault();$('kanaDictationAdd').click();}
});
$('kanaMic').onclick=()=>{
 if(kanaRecording){stopKanaRecognition();return;}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){
  kanaMicMessage='ブラウザの音声認識は未対応。キーボードの🎤をつかってね';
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
    'not-allowed':'マイクの許可が必要だよ',
    'service-not-allowed':'このブラウザでは認識できないよ',
    'audio-capture':'マイクが見つからないよ',
    'network':'音声認識につながらないよ',
    'no-speech':'こえが きこえなかったよ',
    'aborted':''
  };
  kanaMicMessage=info[code]||'音声を ききとれなかったよ';
  kanaRecording=false;kanaInterimText='';kanaRefresh();
  if(code!=='aborted'&&code!=='no-speech')$('kanaDictationOpen').hidden=false;
 };
 current.onend=()=>{
  if(recognition!==current)return;
  kanaRecording=false;kanaInterimText='';
  if(!gotResult&&!errorMessage)kanaMicMessage='ききとれなかったよ。もういちど おしてね';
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
/* Trace levels. Draw only on Apple Pencil pointer events. */
const traceCanvas=$('traceCanvas'),tx=traceCanvas.getContext('2d');const traceInk=document.createElement('canvas');traceInk.width=traceInk.height=600;const ix=traceInk.getContext('2d',{willReadFrequently:true});const traceTarget=document.createElement('canvas');traceTarget.width=traceTarget.height=600;const mx=traceTarget.getContext('2d',{willReadFrequently:true});let traceLevel=1,traceIndex=0,traceOptions=[],traceActive=false,tracePrev=null,tracePath=null,traceProgress=0;
const traceDefs={1:[['まっすぐ','M 95 300 L 505 300'],['たて','M 300 90 L 300 510'],['ジグザグ','M 90 150 L 210 430 L 330 150 L 450 430']],2:[['なみ','M 70 320 Q 160 110 250 320 T 430 320 T 530 320'],['カーブ','M 110 480 Q 50 90 490 125'],['ぐるぐる','M 300 300 C 120 110 80 460 300 470 C 540 480 550 140 310 125']],3:[['まる','M 300 110 A 190 190 0 1 1 299 110'],['さんかく','M 300 100 L 510 470 L 90 470 Z'],['しかく','M 125 125 L 475 125 L 475 475 L 125 475 Z'],['ほし','M 300 90 L 360 250 L 530 250 L 390 355 L 450 525 L 300 420 L 150 525 L 210 355 L 70 250 L 240 250 Z'],['ハート','M 300 480 C 130 330 60 240 155 150 C 220 90 280 140 300 190 C 340 90 440 100 480 180 C 540 290 400 410 300 480 Z']]};
function renderTraceManage(){const root=$('traceManage');root.replaceChildren();traceItems.forEach(it=>makeTile(root,it.data,()=>{},async()=>{await exOp('trace','readwrite',s=>s.delete(it.id));await refreshExtra()}))}
$('traceFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{const data=normalizedImage(await loadPicture(file),true);await exOp('trace','readwrite',s=>s.put({id:exId(),data}));await refreshExtra()}catch(err){alert('登録できませんでした')}};
document.querySelectorAll('[data-trace-level]').forEach(b=>b.onclick=()=>{traceLevel=Number(b.dataset.traceLevel);traceIndex=0;if(traceLevel<=3){traceOptions=traceDefs[traceLevel].map(([label,path])=>({label,path}));traceStart()}else{traceOptions=traceLevel===4?[...'あいうえおかきくけこさしすせそ'].map(ch=>({label:ch,image:kanaArt(ch)})).concat(['はな','たいよう','おうち','くるま'].map((n,i)=>({label:n,image:simpleArt(['flower','sun','house','car'][i])}))):traceItems.map((it,i)=>({label:'おてほん '+(i+1),image:it.data}));const root=$('traceTiles');root.replaceChildren();traceOptions.forEach((it,i)=>makeTile(root,it.image,()=>{traceIndex=i;traceStart()}));$('traceGalleryTitle').textContent=traceLevel===4?'もじと え':'じゆうなぞり';$('traceGalleryHelp').textContent=traceLevel===5?'🔒 を3びょう おして おてほんを とうろくできるよ':'';show('traceGallery')}});
function traceStart(){document.getElementById('traceCar').style.display='none';traceActive=false;traceProgress=0;tracePrev=null;ix.clearRect(0,0,600,600);const o=traceOptions[traceIndex];$('traceLabel').textContent=o.label;traceDrawBase();show('tracing')}
function traceDrawBase(){const o=traceOptions[traceIndex];ix.clearRect(0,0,600,600);mx.clearRect(0,0,600,600);tx.fillStyle='white';tx.fillRect(0,0,600,600);if(o.path){const path=new Path2D(o.path);tracePath=path;tx.lineWidth=44;tx.lineCap='round';tx.lineJoin='round';tx.strokeStyle='#c4cbd0';tx.stroke(path);tx.setLineDash([3,25]);tx.lineWidth=8;tx.strokeStyle='#fff9d5';tx.stroke(path);tx.setLineDash([]);mx.lineWidth=13;mx.lineCap='round';mx.lineJoin='round';mx.strokeStyle='#000';mx.stroke(path)}else{tracePath=null;const im=new Image();im.onload=()=>{if(o===traceOptions[traceIndex]){tx.globalAlpha=.23;tx.drawImage(im,0,0,600,600);tx.globalAlpha=1;mx.drawImage(im,0,0,600,600);const d=mx.getImageData(0,0,600,600);for(let k=0;k<d.data.length;k+=4){const gray=(d.data[k]+d.data[k+1]+d.data[k+2])/3;d.data[k]=d.data[k+1]=d.data[k+2]=0;d.data[k+3]=gray<175?255:0}mx.putImageData(d,0,0)}};im.src=o.image}$('traceStatus').textContent='Apple Pencilで なぞってね'}
traceCanvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='pen'){$('traceStatus').textContent='Apple Pencilを つかってね';return}e.preventDefault();traceCanvas.setPointerCapture(e.pointerId);traceActive=true;tracePrev=pointOnCanvas(e,traceCanvas);traceCarAt(tracePrev)});
traceCanvas.addEventListener('pointermove',e=>{if(!traceActive||e.pointerType!=='pen')return;e.preventDefault();const p=pointOnCanvas(e,traceCanvas);if(tracePath){const d=mx.getImageData(Math.max(0,Math.min(599,Math.round(p.x))),Math.max(0,Math.min(599,Math.round(p.y))),1,1).data;let near=d[3]>50; if(!near){for(let a=-18;a<=18&&!near;a+=6)for(let c=-18;c<=18;c+=6){let xx=Math.round(p.x)+a,yy=Math.round(p.y)+c;if(xx>=0&&xx<600&&yy>=0&&yy<600&&mx.getImageData(xx,yy,1,1).data[3]>50){near=true;break}}}if(!near){$('traceStatus').textContent='みちに もどってね';tracePrev=p;return}}tx.beginPath();tx.moveTo(tracePrev.x,tracePrev.y);tx.lineTo(p.x,p.y);tx.lineWidth=7;tx.lineCap='round';tx.strokeStyle='#f45b48';tx.stroke();ix.beginPath();ix.moveTo(tracePrev.x,tracePrev.y);ix.lineTo(p.x,p.y);ix.lineWidth=17;ix.lineCap='round';ix.strokeStyle='#000';ix.stroke();traceProgress+=Math.hypot(p.x-tracePrev.x,p.y-tracePrev.y);tracePrev=p;traceCarAt(p);if(traceProgress>440)$('traceStatus').textContent='✨ たくさん かけたね！'});
['pointerup','pointercancel'].forEach(ev=>traceCanvas.addEventListener(ev,()=>{traceActive=false;tracePrev=null}));
function traceCarAt(p){let car=document.getElementById('traceCar');if(!car)return;const r=traceCanvas.getBoundingClientRect();car.style.left=(traceCanvas.offsetLeft+p.x/600*r.width-20)+'px';car.style.top=(traceCanvas.offsetTop+p.y/600*r.height-20)+'px';car.style.display='block'}
function traceJudge(){
 // Compare sampled reference ink with the child's strokes, with generous 20px tolerance.
 const reference=mx.getImageData(0,0,600,600).data, drawn=ix.getImageData(0,0,600,600).data;
 let targets=0,matched=0;const stride=5;
 for(let y=10;y<590;y+=stride)for(let x=10;x<590;x+=stride){const k=(y*600+x)*4;if(reference[k+3]<100)continue;targets++;let found=false;
 for(let dy=-20;dy<=20&&!found;dy+=5)for(let dx=-20;dx<=20;dx+=5){if(dx*dx+dy*dy>400)continue;const xx=x+dx,yy=y+dy;if(xx>=0&&xx<600&&yy>=0&&yy<600&&drawn[(yy*600+xx)*4+3]>30){found=true;break}}
 if(found)matched++}
 const ratio=targets?matched/targets:0;const good=ratio>=.48;
 $('traceStatus').textContent=good?'🌟 できたね！':'💛 あとちょっと！';
 traceChime(good);
 if(good){traceCelebrate();traceClap()}
}
function traceClap(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const a=new A(),len=Math.floor(a.sampleRate*.095),buf=a.createBuffer(1,len,a.sampleRate),data=buf.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,1.6);[0,.12,.27,.40,.57,.71].forEach((d,i)=>{const src=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain();src.buffer=buf;filter.type='highpass';filter.frequency.value=750;gain.gain.value=.13+(i%3)*.025;src.connect(filter);filter.connect(gain);gain.connect(a.destination);src.start(a.currentTime+d)});setTimeout(()=>a.close(),1600)}catch(e){}}
function traceCelebrate(){const area=$('tracing');const layer=document.createElement('div');layer.className='trace-confetti-layer';const shapes=['🎊','✨','🎉','🟡','🩷','💛','🟢','🔵'];for(let i=0;i<46;i++){const bit=document.createElement('span');bit.className='trace-confetti';bit.textContent=shapes[i%shapes.length];bit.style.left=(i*37%100)+'%';bit.style.animationDelay=(i%11*.08)+'s';bit.style.animationDuration=(2+(i%5)*.2)+'s';layer.append(bit)}area.append(layer);setTimeout(()=>layer.remove(),4000)}
function traceChime(good){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const a=new A();const notes=good?[523.25,659.25,783.99]:[392,440];notes.forEach((hz,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.13;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.11,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.24)});setTimeout(()=>a.close(),850)}catch(e){}}
$('traceDone').onclick=traceJudge;
$('traceReset').onclick=()=>{ix.clearRect(0,0,600,600);traceProgress=0;traceDrawBase()};$('traceNext').onclick=()=>{traceIndex=(traceIndex+1)%traceOptions.length;traceStart()};
/* Navigation safety: unsaved paint is discarded only after confirmation. */
const oldBack=goBack;goBack=function(){if(screen==='coloring'&&!confirm('ぬりえを おわる？ ぬったいろは きえるよ'))return;if(screen==='kana'){kanaUnits=[];recognition?.stop();kanaRecording=false;try{speechSynthesis.cancel()}catch(e){}}if(screen==='tracing'&&traceLevel<=3){show('traceMenu');return}oldBack()};
$('back').onclick=()=>goBack();
window.addEventListener('pagehide',()=>{kanaUnits=[];recognition?.stop()});
renderColors();exOpen().then(d=>{exdb=d;refreshExtra()}).catch(()=>{renderColors();console.warn('画像登録は利用できませんが、ぬりえは遊べます')});

/* Shared short button tap sound, independent of speech playback. */
let uiAudio=null;
function uiTap(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;uiAudio=uiAudio||new A();if(uiAudio.state==='suspended')uiAudio.resume();const t=uiAudio.currentTime,o=uiAudio.createOscillator(),g=uiAudio.createGain();o.type='sine';o.frequency.setValueAtTime(730,t);o.frequency.exponentialRampToValueAtTime(940,t+.065);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.105);o.connect(g);g.connect(uiAudio.destination);o.start(t);o.stop(t+.11)}catch(e){}}
document.addEventListener('pointerdown',e=>{const b=e.target.closest('button,.add-btn');if(b&&!b.disabled)uiTap()},{passive:true});

// v9: update application assets without deleting the child's saved drawings/puzzles.
(function(){
 const btn=document.getElementById('appUpdate'),status=document.getElementById('updateStatus');
 if(!btn)return;
 btn.addEventListener('click',async()=>{
  btn.disabled=true;status.textContent='こうしんを かくにんちゅう…';
  try{
   if('serviceWorker' in navigator){
    const reg=await navigator.serviceWorker.getRegistration();
    if(reg){await reg.update();if(reg.waiting)reg.waiting.postMessage({type:'SKIP_WAITING'});}
   }
   // Only remove the application's own offline caches; do not touch IndexedDB or local storage.
   if('caches' in window){
    const names=await caches.keys();
    await Promise.all(names.filter(n=>n.startsWith('asobi-v')||n.startsWith('asobi-ice-v')||n.startsWith('asobi-land-')).map(n=>caches.delete(n)));
   }
   status.textContent='よみこみなおします';
   const u=new URL(location.href);u.searchParams.set('refresh',String(Date.now()));
   location.replace(u.href);
  }catch(e){status.textContent='こうしんできませんでした。ネットをかくにんしてね';btn.disabled=false;}
 });
})();

// v13: save requires a deliberate 1-second hold, preventing accidental share dialogs.
(()=>{const b=$('paintSave'),perform=b.onclick;let timer=null,armed=false; b.onclick=null; b.textContent='📷 1びょう おして ほぞん';b.addEventListener('pointerdown',e=>{e.preventDefault();armed=true;b.style.filter='brightness(.8)';timer=setTimeout(()=>{if(armed){armed=false;b.style.filter='';perform()}},1000)});const cancel=()=>{armed=false;clearTimeout(timer);b.style.filter=''};['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,cancel));})();

/* English alphabet board with the same compose-and-read interaction. */
let abcLower=false,abcUnits=[];
let abcInputMessage='';
function abcSpeak(s){if(!speakEnabled||!('speechSynthesis'in window)||!s)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='en-US';u.rate=.86;const vs=speechSynthesis.getVoices();const voice=vs.find(v=>v.lang==='en-US'&&v.localService)||vs.find(v=>v.lang.startsWith('en'));if(voice)u.voice=voice;speechSynthesis.speak(u)}catch(e){}}
function abcRefresh(){ $('abcText').textContent=abcLower?abcUnits.join('').toLowerCase():abcUnits.join('').toUpperCase();$('abcText').scrollLeft=$('abcText').scrollWidth;$('abcSound').textContent=speakEnabled?'🔊':'🔇';$('abcStatus').textContent=abcUnits.length>=40?'40もじまでだよ':abcInputMessage;for(const b of $('abcGrid').querySelectorAll('button'))b.disabled=(!wordMode.abc&&abcUnits.length>=40)||b.dataset.empty==='true';}
function renderABC(){const root=$('abcGrid');root.replaceChildren();for(let n=0;n<30;n++){const b=document.createElement('button');if(n<26){const letter=String.fromCharCode((abcLower?97:65)+n);b.setAttribute('aria-label',letter);for(const lower of [false,true]){const span=document.createElement('span');span.textContent=String.fromCharCode((lower?97:65)+n);span.className=lower===abcLower?'abc-primary':'abc-secondary';span.setAttribute('aria-hidden','true');b.append(span)}b.dataset.wordKey=letter.toUpperCase();b.classList.toggle('word-selected',wordMode.abc&&wordChoice.abc===b.dataset.wordKey);b.onclick=()=>{if(wordMode.abc){chooseWord('abc',letter.toUpperCase());return}if(abcUnits.length<40){abcUnits.push(letter);abcRefresh();abcSpeak(letter.toUpperCase())}}}else{b.dataset.empty='true';b.disabled=true;}root.append(b)}$('abcScript').textContent=abcLower?'小 こもじ abc':'大 おおもじ ABC';abcRefresh();renderWordCards('abc')}
$('openABC').onclick=()=>{setWordMode('abc',false);show('abc')};$('abcScript').onclick=()=>{abcLower=!abcLower;renderABC()};$('abcDelete').onclick=()=>{abcUnits.pop();abcRefresh()};$('abcClear').onclick=()=>{abcUnits=[];abcRefresh()};$('abcPlay').onclick=()=>abcSpeak(abcUnits.join(' ').toUpperCase());$('abcSound').onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled&&'speechSynthesis'in window)speechSynthesis.cancel();abcRefresh()};

$('abcDictationOpen').onclick=()=>{const field=$('abcDictation');$('abcDictationWrap').hidden=false;field.focus()};
$('abcDictationAdd').onclick=()=>{const field=$('abcDictation');const letters=field.value.normalize('NFKC').replace(/[^a-zA-Z]/g,'');if(!letters){abcInputMessage='ABCの もじを いれてね';abcRefresh();return}abcUnits.push(...Array.from(letters).slice(0,40-abcUnits.length));abcInputMessage='';field.value='';$('abcDictationWrap').hidden=true;abcRefresh()};
$('abcDictation').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('abcDictationAdd').click()}});

$('kanaWordToggle').onclick=()=>setWordMode('kana',!wordMode.kana);
$('abcWordToggle').onclick=()=>setWordMode('abc',!wordMode.abc);

initWordManager();

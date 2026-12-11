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
const wordTables={"kana":{"あ":[["あり","🐜"],["あひる","🦆"],["あいす","🍨"]],"い":[["いちご","🍓"],["いぬ","🐶"],["いす","🪑"]],"う":[["うさぎ","🐰"],["うし","🐄"],["うみ","🌊"]],"え":[["えび","🦐"],["えんぴつ","✏️"],["えほん","📖"]],"お":[["おにぎり","🍙"],["おかし","📖"],["おれんじ","📖"]],"か":[["かさ","☂️"],["かめ","🐢"],["かに","🦀"]],"き":[["きりん","🦒"],["きつね","🦊"],["きのこ","🍄"]],"く":[["くるま","🚗"],["くま","🐻"],["くつ","👟"],["くれーんしゃ","📖"]],"け":[["けーき","🍰"],["けむし","🐛"],["けいと","🧶"]],"こ":[["こあら","🐨"],["こっぷ","🥛"],["こいのぼり","🎏"],["こんくりーとみきさーしゃ","📖"]],"さ":[["さかな","🐟"],["さる","🐒"],["さくら","🌸"]],"し":[["しろくま","🐻‍❄️"],["しまうま","🦓"],["しんかんせん","🚄"],["しょべるかー","📖"]],"す":[["すいか","🍉"],["すずめ","🐦"],["すぷーん","🥄"],["すくーるばす","📖"]],"せ":[["せみ","🦗"],["せんべい","📖"],["せっけん","🧼"]],"そ":[["そら","☁️"],["そふとくりーむ","🍦"],["そり","🛷"]],"た":[["たこ","🐙"],["たまご","🥚"],["たぬき","🦝"],["たんくろーりー","📖"]],"ち":[["ちょうちょ","🦋"],["ちーず","🧀"],["ちゅーりっぷ","🌷"]],"つ":[["つき","🌙"],["つる","🐦"],["つみき","🧱"]],"て":[["てぶくろ","🧤"],["てんとうむし","🐞"],["て","🖐️"]],"と":[["とまと","🍅"],["とら","🐯"],["とけい","⏰"],["とらくたー","📖"]],"な":[["なす","🍆"],["なし","🍐"],["なみ","🌊"]],"に":[["にんじん","🥕"],["にじ","🌈"],["にく","🥩"]],"ぬ":[["ぬいぐるみ","🧸"],["ぬりえ","🖍️"],["ぬの","🧵"]],"ね":[["ねこ","🐱"],["ねずみ","🐭"],["ねぎ","🌱"]],"の":[["のり","🍙"],["のこぎり","🪚"],["のーと","📖"]],"は":[["はな","🌷"],["はさみ","✂️"],["はち","🐝"],["はしごしゃ","📖"]],"ひ":[["ひこうき","✈️"],["ひよこ","🐤"],["ひまわり","🌻"]],"ふ":[["ふね","🚢"],["ふうせん","🎈"],["ふくろう","🦉"],["ふぉーくりふと","📖"]],"へ":[["へび","🐍"],["へりこぷたー","🚁"],["へるめっと","⛑️"]],"ほ":[["ほし","⭐"],["ほっとけーき","🥞"],["ほうき","🧹"],["ほいーるろーだー","📖"]],"ま":[["まんぼう","🐟"],["まめ","🫘"],["まくら","🛏️"]],"み":[["みかん","🍊"],["みず","💧"],["みみ","👂"]],"む":[["むし","🐛"],["むぎ","🌾"],["むらさき","🟣"]],"め":[["めがね","👓"],["めろん","🍈"],["め","👁️"]],"も":[["もも","🍑"],["もぐら","🐾"],["もり","🌳"]],"や":[["やぎ","🐐"],["やま","⛰️"],["やきいも","🍠"]],"ゆ":[["ゆき","⛄"],["ゆび","👆"],["ゆびわ","💍"]],"よ":[["よっと","⛵"],["よる","🌙"],["よーぐると","🥣"]],"ら":[["らいおん","🦁"],["らっぱ","🎺"],["らーめん","🍜"]],"り":[["りんご","🍎"],["りす","🐿️"],["りぼん","🎀"]],"る":[["るーれっと","📖"],["るびー","💎"],["るあー","🎣"]],"れ":[["れもん","🍋"],["れいぞうこ","🧊"],["れっしゃ","🚃"],["れっかーしゃ","📖"]],"ろ":[["ろけっと","🚀"],["ろうそく","🕯️"],["ろぼっと","🤖"],["ろーどろーらー","📖"]],"わ":[["わに","🐊"],["わたあめ","🍭"],["わさび","📖"],["わっふる","📖"]],"を":[["ほんをよむ","📖"],["りんごをたべる","🍎"],["くるまをあらう","📖"]],"ん":[],"が":[["がちょう","🪿"],["がいこつ","📖"],["がそりんすたんど","📖"]],"ぎ":[["ぎたー","🎸"],["ぎゅうにゅう","🥛"],["ぎょうざ","📖"]],"ぐ":[["ぐみ","🍬"],["ぐらたん","📖"],["ぐれーぷふるーつ","📖"]],"げ":[["げーむ","🎮"],["げんかん","📖"],["げっぷ","📖"]],"ご":[["ごりら","🦍"],["ごはん","🍚"],["ごみしゅうしゅうしゃ","📖"]],"ざ":[["ざりがに","🦞"],["ざっし","📖"],["ざぶとん","📖"]],"じ":[["じてんしゃ","🚲"],["じどうしゃ","🚗"],["じどうはんばいき","📖"]],"ず":[["ずぼん","👖"],["ずかん","📖"],["ずきん","📖"]],"ぜ":[["ぜりー","🍮"],["かぜ","📖"],["ぜんまい","📖"]],"ぞ":[["ぞう","🐘"],["れいぞうこ","🧊"],["ぞうきん","📖"]],"だ":[["だいこん","📖"],["だんご","🍡"],["だんぷかー","📖"]],"ぢ":[["はなぢ","🩸"],["ちぢみ","📖"],["ちぢれめん","📖"]],"づ":[["みかづき","🌙"],["かたづけ","📖"],["かんづめ","📖"]],"で":[["でんしゃ","🚃"],["でんわ","☎️"],["でんしれんじ","📖"]],"ど":[["どーなつ","🍩"],["どらむ","🥁"],["どんぐり","📖"]],"ば":[["ばなな","🍌"],["ばす","🚌"],["ばいく","📖"]],"び":[["びん","🫙"],["びすけっと","🍪"],["びーだま","📖"]],"ぶ":[["ぶどう","🍇"],["ぶた","🐷"],["ぶるどーざー","📖"]],"べ":[["べっど","🛏️"],["べんとう","🍱"],["べると","📖"]],"ぼ":[["ぼーる","⚽"],["ぼうし","🧢"],["ぼーと","📖"]],"ぱ":[["ぱん","🍞"],["ぱんだ","🐼"],["ぱとかー","📖"]],"ぴ":[["ぴあの","🎹"],["ぴざ","🍕"],["ぴーまん","📖"]],"ぷ":[["ぷりん","🍮"],["ぷーる","🏊"],["ぷれぜんと","📖"]],"ぺ":[["ぺん","✒️"],["ぺんぎん","🐧"],["ぺっとぼとる","📖"]],"ぽ":[["ぽすと","📮"],["ぽてと","🍟"],["ぽっぷこーん","📖"]],"きゃ":[["きゃべつ","🥬"],["きゃんでぃ","🍬"],["きゃんぷ","📖"]],"きゅ":[["きゅうり","🥒"],["きゅうきゅうしゃ","🚑"],["きゅうしょく","📖"]],"きょ":[["きょうりゅう","🦕"],["きょうそう","📖"],["きょうだい","📖"]],"しゃ":[["しゃしん","📷"],["しゃべる","🗣️"],["しゃぼんだま","📖"]],"しゅ":[["しゅりけん","🥷"],["しゅうまい","📖"],["しゅいろ","📖"]],"しょ":[["しょくぱん","🍞"],["しょうぼうしゃ","📖"],["しょうゆ","📖"]],"ちゃ":[["ちゃわん","🍚"],["ちゃわんむし","📖"],["ちゃいろ","📖"]],"ちゅ":[["ちゅーりっぷ","🌷"],["ちゅうしゃ","📖"],["ちゅうしゃじょう","📖"]],"ちょ":[["ちょうちょ","🦋"],["ちょこれーと","🍫"],["ちょうちんあんこう","📖"]],"にゃ":[["にゃんこ","🐱"],["こんにゃく","📖"],["はんにゃ","📖"]],"にゅ":[["にゅうよく","📖"],["にゅうぎゅう","📖"],["にゅうどうぐも","📖"]],"にょ":[["にょっき","📖"]],"ひゃ":[["ひゃく","💯"],["ひゃくえん","📖"],["ひゃっきん","📖"]],"ひゅ":[["ひゅうがなつ","📖"]],"ひょ":[["ひょう","🐆"],["ひょう（雹）","📖"],["ひょうたん","📖"]],"みゃ":[],"みゅ":[["みゅーじっく","🎵"],["みゅーじあむ","📖"],["みゅーじかる","📖"]],"みょ":[["みょうが","🌱"]],"りゃ":[["りゃま","📖"]],"りゅ":[["りゅう","🐉"],["りゅうせい","📖"],["りゅうひょう","📖"]],"りょ":[["りょこう","🧳"],["りょうり","📖"],["りょうて","📖"]],"ぎゃ":[["ぎゃらりー","📖"],["ぎゃく","📖"],["ぎゃっこう","📖"]],"ぎゅ":[["ぎゅうにゅう","🥛"],["ぎゅうにく","📖"],["ぎゅうどん","📖"]],"ぎょ":[["ぎょうざ","🥟"],["ぎょうれつ","📖"],["ぎょにくそーせーじ","📖"]],"じゃ":[["じゃがいも","🥔"],["じゃむ","📖"],["じゃぐち","📖"]],"じゅ":[["じゅーす","🧃"],["じゅうでん","📖"],["しんじゅ","📖"]],"じょ":[["じょうろ","🚿"],["じょうききかんしゃ","📖"],["まじょ","📖"]],"びゃ":[["びゃくや","🌅"]],"びゅ":[["びゅっふぇ","📖"]],"びょ":[["びょういん","🏥"]],"ぴゅ":[["こんぴゅーたー","📖"]],"ぴょ":[["かんぴょう","📖"],["いっぴょう","📖"]],"っ":[["こっぷ","🥛"],["とらっく","📖"],["ほっとけーき","🥞"]],"ゃ":[["おもちゃ","📖"],["きゃべつ","🥬"],["かぼちゃ","📖"]],"ゅ":[],"ょ":[],"ぁ":[["ふぁみりー","📖"],["ふぁすなー","📖"],["ぐぁば","📖"]],"ぃ":[["はろうぃん","📖"],["てぃっしゅ","📖"],["てぃーかっぷ","📖"]],"ぇ":[["ふぇりー","⛴️"],["ぱふぇ","📖"],["しぇふ","📖"]],"ぉ":[["ふぉーく","🍴"],["すまーとふぉん","📖"],["うぉんばっと","📖"]],"ー":[],"ぴゃ":[["はっぴゃく","📖"]],"ぅ":[["とぅくとぅく","📖"],["とぅんかろん","📖"]]},"abc":{"A":[["Apple","🍎"],["Ant","🐜"],["Airplane","✈️"]],"B":[["Banana","🍌"],["Bear","🐻"],["Bus","🚌"]],"C":[["Cat","🐱"],["Car","🚗"],["Cake","🍰"]],"D":[["Dog","🐶"],["Duck","🦆"],["Donut","🍩"]],"E":[["Elephant","🐘"],["Egg","🥚"],["Eye","👁️"]],"F":[["Fish","🐟"],["Fox","🦊"],["Flower","🌷"]],"G":[["Grapes","🍇"],["Goat","🐐"],["Guitar","🎸"]],"H":[["Hat","🧢"],["Horse","🐴"],["House","🏠"]],"I":[["Ice cream","🍦"],["Ice","🧊"],["Ink","📖"]],"J":[["Juice","🧃"],["Jellyfish","🪼"],["Jacket","🧥"]],"K":[["Kite","🪁"],["Key","🔑"],["Koala","🐨"]],"L":[["Lion","🦁"],["Lemon","🍋"],["Leaf","🍃"]],"M":[["Monkey","🐒"],["Milk","🥛"],["Moon","🌙"]],"N":[["Nest","🪺"],["Nose","👃"],["Notebook","📓"]],"O":[["Orange","🍊"],["Octopus","🐙"],["Owl","🦉"]],"P":[["Panda","🐼"],["Pizza","🍕"],["Penguin","🐧"]],"Q":[["Queen","👑"],["Quail","📖"],["Question","❓"]],"R":[["Rabbit","🐰"],["Rainbow","🌈"],["Rocket","🚀"]],"S":[["Strawberry","🍓"],["Sun","☀️"],["Star","⭐"]],"T":[["Turtle","🐢"],["Train","🚃"],["Tiger","🐯"]],"U":[["Umbrella","☂️"],["Unicorn","🦄"],["Up","⬆️"]],"V":[["Vegetable","📖"],["Violin","🎻"],["Volcano","🌋"]],"W":[["Whale","🐋"],["Water","💧"],["Watch","⌚"]],"X":[["X-ray","🩻"],["Xylophone","🎶"]],"Y":[["Yo-yo","🪀"],["Yacht","⛵"],["Yellow","🟡"]],"Z":[["Zebra","🦓"],["Zoo","🦒"],["Zipper","🤐"]]}};
const wordDescriptions={"びゃくや":"おひさまが しずまない よる","びゅっふぇ":"すきな りょうりを じぶんで えらぶ しょくじ","りゅう":"むかしの おはなしに でてくる いきもの","りゅうせい":"よぞらを ながれる ほし","りゅうひょう":"うみに うかんで ながれる こおり","ひょう":"（豹）くろい もようの ある おおきな ねこ","ひょう（雹）":"（雹）そらから ふる こおりの つぶ","ひょうたん":"まんなかが くびれた み","ぎゃらりー":"えを かざる ばしょ","ぎゃく":"はんたいの むき","ぎゃっこう":"ひかりが うしろから あたること","きょうそう":"はやさや かちまけを きそうこと","きょうだい":"おなじ おやの こどもたち","かんぴょう":"ゆうがおの みを ほそく むいて ほしたもの","いっぴょう":"とうひょうの ひとりぶんの ひょう","にゅうよく":"おふろに はいること","にゅうぎゅう":"ちちを しぼるために そだてる うし","にゅうどうぐも":"なつによく みられる おおきな くも","しゅいろ":"すこし おれんじがかった あか","はんにゃ":"おにのような かおの のうのおめん","ひゃっきん":"100えんの しょうひんが おおい おみせ","みゅーじあむ":"はくぶつかんや びじゅつかん","みゅーじかる":"うたや おどりの ある おしばい","じゅうでん":"でんきを ためること","しんじゅ":"かいの なかで できる ほうせき","じょうききかんしゃ":"じょうきの ちからで はしる きかんしゃ","ぐぁば":"あたたかい くにで そだつ くだもの","とぅんかろん":"くりーむを たっぷり はさんだ かんこくの まかろん","とぅくとぅく":"さんりんの ちいさな じどうしゃ","にょっき":"じゃがいもなどで つくる いたりあの りょうり","ひゅうがなつ":"きいろい みかんの なかま","りゃま":"ながい くびの らくだの なかま","ちょうちんあんこう":"あたまに ひかる つのが ある さかな","ぜんまい":"まるく まいた めの でる さんさい","ちぢれめん":"くねくね した めん","はっぴゃく":"800","ひゃくえん":"100えん","はろうぃん":"かそうを たのしむ ぎょうじ","うぉんばっと":"おーすとらりあに すむ どうぶつ","ぎょにくそーせーじ":"さかなの すりみで つくる そーせーじ","みょうが":"かおりの よい やさい","しゅりけん":"にんじゃが つかう どうぐ","はなぢ":"はなから でる ち","ちぢみ":"こむぎこなどで つくる かんこくの りょうり","Quail":"うずら","Ink":"いんく","Vegetable":"やさい"};
const wordImages={'いちご':'ai-strawberry.png','かめ':'ai-turtle.png','にんじん':'ai-carrot.png','みかん':'ai-orange.png','りんご':'ai-apple.png','だいこん':'ai-daikon.png','どーなつ':'ai-donut.png','ばなな':'ai-banana.png','ぶどう':'ai-grapes.png','Apple':'ai-apple.png','Banana':'ai-banana.png','Donut':'ai-donut.png','Grapes':'ai-grapes.png','Orange':'ai-orange.png','Strawberry':'ai-strawberry.png','Turtle':'ai-turtle.png'};
const wordAtlas={"あり":[0,0],"あひる":[0,1],"あいす":[0,2],"いちご":[0,3],"いぬ":[0,4],"いす":[0,5],"うさぎ":[0,6],"うし":[0,7],"うみ":[0,8],"えび":[0,9],"えんぴつ":[0,10],"えいが":[0,11],"おにぎり":[0,12],"おに":[0,13],"おはな":[0,14],"かさ":[0,15],"かめ":[1,0],"かに":[16,0],"きりん":[1,2],"きつね":[1,3],"きのこ":[1,4],"くるま":[1,5],"くま":[1,6],"くつ":[1,7],"けーき":[1,8],"けむし":[1,9],"けいと":[1,10],"こあら":[1,11],"こっぷ":[1,12],"こいのぼり":[1,13],"さかな":[1,14],"さる":[1,15],"さくら":[2,0],"しろくま":[2,1],"しまうま":[2,2],"しんかんせん":[2,3],"すいか":[2,4],"すずめ":[2,5],"すぷーん":[2,6],"せみ":[2,7],"せんす":[2,8],"せっけん":[2,9],"そら":[2,10],"そふとくりーむ":[2,11],"そり":[2,12],"たこ":[16,1],"たまご":[2,14],"たぬき":[2,15],"ちょうちょ":[3,0],"ちーず":[3,1],"ちゅーりっぷ":[3,2],"つき":[3,3],"つる":[3,4],"つみき":[3,5],"てぶくろ":[3,6],"てんとうむし":[3,7],"て":[3,8],"とまと":[3,9],"とら":[3,10],"とけい":[3,11],"なす":[3,12],"なし":[3,13],"なみ":[16,2],"にんじん":[3,15],"にじ":[4,0],"にく":[4,1],"ぬいぐるみ":[4,2],"ぬりえ":[4,3],"ぬの":[4,4],"ねこ":[4,5],"ねずみ":[4,6],"ねぎ":[4,7],"のり":[4,8],"のこぎり":[4,9],"のみもの":[4,10],"はな":[4,11],"はさみ":[4,12],"はち":[4,13],"ひこうき":[4,14],"ひよこ":[4,15],"ひまわり":[5,0],"ふね":[5,1],"ふうせん":[5,2],"ふくろう":[5,3],"へび":[5,4],"へりこぷたー":[5,5],"へるめっと":[5,6],"ほし":[5,7],"ほっとけーき":[5,8],"ほうき":[5,9],"まんぼう":[5,10],"まめ":[5,11],"まくら":[5,12],"みかん":[5,13],"みず":[5,14],"みみ":[5,15],"むし":[6,0],"むぎ":[6,1],"むらさき":[6,2],"めがね":[6,3],"めろん":[6,4],"め":[6,5],"もも":[6,6],"もぐら":[6,7],"もり":[6,8],"やぎ":[6,9],"やま":[6,10],"やきいも":[6,11],"ゆき":[6,12],"ゆび":[6,13],"ゆびわ":[6,14],"よっと":[6,15],"よる":[7,0],"よーぐると":[7,1],"らいおん":[7,2],"らっぱ":[7,3],"らーめん":[7,4],"りんご":[7,5],"りす":[7,6],"りぼん":[7,7],"るーぺ":[7,8],"るびー":[7,9],"れもん":[7,10],"れいぞうこ":[7,11],"れっしゃ":[7,12],"ろけっと":[7,13],"ろうそく":[7,14],"ろぼっと":[7,15],"わに":[16,4],"わたあめ":[8,1],"わっか":[8,2],"ほんをよむ":[8,3],"りんごをたべる":[8,4],"ぱん":[8,5],"がちょう":[8,6],"がらがら":[8,7],"ぎたー":[8,8],"ぎゅうにゅう":[8,9],"ぐみ":[8,10],"ぐろーぶ":[8,11],"げた":[8,12],"げーむ":[8,13],"ごりら":[8,14],"ごはん":[8,15],"ざりがに":[9,0],"ざっし":[9,1],"じてんしゃ":[9,2],"ずぼん":[9,3],"ずこう":[9,4],"ぜりー":[9,5],"ぞう":[9,6],"だいこん":[9,7],"だんご":[9,8],"はなぢ":[9,9],"みかづき":[9,10],"でんしゃ":[9,11],"でんわ":[9,12],"どーなつ":[9,13],"どらむ":[9,14],"ばなな":[9,15],"ばす":[10,0],"びん":[10,1],"びすけっと":[10,2],"ぶどう":[10,3],"ぶた":[10,4],"べっど":[10,5],"べんとう":[10,6],"ぼーる":[10,7],"ぼうし":[10,8],"ぱんだ":[10,9],"ぴあの":[10,10],"ぴざ":[10,11],"ぷりん":[10,12],"ぷーる":[10,13],"ぺん":[10,14],"ぺんぎん":[10,15],"ぽすと":[11,0],"ぽてと":[11,1],"きゃべつ":[11,2],"きゃんでぃ":[11,3],"きゅうり":[11,4],"きゅうきゅうしゃ":[11,5],"きょうりゅう":[16,3],"しゃしん":[11,7],"しゃべる":[11,8],"しゅりけん":[11,9],"しょくぱん":[11,10],"ちゃわん":[11,11],"ちょこれーと":[11,12],"にゅうがく":[11,13],"ひゃく":[11,14],"ひゅー":[11,15],"ひょう":[12,0],"みゅーじっく":[12,1],"みょうが":[12,2],"りゃくず":[12,3],"りゅう":[12,4],"りょこう":[12,5],"ぎゃくさかさま":[12,6],"ぎょうざ":[22,3],"じゃがいも":[12,8],"じゅーす":[12,9],"じょうろ":[12,10],"びゃくや":[12,11],"びゅー":[12,12],"びょういん":[12,13],"ぴゅー":[12,14],"きって":[12,15],"らっこ":[13,0],"おちゃ":[13,1],"ふぁいる":[13,2],"てぃー":[13,3],"ふぇりー":[13,4],"ふぉーく":[13,5],"ばたー":[13,6],"Horse":[13,7],"House":[13,8],"Ice":[13,9],"Igloo":[13,10],"Jellyfish":[13,11],"Jacket":[13,12],"Kite":[13,13],"Key":[13,14],"Leaf":[13,15],"Nest":[14,0],"Nose":[14,1],"Notebook":[14,2],"Queen":[14,3],"Quilt":[14,4],"Question":[14,5],"Sun":[14,6],"Unicorn":[14,7],"Up":[14,8],"Van":[14,9],"Violin":[14,10],"Volcano":[14,11],"Whale":[14,12],"Watch":[14,13],"X-ray":[14,14],"Xylophone":[14,15],"Yo-yo":[15,0],"Yellow":[15,1],"Zoo":[15,2],"Zipper":[15,3],"じどうしゃ":[1,5],"にゃんこ":[4,5],"にょろにょろ":[5,4],"みゃー":[4,5],"ぴょんぴょん":[0,6],"Apple":[7,5],"Ant":[0,0],"Airplane":[4,14],"Banana":[9,15],"Bear":[1,6],"Bus":[10,0],"Cat":[4,5],"Car":[1,5],"Cake":[1,8],"Dog":[0,4],"Duck":[0,1],"Donut":[9,13],"Elephant":[9,6],"Egg":[2,14],"Eye":[6,5],"Fish":[1,14],"Fox":[1,3],"Flower":[4,11],"Grapes":[10,3],"Goat":[6,9],"Guitar":[8,8],"Hat":[10,8],"Ice cream":[2,11],"Juice":[12,9],"Koala":[1,11],"Lion":[7,2],"Lemon":[7,10],"Monkey":[1,15],"Milk":[8,9],"Moon":[3,3],"Orange":[5,13],"Octopus":[16,1],"Owl":[5,3],"Panda":[10,9],"Pizza":[10,11],"Penguin":[10,15],"Rabbit":[0,6],"Rainbow":[4,0],"Rocket":[7,13],"Strawberry":[0,3],"Star":[5,7],"Turtle":[1,0],"Train":[9,11],"Tiger":[3,10],"Umbrella":[0,15],"Water":[5,14],"Yacht":[6,15],"Zebra":[2,2],"のーと":[14,2],"ふぁすなー":[15,3],"ぎゅうにく":[4,1],"てぃーかっぷ":[13,3],"にゅうぎゅう":[0,7],"えほん":[16,5],"おかし":[16,6],"おれんじ":[16,7],"せんべい":[16,8],"くるまをあらう":[16,9],"がいこつ":[16,10],"ずかん":[16,11],"かぜ":[16,12],"ぜんまい":[16,13],"ぞうきん":[16,14],"ちぢみ":[16,15],"ちぢれめん":[17,0],"かたづけ":[17,1],"かんづめ":[17,2],"きゃんぷ":[17,3],"きゅうしょく":[17,4],"きょうそう":[17,5],"きょうだい":[17,6],"しゃぼんだま":[17,7],"しゅうまい":[17,8],"しゅいろ":[17,9],"しょうぼうしゃ":[17,10],"しょうゆ":[17,11],"ちゃわんむし":[17,12],"ちゃいろ":[17,13],"ちゅうしゃ":[17,14],"ちゅうしゃじょう":[17,15],"ちょうちんあんこう":[18,0],"こんにゃく":[18,1],"はんにゃ":[18,2],"にゅうよく":[18,3],"にゅうどうぐも":[18,4],"にょっき":[18,5],"ひゃくえん":[18,6],"ひゃっきん":[18,7],"ひゅうがなつ":[18,8],"ひょう（雹）":[18,9],"ひょうたん":[18,10],"みゅーじあむ":[18,11],"みゅーじかる":[18,12],"りゃま":[18,13],"りゅうせい":[18,14],"りゅうひょう":[18,15],"りょうり":[19,0],"りょうて":[19,1],"ぎゃらりー":[19,2],"ぎゃく":[19,3],"ぎゃっこう":[19,4],"ぎゅうどん":[19,5],"ぎょうれつ":[19,6],"ぎょにくそーせーじ":[19,7],"じゃむ":[19,8],"じゃぐち":[19,9],"じゅうでん":[19,10],"しんじゅ":[19,11],"じょうききかんしゃ":[19,12],"まじょ":[19,13],"びゅっふぇ":[19,14],"こんぴゅーたー":[19,15],"かんぴょう":[20,0],"いっぴょう":[20,1],"とらっく":[20,2],"おもちゃ":[20,3],"かぼちゃ":[20,4],"ふぁみりー":[20,5],"ぐぁば":[20,6],"はろうぃん":[20,7],"てぃっしゅ":[20,8],"ぱふぇ":[20,9],"しぇふ":[20,10],"すまーとふぉん":[20,11],"うぉんばっと":[20,12],"はっぴゃく":[20,13],"とぅくとぅく":[20,14],"とぅんかろん":[20,15],"Ink":[21,0],"Quail":[21,1],"Vegetable":[21,2],"るーれっと":[22,0],"るりかけす":[22,1],"がそりんすたんど":[22,2],"ぐらたん":[22,4],"ぐれーぷふるーつ":[22,5],"げんかん":[22,6],"げっぷ":[22,7],"ごみしゅうしゅうしゃ":[22,8],"ざぶとん":[22,9],"じどうはんばいき":[22,10],"ずきん":[22,11],"だんぷかー":[22,12],"でんしれんじ":[22,13],"どんぐり":[22,14],"ばいく":[22,15],"びーだま":[23,0],"ぶるどーざー":[23,1],"べると":[23,2],"ぼーと":[23,3],"ぱとかー":[23,4],"ぴーまん":[23,5],"ぷれぜんと":[23,6],"ぺっとぼとる":[23,7],"ぽっぷこーん":[23,8],"くれーんしゃ":[23,9],"こんくりーとみきさーしゃ":[23,10],"しょべるかー":[23,11],"すくーるばす":[23,12],"たんくろーりー":[23,13],"とらくたー":[23,14],"はしごしゃ":[23,15],"ふぉーくりふと":[24,0],"ほいーるろーだー":[24,1],"れっかーしゃ":[24,2],"ろーどろーらー":[24,3]};

Object.assign(wordDescriptions,{"あひる":"とりの なかま","るあー":"さかなを つる どうぐ","ちゅうしゃじょう":"くるまを とめる ばしょ","くれーんしゃ":"おもい ものを つりあげる くるま","こんくりーとみきさーしゃ":"こんくりーとを まぜて はこぶ くるま","しょべるかー":"つちを ほる くるま","すくーるばす":"こどもを がっこうへ はこぶ くるま","たんくろーりー":"えきたいを はこぶ くるま","とらくたー":"はたけを たがやす くるま","はしごしゃ":"たかい ところに のぼる くるま","ふぉーくりふと":"にもつを もちあげる くるま","ほいーるろーだー":"つちや すなを すくう くるま","れっかーしゃ":"うごけない くるまを はこぶ くるま","ろーどろーらー":"どうろを たいらにする くるま","ごみしゅうしゅうしゃ":"ごみを あつめる くるま","だんぷかー":"つちや すなを はこぶ くるま","ぶるどーざー":"つちを おして ならす くるま","とらっく":"にもつを はこぶ くるま","どんぐり":"きの み","がちょう":"とりの なかま","つる":"とりの なかま","まんぼう":"うみに すむ さかな","けむし":"ちょうや がの あかちゃん","もぐら":"つちの なかに すむ どうぶつ","ぬの":"ふくなどを つくる もの","けいと":"あみものに つかう いと","むぎ":"ぱんなどの もとに なる しょくぶつ","がそりんすたんど":"くるまに ねんりょうを いれる ばしょ"});
const revisedPresetImages={"るあー":"data:image/webp;base64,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","ちゅうしゃじょう":"data:image/webp;base64,UklGRmYyAABXRUJQVlA4WAoAAAAQAAAA/wAA/wAAQUxQSM4KAAABGQVt20hK9+/4I96BiOj/BBD/o47AuG5WXQ8Jqkpy7tNABPTwN2Gd///VGzubXje9995774313nvvvYf23oN677333nvv9ab33nvynEeWzjnPOdv3/Q+c0UUasaVimkUx9EUaM6EU5jHTfNLRb8Q0goZmHrP0BDo9pqkaM82PhX1GTCN2odJ7YroXeYRiuEzjMB2WCxWkMVuoZR6z2wvymImGPWOmUTrUIs1lDW2Qx0wwPTH0REzABJyW8/1/np9vSuk7s1Zn+p0DskrfeUnUmUrKRLnMglCp6KDSg0rKGZIqXsobVLhyWJ3zzVB56mThsmS7M0SiVIY63aJRZc2AQHJZwwiQOQujpJJ3hqFK3zn+ymXvDEDhM/nO2isJG0sCjF2ubpq+ERusKGPjMhT5Jtyye3Kf7s0duHW36GZ9jS+y9hk+y9Dn+0Kf5yuQHCUb4/IiVdyrJ/XQ7sLNo6PfYOALDH2KK7ja1T7dyIBJjtHYuHyo4u+e3aO7FVQVIIyRYhSNX2qt53MNDg5+jpHJL/P1SFQEbFwaxM15DM/s1lTtGEWyAWNsxZshGv1Vvlj/1T7e1dY+1dVGAsmKYIwLH3fuQZ0Is7UQnWjZNlasRWPVs79/eXD/0tzI8izJUWDs4nbH7hGztRBda3CwFGsSw5dY+kw9pz7OJf39O74OyVFAwIXrlpwOJFJqwMaSahrbX21g8pN9kvWloZ6FL2cSFQEbF6UdbYtMBhvHGEVj+yv1TA7u339qaWnha5EsScbGRcYsDIismkZjW9RRNFaTk8unPsbgcn/P2j6aRgE2LiDWyDLGGemoAWyMYk1i+9DIcs+puf37J5f/sE2yYoPt4uC44xMBOdBx21hRkeQjkyP7P9vg4KmehT8co2kUGOOWJ94XBpHHto1FjJHEfX/YvzTyaZaHeibnFmiqiIyxW1Tg/e2rLXLaIMDYBmItko8s7B/sWV8fGj800KZ5FBi7xWj38kowLdGAbUCKkcbq0PHJ/lM9y+PjC2tru2gaJWPsVmAtfRSZFtHUJNpArGnaPtQ/PrS0+xOMry0M0FQRMHaOWbwfRAs3xtiKMZI4dnytZ/fC+PL40NrCLprWyMG5BB8syK2suYVtg2JN8v8NzE0u9YzvHZrsX6AxKuSP+VjLtSmSBhsbKUbRWA0M/PDVdq/f8IJJiHnjOP7D0WTVgPKn0QDC2AbFKACfem+v4y2dxsoVxyPvA+OMmJZpHIC4Apc+jOCYK7ydKprOlbpOja0BMIArjb6VV9Ed6vwwF1ytNu4cUtB6DVRjT+Rd3Zcq5oXrkRvGgOh0KSXKmpWaxPh/d+9t3IsQ88HMfiiM6QKUAuVA2tW75fa8lhMoF+BKQSbzUqtR75a/eW4h5oG59FRvwJnLQaUMqNtP425UMXuuFz5QNEUggwonvg9lzlQfDFEcBU5R9KO6TZWyBu/i/3CBSLnCnfhBYsaCPsy20YoiaFD6qOIPknHHgQ8B4ALQQacKFrMGv4IoimowicJpuQ0ZM1f8w+iCIDbYaRBsxllyXN+2ElAx2FArHcAKWbYGvhtj8lqZgtQMoAzBByHXMp8KwzIZNu/l0IrJmNRFRvkGDGUorGy7Ym0Q2aLLs2PSOpkh80YQIu+zk1bRkx3zERaiTc5L5LtXBnbjjDjecLAOtHA5H9QznhVr13vClMBTh5QReA8IFz4zRCST1r+Nr4TiZ7ORbDouXSmaEhjZhrJgeCcALn7yOs7GZcejKYGuDw1lwvGSj7QSwMUPzc1lwTryATClMHC1fcoAvDtkcAmAHyaSeuuy3SuWRCm8KhmUX8idaUfyVq3JMVw5A3X1mJ7YWK3cadX1wCBOW/wm0y8pSJRDa6QnffJ/36HZSGmcO566unpyj2zLisqCGSKS7lhd/MKqSGk0e1G6pNGXN1PVKg1iIymP1XN5EGMrlEexnrJY3bdfmI3ks9SKXO9bwmkSt+BlHLTySbRka2QuXTG8lAcyVuNcatHm1B+S5rp6BE9lNtKZRmkyoOKw0bXTI9+q37OEtGFpd4GAq5HmGP784tkokX0XBsPeNMXqfj2rdk25jGE9RaL3xewMKjhSylyvrRNSE8OjeDBbaooOadPQMukNvc/ComSa9S3Raan9UL69XZcMw9UQaTWPS0blArghqVXY/FeIsin2poi7d6eqqHJh12NLOD13Z6WidMa1ufTAHQGVDbN3QSm6HZRPc0mIpHdzi1KeCZZJ81j5MFwBStFyi8r3GC7BKfpoyCXDKzvSZP511wqlc2k5VXtvqFAyAj88FlNUj709gu0yAXsR6Y3VxU+tqimThnVS/hRO1xaoQWUAsTtdYuvDQyihFLrecjWcJhR+cN4SyU6DXGyIO+ZShviZoGAnlECzvIP079sCoSzA4Gx06hi/ClOu3DUCFyIzjsjgD72Oq55mdDRU7hJTkJfIosUbeD5v6RC9vbTbkkAbVqD3ZoIQ2fW6nt4//v2Q61Gogq0oZBUtu25fgLMAoY6sv7rve2zP4JV89+LWgzS6ClZj/gjnlKGenMsKrqgjk3/7crgt3X3Ti3dleuL2TZEYgi0JdcTKlMgtMAv9ZDhUjnVdkTwzv7ppcXV1YutmEl0ZpARQIZHN0BE5O4BDhSTZgeQLb1v36t3qW1yd/5leGtvBSEIoM7lufphITgpJOJjEuLV7+/Ti4qbumRvQGCojIRUMcWVyV0KyA4mjWw/09f37PVi9XTO9NLoKAgkVho3501REgSsSe2fmrzc9vX3iwMkLSQzBlgQIg1pWXS3hnGoqJNmBRP3Mnr6++en5ifmjNY2hCkJCqDU57r5a3jUVEjiQHI9NbNp+1zbNb52ZotFVQEJqOYELFtQamgpJ2IHEqaPDm/59ou/Y/M/8MYlVMBJSkhuUa+b6RFqxkORgEvUzJ6fv0r8vDg8fOB2JIdhCsvLOtf+ali5J2IHkncOrE4vTE/Mnj/4xiVWw1ZhbYeWHLlVoZU2FJDuQHA8fW92+uHr5xJ4TvTRWwSAJ5Y3Rq/oadbUBUitqLgnZgeQLjw7PT9+T7fPHZnpJbAeQhPKjXnoNChRPISE7kDh1srt7enF6eHjrDImubCShzIX4PCbrakPsAtBcjQ6B5IMH+qa/e7G7e8/RKRJDMAihrLRH39RNYkXxFZLsQHLv5u7uiYu293Vv/ZlRGqtgS0KoQ0ZdNjv1K9e2KNCSgGCSDx49MN130eV93T9zAxpdBZCEGkzHDGhD3J664W+uxVCkmgoJOZjElaMHhlenf3rx2LHDojEEA0hJbmi0OuSqd+ptfcdSDBR4SYgQSD68Z3iib/Hyfz+5eYXEygaEmmA1sd07uuNF/J5joAQKCbkieefMntX5xcX54ZmfiTRWlRFCwmAIrlcYeR0va6NiOE2ZlAQ4kLzz5IHui/59+8z8sYMkOhhUC/Bvvb4fW6KuAmVUSDLBJGpm9aLuvvnh7p85sbOGcHxgx7ZfuewqR6gdKLeKSHYwiVOHZ44eHm0fGvnDgf8DVipTfgVGSMIOdLCWgyndQgiMMecsKHxmnzlLpVSW1Gmg1MlFTF1SiiVKvuhSnQkmulSUYXWFylHXCnWRcNlR1zW6vBhT7lKq0pdxacOkckVnkM/CRQUJtQIELiiQoGaZFLjrmsrFRJ2nlCBT7Dpf4pwp1eBck4uPKfUCsFz6cGk73//ngRhWUDggcicAALB7AJ0BKgABAAE+MRiKQ6IhoRMrrQggAwSm6+cowBqMyef3vzNq2/cf7f+pvY50J9SeT5zj/w/vD+W3+g/6XsV/O3+l/t/wF/p7/wv69/hPf//p/Vn/Wf+96g/5Z/cv/N/h/eB/zn7ie5v+3/7b/qe4B/Mv87/8Owo/yX/B///uAf0T/K+rl/y/3Q+DX+q/7L9v/gP/o3+b/+P+39wD0AP/B6gHYF/0P8WvBf+veCf418r/dP7h/hv9x7DeL/q41L/kP3I/R/4P90P8J+53xf/l/t89Efyr8+/zv9b/dn/GfIL+M/yr/E/2j92P7x8OHynZHaF/n/+X6gvrj9F/zH9y/df/N/E78J/0vQ7+O/u/+19wH9Uv9t/dv3n/xHtceBv93/1H6+/AH/Ov8B/2v8X+YH02/yv/l/yf5s+4b9H/wX/f/xf+n+RL+U/1r/i/4X99P9L88fsT/bn/7e6R+zn/qKSq411WxBV8WT3kprqtiCr4snvJTXVbEFXxZPeSmuq2IKvik110orgES3/QHrH+r7RLoHUorYgq9iVtR7pz2N8Pq0W2AF1EtS5MeY9RcCSUweJSsgdIncVomC7m+xxl9nEf9P8nIIeF7yG6uvEnxbm1f37wQpK7rOv1WnEinjwjpYDNQ4L2OrFqCM0H/pobFovL0j0FoHt3pzjut0tj+pvaUz5cnHT3/nwkKH1oDZ5+zX0y1RK+QJnn5nq0asu1ogBJVbkmHC2pRA5CD1WIp95RxmPKfPq1gh3xNGRvkFJYG3WKosv0o8Oy8g9T0U1Zocu9NncPTlzeY9kezu+ycOi/KwtDZbxnKvw/PWle3QlBJJ+78BRtV2TfAEiIyF5y7G+EPrZv6B/qMUMJyPrfQzha6A/ri+B1rGowOO3R8vE1Qs9Ai0kb5/ZBsknsyyLCZrvlZ7eBfRPPdgmxEZV/ZEqiHOBGjXCBYqfdbyOfluwXfqL4hosuvZesfzf2sf75L+C5/+krhX475YTkbm7dEzKWpl7mrnQYf9242jk5Ou7RyBIObT0hhxYergcEzLnQDM9IlqFIK1yBf94v8euuNK1BjhXDWR5L+gdC41F8stBLO11YINnPwpGeOsm92AMcnjnBUl94kEd/VJ+hX3A96lwgEJLIsRVQbptRL46cxk2eiVDisJWRAYo6Sq4mRncfFQBQDgMsAiVQ2ZmeISFwbbgE4yte4BLDmSUjE8hu3OiwJMMqxc8QGuYRudxMXzWE2yvb/LBVkHx6Tg2S0inBSw3g678WT4J0pzzwBvVMCnYt/kOFMXZ0O0uVbEFXxZPeSmuq2IKviye8lNdVsQVfFk95KY4AAP7/zS4AAAAAUYaY198Fd5XKFIkMV+Z8I840Y0irTM7xkCb/slgK1fKUelIj33xLwKbkWkfhaVgJyxhd/4+w1xn6duuQmXV7rn09hmWHfkpVFB4Xv7PIg0UzlXGqyce2j1GSLOR/z1Arite9xeXA54Iwl5040D6UrWjRiMAu/3mBQzfuftYHEKE//Cb9MzITEwyAwI3U2ftRO+HGmNh15pi757gEjwHghInReKf2xS+lZvstcQKaV1rz6Cw3jUmvtVHNCSH6bi4561hzRtuTdxPW2Y7gjDgxLLXeCW1VDnR0cJ7noEiHTwRfGaRFZdUG7tLVa1rbLKOYe/g1f27Xw3Xyy/HCGqGHVamThEezxb6G03xb/hZnJulCbvC6eQp/gkFM1Q9TBnciDQ32e0ADXqklVfftbOoOcwFJ0SqEPOElWHLS+9Pp/aqrOpujjJW2r3qt5ADAPDjYIEZY2wpKsJyFozyhCoITjf0iAlbhN9XoCLt8n6Zx0BE2gLGscQyVD4F/i1sOAuQUjzMO4ccNNZgPX2OOm8B7URf67iSKmFLvKuG4LEusL6aEzUXS+XFdj4FFMoZXP6j23rSnrVq8ST5Z+29rcDjfVW9FKGD5Enhrwakwkqf24BXOlmfPTXWDRg3LiUK41A6bFJqCr/JfR37F6Bn15doHxU0Bg1U5pWiLwoh/r26FPZXW7XxCK8NOD3LljQFA5eLClQU2z0Gy3K4BQu9SUT4lulIy5HCpFidl6YkjxfXogPJXrRZ2gxFCZWs/rEyUQXzdTyU+5deZCJF/lJ4VwTfXipNx7S6L2+MQo4FjW8asKyO9w+rJ/WeEGAbRE73IUN68Kr84mckmrpw3BPL8xnEK6NDBzq6fgS/p6Zp/cQLShzDO8JjYKwYQhxfNsu9LolappAOu615/xGMe3hDh1ZTsI/6T41AfMoHspm6XQRepgxh1v87u1EnYGyN91kwStN97WQtXFtvsEP6YF7VC/8nLJqQHIvCbk9CTkFoHW1/ZZQj23UdobZmq4u/VFWSibU/i2YUZrb2V0vK3W1SAaPmymJrwFeSaHEmaGjTy5guISwEjJmsAnBgW6bryMi9fwFehHcqxfmzi9UdqnmlhqW72RiTcuNyFEOmt+BmI9z/s4IHQhOkSwi3L2fJZZbAI55/7qYgftCUZDEJVz2747rvEDsPeEqUQnCQDCQALjwrYrrb2uYXejgR1gvr+Kzcp/r+I+Lp6eBiC3rQDZR7VGGDDupqAJQKyS7+EpO1NXEsT2trK3HjwztHDSgNVOUYEQJo8h9kt0RynACBznnG5IDjKYtf4E041d/0xVedmq+iodl8L9s1OjQ2CZAwwYt+V7kDp+/vy7z06Az2+c4+c0YrsgxAuPlqFydiaiLWpmAF6JkVMDR9MZ81/C24oZtcwu5bFXeaGKflqo4CV94JugN/WjFuyurfDeIRZDmP3oNzWruPD9Qi52nPqZ7AJnX6Tm3/i3PYl4rKF2XDUSdXeomu19Cr/WfBLfceQiWG3qAf3jU4magIXeY3yzKEKiKtiKkqE+ytz4Nw6A4RwIyXq7WquPo1gQCMQo9xAl5U+hANe9YPFIM41y7pUJN2iEFiKuZqpWr4VMZl3Wlf0btsqzznWUkztb/83X7TTbWpflBA8NDZFLNnQC44W8sF9U2wZTEeSOKVhS90aqd6kUMQX9J3f3Trziw6uuohgbdtgnZkHn08fIt/RcSwKcsOKv/dV4dt8JfipzkSwxgxqdPOVQfDSrNIuC0kx2kOyFRW6jWuv3RABucjEVkA186/yQ3WNfZD3BfJ0uJiEDcG8ZJ9fewtUvC2VXMsJ/II/udct1tRR1Xf+JanmALDQtF0mxuVUqmU3yI+X4dhqPyhbNqtj4i0cWk2vC/25P/D66LnjDcQq3rtch9t/AOlcYmChztjr1LYISYEKQYqnkpRa6iKVtNg754t4U6lD1dUcEPvOXeI75OWji/dTrO2Zt/xKkwlrN8mzidhKO89HXl5PNRpBWC5KVOoi3+L0buNk8bFgUXJUBA0RZPPR1FE333BemXNoBuFkHp6XXXPv66KGgBdLmxraJ/wdsCvgTqXQb/cYwEk+T6KpHfy1AVUv/Zk3QRVzbCP7RKDA/D+aSveAvDF/sCZ2aBAcXK6tNdvqNQgXyrJdrYdGT9wmHlk6bmrXDqI+v8X1CaUYOyC0ZalVLaav7EXWxbOxJmhq2Mpm08bvJqMiJU4Q7Fz2vASI6bbv5EvRCb9lKizjMHTPeE+EdaZAVsLopdYJ/ZXnK4J7+5hpztVyJWxSRFmhY0a+6wdqJCrEDyQ5u0z2dyxApObw7E7+VSIItAm996IEIbms1GCC5rYfAHQT9X7htgpjEhVKj2f6R3Y9mvqIkiNRlLx0oY8R8eRb8ZtMPY/nX+FR6/THeFVI7IkWHI+oBh1Gx4PCRyZXHPrZzNgKjN9eDAxgeV7nGPFRKXomQAF6E1brvO9FGc6u5OAhQL78bD6pa9YEDj6TOCxuEN3tYY87SJGSOKrvGNOUMhCj58JEJgG9yss4TS9O5mg05rZavAT7w0FPzLPnAt8w2aa59b3udZxNRDlmm9iYEAlreKTRg2qUTi+hQS/uFN8fTKbLTr4QICwmtvFQRVr7gDePi0whKUUrajx4qYYxkLKArrvzvi42zYqZ38tVvEKgNB0ILEPamWGpUGQcXhNzuhV54NSzeaCgMJ3TVQxHjL666R8pH4dSkSp/gp+TLd3XhqZt6ESs1B0pvgoVdsvF+yVbFAxncKRxSnLZxFKWqcgYgxzaU6tmqs5eRAZ/8ENsxUP8ndZB6vSDM4BCs3Wjz61OuciGXWye/b0Uinp+OXvZ/3Fwe4CNDWcX4gvIktDcC/z8Kq0afIGo/g6OsXMYecpjQnxvxMcz/blw3KZfy2lFtGOJXi6vZfpxEoXMu1akeqTz9nEgJROIJen0zxxUiFcJ/4hLtsr56egRYv2p/sGs5iNSJbOKA5aDwrt+jSF6RKw+ci+wrTT37O+Qx5isJC08a34p9ByJBWro+VYKygiC/9FsnIDFSd5QNkRMu/sHzkhgKM4CU3787l740NSlLm8hwBq4zVfSBqsDGMYvK9IPAldVMMdoSVU1ARpDI2OOakH05r2LpEQlE/1p8rrF07cfeK3H+gZUIHQZLm3fRFntS+MhSWWsK8R+oGuLhajQu/kE/ov8oSeSI2QMlXONSHFZyvr7ROZJOm+PMnYhkfM3SlvWOWUlOL1qMH6vEu1D2J3opGSPnedRdKYTlbmddYj6DY7O8hyR4RknnDDlc8+DfK04quxvTz8pSoTDWT9oS8aMj6P+Aq0b2unGQOBoC6FxaUG98fv+LCD7AWUG/zCsXrdUiiX6+i8F2kEA0LHq/O1zubIfB/saS7yPKXnqaUJvthGJiJ9PdCMXGJRH+Lc998obcV7FCmHXpOGriafq60EB3dOvTeXCZgd+yy03bOYnBcfU99yF5FDnRDLi/lEq/w+4PgwXT+BkYWjLpisvNgVwTFrT/HQgzJSjEPw9UdcXHYIEi1OPXH1F6cXjuu7UGJyIkn6+1iviNd326khaItTzweOKmmFcCWcb276/VW3VF9Y957i8qrLdOuoXQoAaC0SLZop52Jf5eJfAzKH8T7O4qP1MN4vKpNh15Jb3OAZ9r4SKJpZQUTbJen3ZeYkMJNZopqhjXmOz+fkBasoTzsFBjkzhN/Lhjd9b6/evDSpSPhpCq5kfZGHBA2RLQ226mTena8hmgxnHlcM3XtW23zq4oO5dU63GIKcpFIUfG3TRkQ0nKsj1O2Y6+2QZedsZa+zeXFB0tBSwdNdH7kPzxLoWmF/v1EZxry+MppaajKTODhNkT+zqCoQDt1IXSCDVzlHnU56yjx2qZwc2X0H7EVs/WLpuq84VS4JjzZO47yg7trro5UscHS4bXG+0ynAGfXuJKn5zaAs5/YQ1FDbg8UqrqE8G2xKldZhfGX3YkGr4CcxKst9FQSJZJw2PeO+YX2HpipG0+JxCBeEZF6bJd8O4JQH8CHj0JfB3lkdoc8bz5H99eJzs9rkxIS0Ihk/N+BbQDVTXmP2lmdgvlO2O+iYDtSBVxn3i/A3cvtJn2eCwIDy9+isRB/hvU2SnR/pBCJlqb8xtbmrT7RAIgl3OSTkWW2+yw0ZD1HxZgjIBkAwSNhwFni4hq3OG5C6FQhBvsbFXEol/BUpAaFQglZXVOWcaJOPFyRGwB0iFPM5YW9xC0Acuvkh8mwqs9E+U/WM84UxQFX90ij76qfJfNKOI7DwT7lGsAGfMT9vBnDn+/8gOivRXPXBPCuR4+ot9cnGmV+SO6OqD/5JnZZj56qG2SNnLxlbQDMIyX+PiJovjcXA/OPxii7+jdl7jE6t0qoMGanN0/k5LiarrQ+n7VWrxBmLWTZIw2WivqU1d3H9UzzBDFHH3dOyLALqlhn7Sk4KhSo5GKHAtvWVmWZgt8p9JO29uNrxfHnYeBftl89P1q9Pho8w1cpSja8qIop+XLypX+JdFIX/uc2awoAziFUkwrmNC/fjclE0QBUzQe1eCAa57wDrd6gtPQIc+3WuJM4Wb9WNF7pdshY+DSU28+AODGHzRFR8swSIyqhncyGh4klLMuCEVh01dlv+FwB6O15JhJ1UkUU/ly/xEcHITs4MjrDnDkFcfEdBs2IcCyvYCHGEDMvswGVeSbA7VZGIRV5JD8DQyQ3W1A1flJ1dzjgQen4sW3G4Jm1PSHe9dhJEs3sqkySeedLSP48ntL7xJN9os7Gw9/Mu06YXILV3LNvCRPxZSt88yM9zhKnGVggyHqdIhfXh7ZWjDTu88Rpkrz1jWFBxhySiiqQKWQPVMeExb0HhKcGC5ZcPCzGMdp30qN6acLkpYwFkJ4osVghs0iA10J6d+l4w4y9v6wMrGxk+BT9SSAiNcaOSxQPOyja7VhI9lbU9aiib1AuGo7VYpZ2jCOLqdNLuOFbbbOspVERMHpoPt59E0DELnUwVjQzt0VCvzD8ChJL3e87bJZsjNXKtprMm2v3TmG0PXbiKm06lPvXBO92DmbzY8dFXy4gc2bMT8JKKiL+eNDWsMR0Qj0KQDKA3g/5Mhd2/f8fieGgMCElcdZ3yDEQSWHboL7oCcJr72pNqM+ubjXcTSOeTHjUYwgH50/7UNMimrlwPVT78ml0w6D+HP9RCv2znC4TaMAQp/M8iMu/Ej2MCI4wOYkUH4lTtv+Ozt6LeWx/ldpP+F9t0WROWpmONSObX+7db6OXOE7yhpyH510HdrzOZNxrhe4WsUnuO/yuU0AtEHRQKcv7+YDeGvxDXAo/mHtt1cQuukL8E6jM8dix/nhG+aRqH53t/H5vPKpG0EtSwx7Z3ofrf6Kkj9SuN0BVvbGFfRdbd7LtNwWqBliUp11JmbTfHXHR0gTH80Gn0ZFDViv7nPtHEjdm1K1Df1MFYMMV4JkqsRNiwaiUxEgTfuvQxDyl1SNCgy+j0YSzzwxv7hDdSrzEVmVSWVr+raajSV6TUoClKW0bX/p9+U0hEkVSFFb5Xy7zp5kXszphyAqEbwITU7mzYDW/qONr5xdctWOlXRJgg5+hhuVhILBOztf1VkbdeL2aBcEQmmfN/YScdNg8+amteRMIhR3aySoE+mfQaaSTYPIwqamE0UEVXEZB3QtCx7T+BP0uO2HWYvHtSm8Bd0lhhye+zct1Jd0DSi6PLZWfYKC3XjfXcIPIacRDa+gsnLeGzSTvarfG/uFYU/yfdIKeKfqoy+vOuZbo2e3qmOPvzwneYzRdxfPXZPtXu6aljUzqbxGIOj62XOG8csD8XvdwjpLCLFyXeyESbIS18djlhtZzOZLpjyDZsxvp7G8tFtObhNX6aABv9MGGbnmkUaI0wH+T0thEp3Q4eljTUmVo9LAALnNzHRBvpV5838jz4jD8LRFXe0T3M2gHBGBiCGs3zZkddCGzTAqmO94WLpRpEI5iGar8rZ7iKPnWGdx6qbUZIYzc+t2VoqkcYMYEh3pnh+93tnsy8SJ6F06jbwS3hgvGMa6o+s4RRoO9bqeaEVXesqu0NELWY9gBi9oMAykXVPESrxOY4vZ8XAmWanIzLTddw3JgTIGxAgRN8CvvZd0PuWc85zhJbCTBPqW9JrcGueqDCpOZNfNO6b+Hoxfx+bs60H1iOBLyXAxx1VCDDQcdt1JyAhg0tzqT2NAQqHqZkpkgxrPxR6Dy5u0sKB+WJRsolLjlMxaHxfpdv5Wfi8nzdmMdX0dZWY8S7o4ULRDkaWGp7VrW3WoEmWpRK19sE5ilBaPSV8TEai4s2Y/MihixsubgzHkc30ZBdAKnRdaY5788kIbjSVUTX4TWbspeLvpldeDxhq58sEEPOaCilPGDg9zZpG7UemuW0W4g3Z6lQenxItLo1ZLgTXmnqWJtlSj+0ZxG7mVAoszEXvNnItjQx1EhxSeKZl/mtSFhy2E8KJDk4QhUXBBFLfZUeC641ocwL8r68rTrW7U3NBiudaB371LFGp24hiGp2OshX5QD/7txwqoc5sDAKJ1Bbo8G0bHkeIfUprVWxqSHcisG/GfMvgL45vUlyEG1NWOsKf5Q5+uDWoV1GzWCwo2+dK4WQ4ifYURc4iMnnv7Rc+6wHjcojnKl9yWZDTdrobxGjVe70qmQO8IaihlMwtjOv5gwp5zGIuMKXukpm011QepL+OdZAbp0YH7rn/9IQU6JaUdDlNPdIu0MbQf0ssl0iyoP70dqM4tyE4z+g/3Ea2tAcz2BpR0UqIOS7oSVeCkUpCU68ripmZm8BzmbwcvftiN8hVokUYeckFHeOJMxI9qoByPUlw3fDHjs7qZUu1gIyS7Yl8XIjSi+2y3wDolVIxta3fSDD9iPPndPbZQrmgECLiuH30y49rvHT3IVCIRAByfd2JT81kq1z1p02F5vb/kJ5XVHsp81gjFf4vzF9k/AZ0eIrt1BHS23j/PArJJsI8BC0rm5359MvcVzK2FQg0v36RYnktmn+XSEV795+3H/QRFtxvuqhd0wnFciGu2Z0Xdm6FGoz8IMHFF9kKpCYJS9FVmzfBIs5C+Bl23mnNwTYikKvwKE8JIM1h3volaldKRaR+CNqSL2bFQf7OSRK0k/XlPmQC/6kzxia0ftIylumFYpMyDxF4g54lgxf4ND7ip+LqMp/TMnehfZoJ0UmEn7e1CA6f+yUYCnkJmDziFxIcTV8i3GIIDDtRDAtht5Q4HrXP6oH2Zh3TpbFNSZwYXvNaRodIfvP4jKidabn44vmQZzUU6C5BhADBq3wkpo/VVi4B1Ctw3VAii97etQ7MQ04ddJ0fAod7TZ6Hqez4dYSd8BmtpSFlnN/45WBo6z/A3dPCXNyXUeOJvPPJRVcwpeRHugATEaWvcEFLPn3AfVnCOp7fXW8D4Dfaoy5BXxhO8ijRLDh2eJ4e4sBgBLq/p6KPp3L3B9TS7Qt8hq5nHnH3CB5XNYEZP26Sb2tAV7gyHGX5nc3c0cQrF+L7wWi7Yy/1RRt4rf4hLAuI0h0B1qvwfham8pJOaixu5OkIa6iCbWApIQEmBCs1HamVAwNvEmyLPp5yCVxvG+0IBmgERfpGtDun3z7Ufzr0PqKwV9BU6HCGgXuaGL89er360HU8AZbmja67Eny0tnLHoc0XJvyvbrRsjOp+ClmAroyb33fQ1iuDso6dxZVdUZH91TEXuSCKdcYaQS+UMN42SULr7/M8LnKDOXgpTqw6HDJZaPRPwBM2D9gPX0y/CmJEH9I6ZgZ5M0PbcRX+FIglgbnYVmWzbN8sY+HxcU8CdkPmI5q5JlWZhUupfyTgXDo9pRKAhFNDu6T6FbLHhDcYoOiSIVKSpKc9WHNH3jAJf97TM4/29ZtbpE3EzeTc7PflE1gJr4s+kKzAVhFht02ZeBL8HzHNnrMHS0auYfvFSrXS0ve0OVRoIkMXQoNOTzsxk0au5Pf/xkuR1T/7cHB4c2ZtuwMAixs2+85vBYK5OXtWTNhAqXfdet5QaupLCY7MdLicHTjkPSl69zixm8ZtAOJ6IE2c/MzAPss3kn4uaIezd1PHs54Ssmd0WzakiHAuacFnG8NKBDXJNDqTD7EcEuq9S+uh80fMhWtYg8VrkholjMbyeMLlTOnSinSBIyMPiKvE7rRf/gKpAx0LGArBDk9aNu7l3gt4i+Cd0JqcbYmO1CAEgYQQ4SL3HYUVO8Iui/yGrGD/hPlRHfDjQ2k7vYU4Kh0AU3X9NtfU3Drr+zSL0Z3ycwsvjhQH0hj43nFX05Du/teItj+XldwSoD/XTJXQazxCx35MPNk9mLZOV6LWxgUtreS/4Kw8Pd9VIWLv31k2R/H3I3+BtUf5IfLnzf4wt65GExxSTGEuuqJ3pagzXtBC+dNE8KsZvYIYI6kPN7kx1FHe5iSiDe08FNqBjr1siulHF/SVOHXc0eMn8rEFHBbY2mMSUUV+2KyZ3oAqq+/ixOw3lZspQ1fuhjti+Z4CyTX6xCbPupyPO/4myevJWax4Cgzm/Zf/671mukn/fAZ7i0zPgpMwHonbZV0Qs+hbnQWIkyOeURABC5uEq0F/JxWkgGvwplTymZ/Mt3NyXiPpNCgkaIS2tQpyvd/JU4Cx33QG/ZTvQcNtnjWK/LuqN8Tz7kYqD88gFL/dEv9EHnFUX9Up5vZM0GSzdXwK8/RZMyyKW66me6cxfg+Babk6ZoiK6AhOYr14nON001TOsdJp/Ja7+IhVquaB13QD7ye9oQBqG4dncpaN/HlT/m23reqONSdZYIh1Qxkis0PxKiyHiU+dcgz/AoBIFBIJz43Ys+CQMpltWuYx/7iUp3afZJvpSbVxwc0S9MXfq+UF0Mraa/8izhgeOGh6JNfcUAXpd1qFXQZfK9aLXGXNAh/YqEa41GT1DUx/Zpv56VzdJfW+PQ5Y8Sv6E31VSFN4M6Qp6wvsiKWSF9q7yVdiZa/M4HSyfrTkYfjryu+Wfcr8W5sZi4P1SeTqI2V7auLb0SAxcjEwrQdRe6O2Wbe3/yaHfBwaAYwlO2tawJT0UI/yIfxkK6RYRCPIYIwJ+eZXFKlXdMXZIjR6Pr4y3idROack8S6yCC9g4W7VVmTFNT7Tp6Gu3thvKE3jYQhiytAXLN43KC1pCAJCajc8xb2EmWreVizwVl7tmjF2+aygKsOP5SoyBXofbJAB7ehqCQdd65gT5gt7Audpk4z1q8E36jGTy7e+G7Rbfn9lfOEiK47S+kenL6u/tZd3BopzfFlmm3qG/YAOiDn+GOczq2vB5fZfHAfhfr+U153+L0BileOR58wNFdk6oWgVShx+Y9YDi8VEYlOFiaG5k+T9icEMuNZl9d2xPOgtKrC/sZKkqBfAO+I2PNwOgOy0Qb1tgHQAbZiQtWVccja2dDyW8Xd61w0pOHelGF2Pl/yZtX57pK8384PywjUuzNemYXaTHvqq3WBrwapt16AEGnOmfB4svt8tDd/mBIN8soQjEdWQ4QKeupO3cMgkvjU8+QG7J7Yruqsy8yEMBA2xj+G2LM1qbbX3bctFrBjWKynyyNVHKX6ZxOPSwrrvdkcIxzHi64qVq3JxvBa9emOGyav93IPOypdCsHDIZKZmmbDZBEhKoWqD3sRah0gq97wVaQbh1Ew1sPBernZqaKaWFAjzYzTE134efGi/dWQt7hoFWdLQHKH7jRPE3XmHOV58SbQw7fl1KxVAT3tFtQCymDnE8/r2dqeItuUxchblwXStU2N6AHouFgnonfSC45mGuGCttOEwJYhTis1TxLt2AdRjXVYilmrnQyNlyH6T/v7S5vPBXyp77bXK8QZx4qyxIurnzr1p7RcDXrjhmU6isBxdyIGWWnUFafmrMNz1o5w+hQCpZ6UdsJE2YNXbpP9AKi0rbL1ou528o0ZZIsf5qB9ULq5oH/ca4h7gwN+NZV7+iIZtnnOm/O2Go5IkaWXsNHjrCaKuCC7eBX5Ta6HtOmkrHiijnNvO8NulgRixQ+SVmfy3Rb5+/Bmw6empvAqRAhpW8dQtbuhi4rj39Iu9s6UyQdx/DURyT6E7hxLffEWV5DNQwLAA8ijYaYXAoES4lv8mqlGUGsG9tj19hFbfQqcjkb07aFZfQpoLgIJk/okAGTKgdgBH2guvgF0mCTF9hnZY5Z7UkM0LjXGPwuooNAPQonHRloskekMIjnUF+6PsJMTPp/QCwtu+dP1e4Yq6z8MZstmgrLtCelodkgqomU34KHL9bv+fdjLQn6iZjtKVSEGowgVPNltnlkm3pb913qXWIr123dlrj4oIUEwPPXpMwPCVvkCniXbxb9S+/9k3uo+dxErjQWED6kqwkLOKD51Qihiw11HHrpsCDXhWv28zbD6R9yr5VDdMwceEoqulyUWAIAwUWXiCsamO8Xyp0VlyF040Up23okyFAX4u/9lbZc+wipPTMqYNSdkZ60SEjIllj9sjznRHzE0tlsquFNrnhSKG5oSYp5GH65i0zF1HvyB+6yQFpiCyketP1tppRQx9qltaIB0nE3ge3Mhz21S6hNElaShZMfjYkEgTur+gpQ/sWZQ4QYGi2NAXmaMZ3ftidou8kWxF0QOH5xyYRzkg7Fc5GJUmUZw2esTW0nsoL86PD58QMIzKwAKPdKXdmbyQQshaKgVv7KXgUA7PZxyMfWDUriq+6+T4ZUs7P11tejMMRhfjn0GVlAH0PcdkfON2MZpTxnByJxjogYAADjvLGDCrtz+BQZlzRRY6rKBER4JE1SG6JJtXlRAugyYhGn5eR2peyM+S9I26TdDoV3IVSPrkWCFXwgaFYGkh9oZCxNpUHNC8IpS8yfF5eEos2sYLI5ag92h5AMHRYEyJNoHBFwjxscoOOR0FyBqiuntpvaTsIKf3/9AQx49vk40UEJGxF78deBqEidOfvdXz/eELO8cH2pXVfjA4T2QGGMTmaLrkHLYpNfhqa503KTLqsbKSemzVheGMrr90uRZTdGbcqyeKvgCu0UtqGOY292Fl3OYV/erpSZqpz2EdKVrK/u+MW8Hmw3InCH3P28A2OxOLbswSaMK26eOnoAYVBZ3ZXfQBGDaC0KPAZ3qx19HiSJzO1oC0NFiuwItoY70Gc7wYrPj8wFwXfL3OTRjvh85aKFC/Xeo+4mQ+g11/x7W6KnYxIuGk371mmrEJoQL2vkXyfXPOQoy3nF/53f6b5bSxjsvpSn80GKKXoit5/K0uf/ayu4qC0J8wVT/O15emZVxiNkHYBDresP2dIxnKMYNdJrx+NI6M0Rkmk7I2MqREh1mBIgOr4W/B0og4iqjNLLInNXYjET/p6Rd4hmfcVQW5VCcMHH+5c/LU2ROTW0HSoJ8iSPAz36gXiczBOovk9t6IqjzQ5bllWMNssYv0xncHE9FxIslMMNskGxyibEZfco2StPgOKnvpDKCYfCPHltQW6Z0HCHjFO10MjgWrvIOZREftjqoVslkIjRLX+Qhp5j5PkOA+mKvsdbBO2jfNZHsniNejHl9gQDXVvjc3Mtl5g5YImR9QdmkfehUFfbK7JQ/tC0lVgW2wVb9dyfEULRbBcMesaxpEjaiyH9JknY2EcjDTCT5g2i4ljY20iXEGoXtuIDuHYqjMuPEtlDukzCh44/SfCNW/mDVNS3/XxM7BYbx0WOdq3tSbvjnK+ezcrO6IScuDkUHQULlvUkSQP2X2WA+NIBpvKBaxdxGtmpI4xBuY2dWOJQeoCw8sLs5DPLGazhglRusveXC+HBwD9oyeozGTarIaSEF1xAEQIvVuy2E4wzM+sfC69KUnWcMRlVGwN+Whv5klzbvPgT/PxAy07C3y0xNSIAucSmB8ZtTzHte6RmtV5DslI+1cQYqiyCsDFi0kSO2VgUy/kaxlGFMIkH8sl1Yi2WA5kx69qwdTKtTzbM3jK1xYAAAAlOEhRSff4rpm8VP1ErZyxx/R2xH9W7wdyi5eykAUwaAtVKEytodp9So3/3eGtJVIg7aESRvDQAAhaloelSs6VjMQWzaABTeHQlRBFmevFsZdaK4fGVopESZZr/6uyxYV8xddTPaA9BGPYgcz9QmbiWkuKpz2f++lz+qPbog1r/fL//Uf9Df/54Vi3ebjpPrHjKXGo5gsJO5MvLFUw8EWm+UhDFjW7d/gAAAAAAAAAA=="};
revisedPresetImages['むし']="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20256%20256%22%3E%3Cg%20stroke%3D%22%2350382c%22%20stroke-width%3D%227%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M90%2080%2065%2052%2047%2048M166%2080%20191%2052%20209%2048M83%20111%2049%2094%2028%20104M77%20143%2042%20143%2025%20164M86%20176%2053%20196%2042%20218M173%20111%20207%2094%20228%20104M179%20143%20214%20143%20231%20164M170%20176%20203%20196%20214%20218%22%20fill%3D%22none%22%2F%3E%3Cellipse%20cx%3D%22128%22%20cy%3D%2287%22%20rx%3D%2238%22%20ry%3D%2236%22%20fill%3D%22%23a77d45%22%2F%3E%3Cellipse%20cx%3D%22128%22%20cy%3D%22153%22%20rx%3D%2266%22%20ry%3D%2274%22%20fill%3D%22%2382ad51%22%2F%3E%3Cpath%20d%3D%22M128%2082V225%22%20fill%3D%22none%22%2F%3E%3Cpath%20d%3D%22M90%20109Q78%20137%2087%20159%22%20fill%3D%22none%22%20stroke%3D%22%23b8d57d%22%20stroke-width%3D%2210%22%2F%3E%3Ccircle%20cx%3D%22114%22%20cy%3D%2269%22%20r%3D%225%22%20fill%3D%22%2350382c%22%20stroke%3D%22none%22%2F%3E%3Ccircle%20cx%3D%22142%22%20cy%3D%2269%22%20r%3D%225%22%20fill%3D%22%2350382c%22%20stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
wordTables.kana['お'].push(['おーろら','🌌']);
wordTables.abc.A.push(['Aurora','🌌']);
revisedPresetImages['おーろら']=revisedPresetImages.Aurora="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20256%20256%22%3E%3Crect%20x%3D%2212%22%20y%3D%2215%22%20width%3D%22232%22%20height%3D%22226%22%20rx%3D%2222%22%20fill%3D%22%2326395b%22%20stroke%3D%22%2350382c%22%20stroke-width%3D%226%22%2F%3E%3Cg%20fill%3D%22%23fff5d3%22%3E%3Ccircle%20cx%3D%2239%22%20cy%3D%2243%22%20r%3D%223%22%2F%3E%3Ccircle%20cx%3D%22104%22%20cy%3D%2235%22%20r%3D%223%22%2F%3E%3Ccircle%20cx%3D%22189%22%20cy%3D%2242%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22221%22%20cy%3D%2288%22%20r%3D%223%22%2F%3E%3Ccircle%20cx%3D%2261%22%20cy%3D%22132%22%20r%3D%223%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M20%2066%20Q68%20114%20110%2064T236%2055%20L236%20118%20Q177%2094%20136%20141T20%20125Z%22%20fill%3D%22%2375cfa0%22%20stroke%3D%22%2350382c%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M20%2084%20Q69%20128%20115%2088T236%2075%20L236%2099%20Q177%2084%20130%20127T20%20111Z%22%20fill%3D%22%23c6ed9c%22%2F%3E%3Cpath%20d%3D%22M20%20141%20Q72%20172%20122%20139T236%20137%20L236%20160%20Q183%20148%20134%20178T20%20163Z%22%20fill%3D%22%23b8a5e1%22%2F%3E%3Cpath%20d%3D%22M15%20211%2065%20168%20103%20204%20145%20158%20202%20204%20241%20178V231Q241%20241%20222%20241H34Q15%20241%2015%20224Z%22%20fill%3D%22%23e4eef4%22%20stroke%3D%22%2350382c%22%20stroke-width%3D%225%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E";
Object.assign(wordDescriptions,{'おーろら':'よぞらに ひろがる ひかり','おれんじ':'かわが あつい くだもの','みかん':'てで かわを むきやすい くだもの'});
wordTables.kana['る'].push(['るーびっくきゅーぶ','📖']);
wordTables.abc.R.push(['Rubik\'s Cube','📖']);
wordTables.abc.W.push(['Wasabi','📖'],['Waffle','📖']);
revisedPresetImages['るーびっくきゅーぶ']=revisedPresetImages["Rubik's Cube"]="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20256%20256%22%3E%3Cg%20stroke%3D%22%2350382c%22%20stroke-width%3D%226%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20fill%3D%22%23faf4dc%22%20d%3D%22M128%2024%20224%2076%20224%20180%20128%20232%2032%20180%2032%2076Z%22%2F%3E%3Cpath%20fill%3D%22%23f4ca43%22%20d%3D%22M128%2024l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%237bbd65%22%20d%3D%22M160%2041.33333333333333l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f5f3dc%22%20d%3D%22M192%2058.666666666666664l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23ee7851%22%20d%3D%22M96%2041.33333333333333l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%235699d6%22%20d%3D%22M128%2058.666666666666664l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f4ca43%22%20d%3D%22M160%2076l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23ee7851%22%20d%3D%22M64%2058.666666666666664l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%237bbd65%22%20d%3D%22M96%2076l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%235699d6%22%20d%3D%22M128%2093.33333333333333l32%2017.33-32%2017.33-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23ee7851%22%20d%3D%22M32%2076l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%235699d6%22%20d%3D%22M64%2093.33333333333333l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f4ca43%22%20d%3D%22M96%20110.66666666666666l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%237bbd65%22%20d%3D%22M32%20110.66666666666666l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f5f3dc%22%20d%3D%22M64%20128l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23ee7851%22%20d%3D%22M96%20145.33333333333331l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%235699d6%22%20d%3D%22M32%20145.33333333333331l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f4ca43%22%20d%3D%22M64%20162.66666666666666l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%237bbd65%22%20d%3D%22M96%20180l32%2017.33v34.67l-32-17.33Z%22%2F%3E%3Cpath%20fill%3D%22%235699d6%22%20d%3D%22M128%20128l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%23ee7851%22%20d%3D%22M160%20110.66666666666667l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%237bbd65%22%20d%3D%22M192%2093.33333333333334l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f4ca43%22%20d%3D%22M128%20162.66666666666666l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%237bbd65%22%20d%3D%22M160%20145.33333333333334l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f5f3dc%22%20d%3D%22M192%20128l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%23ee7851%22%20d%3D%22M128%20197.33333333333331l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%235699d6%22%20d%3D%22M160%20180l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3Cpath%20fill%3D%22%23f4ca43%22%20d%3D%22M192%20162.66666666666669l32-17.33v34.67l-32%2017.33Z%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
revisedPresetImages['わさび']=revisedPresetImages.Wasabi="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20256%20256%22%3E%3Cg%20stroke%3D%22%2350382c%22%20stroke-width%3D%226%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20fill%3D%22%238db65b%22%20d%3D%22M104%2053Q128%2042%20145%2069L157%20172Q156%20216%20124%20229Q94%20219%2089%20188L93%2087Z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22%23668b44%22%20d%3D%22M99%2091l49%2011m-52%2012%2051%2011m-53%2014%2053%2012m-51%2013%2048%2011m-42%2013%2035%208%22%2F%3E%3Cpath%20fill%3D%22%23a6cb71%22%20d%3D%22M112%2064Q70%2060%2043%2021Q90%208%20119%2043Q131%2011%20171%2015Q182%2048%20141%2067Z%22%2F%3E%3Cpath%20fill%3D%22%23a0c76b%22%20d%3D%22M170%20202q12-28%2032-17%2014%208%2010%2025%2018%202%2018%2016%200%2012-26%2012h-38q-20%200-17-13%202-13%2021-23Z%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
revisedPresetImages['わっふる']=revisedPresetImages.Waffle="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20256%20256%22%3E%3Cg%20stroke%3D%22%2350382c%22%20stroke-width%3D%226%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%2235%22%20y%3D%2236%22%20width%3D%22186%22%20height%3D%22186%22%20rx%3D%2236%22%20fill%3D%22%23d99948%22%2F%3E%3Crect%20x%3D%2246%22%20y%3D%2247%22%20width%3D%22164%22%20height%3D%22164%22%20rx%3D%2229%22%20fill%3D%22%23f4c879%22%2F%3E%3Cg%20fill%3D%22%23bc7834%22%20stroke-width%3D%224%22%3E%3Crect%20x%3D%2258%22%20y%3D%2259%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%2294%22%20y%3D%2259%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22130%22%20y%3D%2259%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22166%22%20y%3D%2259%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%2258%22%20y%3D%2295%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%2294%22%20y%3D%2295%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22130%22%20y%3D%2295%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22166%22%20y%3D%2295%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%2258%22%20y%3D%22131%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%2294%22%20y%3D%22131%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22130%22%20y%3D%22131%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22166%22%20y%3D%22131%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%2258%22%20y%3D%22167%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%2294%22%20y%3D%22167%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22130%22%20y%3D%22167%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3Crect%20x%3D%22166%22%20y%3D%22167%22%20width%3D%2227%22%20height%3D%2227%22%20rx%3D%225%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E";
Object.assign(wordDescriptions,{"るーれっと":"まわして あたりを きめる","るーびっくきゅーぶ":"いろを そろえる ぱずる","るびー":"あかい ほうせき","こいのぼり":"こどものひに かざる","たぬき":"いぬの なかま","ぬの":"ふくなどを つくる もの","ざぶとん":"すわる ときに つかう","ずきん":"あたまに かぶる もの","びーだま":"がらすで できた たま","べると":"ずぼんを とめる もの","ぱふぇ":"あいすや くだものの おかし","ふぇりー":"ひとや くるまを はこぶ ふね","よっと":"かぜの ちからで すすむ ふね","ろうそく":"ひを つけて あかるくする","わさび":"つーんと からい やさい","わっふる":"あみめの かたちの おかし"});
/* Bilingual preset aliases: reuse existing artwork without duplicating image files. */
const bilingualPresetAliases=[["abc","C","Chair","いす"],["abc","C","Cow","うし"],["abc","S","Sea","うみ"],["abc","S","Shrimp","えび"],["abc","P","Pencil","えんぴつ"],["abc","P","Picture book","えほん"],["abc","R","Rice ball","おにぎり"],["abc","S","Snack","おかし"],["abc","C","Crab","かに"],["abc","G","Giraffe","きりん"],["abc","M","Mushroom","きのこ"],["abc","S","Shoes","くつ"],["abc","C","Crane truck","くれーんしゃ"],["abc","C","Caterpillar","けむし"],["abc","Y","Yarn","けいと"],["abc","C","Cup","こっぷ"],["abc","C","Carp streamer","こいのぼり"],["abc","C","Concrete mixer","こんくりーとみきさーしゃ"],["abc","C","Cherry blossom","さくら"],["abc","P","Polar bear","しろくま"],["abc","B","Bullet train","しんかんせん"],["abc","E","Excavator","しょべるかー"],["abc","W","Watermelon","すいか"],["abc","S","Sparrow","すずめ"],["abc","S","Spoon","すぷーん"],["abc","S","School bus","すくーるばす"],["abc","C","Cicada","せみ"],["abc","R","Rice cracker","せんべい"],["abc","S","Soap","せっけん"],["abc","S","Sky","そら"],["abc","S","Soft serve","そふとくりーむ"],["abc","S","Sled","そり"],["abc","R","Raccoon dog","たぬき"],["abc","T","Tanker truck","たんくろーりー"],["abc","B","Butterfly","ちょうちょ"],["abc","C","Cheese","ちーず"],["abc","T","Tulip","ちゅーりっぷ"],["abc","C","Crane","つる"],["abc","B","Building blocks","つみき"],["abc","G","Gloves","てぶくろ"],["abc","L","Ladybug","てんとうむし"],["abc","H","Hand","て"],["abc","T","Tomato","とまと"],["abc","C","Clock","とけい"],["abc","T","Tractor","とらくたー"],["abc","E","Eggplant","なす"],["abc","P","Pear","なし"],["abc","W","Wave","なみ"],["abc","C","Carrot","にんじん"],["abc","M","Meat","にく"],["abc","S","Stuffed toy","ぬいぐるみ"],["abc","C","Coloring","ぬりえ"],["abc","C","Cloth","ぬの"],["abc","M","Mouse","ねずみ"],["abc","G","Green onion","ねぎ"],["abc","S","Seaweed","のり"],["abc","S","Saw","のこぎり"],["abc","S","Scissors","はさみ"],["abc","B","Bee","はち"],["abc","L","Ladder truck","はしごしゃ"],["abc","C","Chick","ひよこ"],["abc","S","Sunflower","ひまわり"],["abc","S","Ship","ふね"],["abc","B","Balloon","ふうせん"],["abc","F","Forklift","ふぉーくりふと"],["abc","S","Snake","へび"],["abc","H","Helicopter","へりこぷたー"],["abc","H","Helmet","へるめっと"],["abc","P","Pancake","ほっとけーき"],["abc","B","Broom","ほうき"],["abc","W","Wheel loader","ほいーるろーだー"],["abc","O","Ocean sunfish","まんぼう"],["abc","B","Beans","まめ"],["abc","P","Pillow","まくら"],["abc","M","Mandarin","みかん"],["abc","E","Ear","みみ"],["abc","I","Insect","むし"],["abc","W","Wheat","むぎ"],["abc","P","Purple","むらさき"],["abc","G","Glasses","めがね"],["abc","M","Melon","めろん"],["abc","P","Peach","もも"],["abc","M","Mole","もぐら"],["abc","F","Forest","もり"],["abc","M","Mountain","やま"],["abc","R","Roasted sweet potato","やきいも"],["abc","S","Snow","ゆき"],["abc","F","Finger","ゆび"],["abc","R","Ring","ゆびわ"],["abc","N","Night","よる"],["abc","Y","Yogurt","よーぐると"],["abc","T","Trumpet","らっぱ"],["abc","R","Ramen","らーめん"],["abc","S","Squirrel","りす"],["abc","R","Ribbon","りぼん"],["abc","R","Roulette","るーれっと"],["abc","R","Ruby","るびー"],["abc","F","Fishing lure","るあー"],["abc","R","Refrigerator","れいぞうこ"],["abc","T","Tow truck","れっかーしゃ"],["abc","C","Candle","ろうそく"],["abc","R","Robot","ろぼっと"],["abc","R","Road roller","ろーどろーらー"],["abc","C","Crocodile","わに"],["abc","C","Cotton candy","わたあめ"],["abc","G","Goose","がちょう"],["abc","S","Skeleton","がいこつ"],["abc","G","Gas station","がそりんすたんど"],["abc","D","Dumplings","ぎょうざ"],["abc","G","Gummy candy","ぐみ"],["abc","G","Gratin","ぐらたん"],["abc","G","Grapefruit","ぐれーぷふるーつ"],["abc","G","Game","げーむ"],["abc","E","Entrance","げんかん"],["abc","B","Burp","げっぷ"],["abc","G","Gorilla","ごりら"],["abc","R","Rice","ごはん"],["abc","G","Garbage truck","ごみしゅうしゅうしゃ"],["abc","C","Crayfish","ざりがに"],["abc","M","Magazine","ざっし"],["abc","C","Cushion","ざぶとん"],["abc","B","Bicycle","じてんしゃ"],["abc","A","Automobile","じどうしゃ"],["abc","V","Vending machine","じどうはんばいき"],["abc","P","Pants","ずぼん"],["abc","P","Picture encyclopedia","ずかん"],["abc","H","Hood","ずきん"],["abc","J","Jelly","ぜりー"],["abc","C","Cold","かぜ"],["abc","F","Fern","ぜんまい"],["abc","C","Cleaning cloth","ぞうきん"],["abc","D","Daikon","だいこん"],["abc","D","Dango","だんご"],["abc","D","Dump truck","だんぷかー"],["abc","N","Nosebleed","はなぢ"],["abc","K","Korean pancake","ちぢみ"],["abc","C","Curly noodles","ちぢれめん"],["abc","C","Crescent moon","みかづき"],["abc","T","Tidying up","かたづけ"],["abc","C","Canned food","かんづめ"],["abc","E","Electric train","でんしゃ"],["abc","T","Telephone","でんわ"],["abc","M","Microwave","でんしれんじ"],["abc","D","Drum","どらむ"],["abc","A","Acorn","どんぐり"],["abc","M","Motorcycle","ばいく"],["abc","G","Glass bottle","びん"],["abc","B","Biscuit","びすけっと"],["abc","M","Marble","びーだま"],["abc","P","Pig","ぶた"],["abc","B","Bulldozer","ぶるどーざー"],["abc","B","Bed","べっど"],["abc","L","Lunch box","べんとう"],["abc","B","Belt","べると"],["abc","B","Ball","ぼーる"],["abc","B","Boat","ぼーと"],["abc","B","Bread","ぱん"],["abc","P","Police car","ぱとかー"],["abc","P","Piano","ぴあの"],["abc","G","Green pepper","ぴーまん"],["abc","C","Custard pudding","ぷりん"],["abc","P","Pool","ぷーる"],["abc","P","Present","ぷれぜんと"],["abc","P","Pen","ぺん"],["abc","P","Plastic bottle","ぺっとぼとる"],["abc","M","Mailbox","ぽすと"],["abc","F","French fries","ぽてと"],["abc","P","Popcorn","ぽっぷこーん"],["abc","C","Cabbage","きゃべつ"],["abc","C","Candy","きゃんでぃ"],["abc","C","Camping","きゃんぷ"],["abc","C","Cucumber","きゅうり"],["abc","A","Ambulance","きゅうきゅうしゃ"],["abc","S","School lunch","きゅうしょく"],["abc","D","Dinosaur","きょうりゅう"],["abc","R","Race","きょうそう"],["abc","S","Siblings","きょうだい"],["abc","P","Photo","しゃしん"],["abc","T","Talking","しゃべる"],["abc","B","Bubbles","しゃぼんだま"],["abc","N","Ninja star","しゅりけん"],["abc","S","Shumai","しゅうまい"],["abc","V","Vermilion","しゅいろ"],["abc","S","Sliced bread","しょくぱん"],["abc","F","Fire engine","しょうぼうしゃ"],["abc","S","Soy sauce","しょうゆ"],["abc","R","Rice bowl","ちゃわん"],["abc","C","Chawanmushi","ちゃわんむし"],["abc","B","Brown","ちゃいろ"],["abc","I","Injection","ちゅうしゃ"],["abc","P","Parking lot","ちゅうしゃじょう"],["abc","C","Chocolate","ちょこれーと"],["abc","A","Anglerfish","ちょうちんあんこう"],["abc","K","Konjac","こんにゃく"],["abc","H","Hannya mask","はんにゃ"],["abc","B","Bath","にゅうよく"],["abc","D","Dairy cow","にゅうぎゅう"],["abc","T","Thundercloud","にゅうどうぐも"],["abc","G","Gnocchi","にょっき"],["abc","O","One hundred","ひゃく"],["abc","O","One hundred yen","ひゃくえん"],["abc","H","Hundred-yen shop","ひゃっきん"],["abc","H","Hyuganatsu","ひゅうがなつ"],["abc","L","Leopard","ひょう"],["abc","H","Hail","ひょう（雹）"],["abc","G","Gourd","ひょうたん"],["abc","M","Music","みゅーじっく"],["abc","M","Museum","みゅーじあむ"],["abc","M","Musical","みゅーじかる"],["abc","J","Japanese ginger","みょうが"],["abc","L","Llama","りゃま"],["abc","D","Dragon","りゅう"],["abc","S","Shooting star","りゅうせい"],["abc","D","Drift ice","りゅうひょう"],["abc","T","Travel","りょこう"],["abc","C","Cooking","りょうり"],["abc","B","Both hands","りょうて"],["abc","G","Gallery","ぎゃらりー"],["abc","O","Opposite","ぎゃく"],["abc","B","Backlight","ぎゃっこう"],["abc","B","Beef","ぎゅうにく"],["abc","B","Beef bowl","ぎゅうどん"],["abc","Q","Queue","ぎょうれつ"],["abc","F","Fish sausage","ぎょにくそーせーじ"],["abc","P","Potato","じゃがいも"],["abc","J","Jam","じゃむ"],["abc","F","Faucet","じゃぐち"],["abc","C","Charging","じゅうでん"],["abc","P","Pearl","しんじゅ"],["abc","W","Watering can","じょうろ"],["abc","S","Steam locomotive","じょうききかんしゃ"],["abc","W","Witch","まじょ"],["abc","M","Midnight sun","びゃくや"],["abc","B","Buffet","びゅっふぇ"],["abc","H","Hospital","びょういん"],["abc","C","Computer","こんぴゅーたー"],["abc","D","Dried gourd strips","かんぴょう"],["abc","O","One vote","いっぴょう"],["abc","T","Truck","とらっく"],["abc","T","Toy","おもちゃ"],["abc","P","Pumpkin","かぼちゃ"],["abc","F","Family","ふぁみりー"],["abc","G","Guava","ぐぁば"],["abc","H","Halloween","はろうぃん"],["abc","T","Tissue","てぃっしゅ"],["abc","T","Teacup","てぃーかっぷ"],["abc","F","Ferry","ふぇりー"],["abc","P","Parfait","ぱふぇ"],["abc","C","Chef","しぇふ"],["abc","F","Fork","ふぉーく"],["abc","S","Smartphone","すまーとふぉん"],["abc","W","Wombat","うぉんばっと"],["abc","E","Eight hundred","はっぴゃく"],["abc","T","Tuk-tuk","とぅくとぅく"],["abc","F","Fat macaron","とぅんかろん"],["abc","R","Read a book","ほんをよむ"],["abc","E","Eat an apple","りんごをたべる"],["abc","W","Wash a car","くるまをあらう"],["kana","う","うま","Horse"],["kana","い","いえ","House"],["kana","こ","こおり","Ice"],["kana","い","いんく","Ink"],["kana","く","くらげ","Jellyfish"],["kana","じ","じゃけっと","Jacket"],["kana","た","たこ（凧）","Kite"],["kana","か","かぎ","Key"],["kana","は","はっぱ","Leaf"],["kana","と","とりのす","Nest"],["kana","は","はな（鼻）","Nose"],["kana","じ","じょおう","Queen"],["kana","う","うずら","Quail"],["kana","し","しつもん","Question"],["kana","た","たいよう","Sun"],["kana","ゆ","ゆにこーん","Unicorn"],["kana","う","うえ","Up"],["kana","や","やさい","Vegetable"],["kana","ば","ばいおりん","Violin"],["kana","か","かざん","Volcano"],["kana","く","くじら","Whale"],["kana","う","うでどけい","Watch"],["kana","れ","れんとげん","X-ray"],["kana","も","もっきん","Xylophone"],["kana","よ","よーよー","Yo-yo"],["kana","き","きいろ","Yellow"],["kana","ど","どうぶつえん","Zoo"]];
for(const [table,key,name,source] of bilingualPresetAliases){
 const list=wordTables[table][key]||(wordTables[table][key]=[]);
 if(list.some(item=>item[0]===name))continue;
 const original=Object.values(wordTables[table==='kana'?'abc':'kana']).flat().find(item=>item[0]===source);
 list.push([name,original?.[1]||'📖']);
 if(wordAtlas[source])wordAtlas[name]=wordAtlas[source];
 if(wordImages[source])wordImages[name]=wordImages[source];
 if(revisedPresetImages[source])revisedPresetImages[name]=revisedPresetImages[source];
}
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
/* Remove only edge-connected near-white pixels; preserve enclosed white details. */
const wordTransparentCache=new Map();
function wordTransparent(value){
 if(wordTransparentCache.has(value))return wordTransparentCache.get(value);
 const task=new Promise(resolve=>{
  const im=new Image();im.onerror=()=>resolve(value);
  im.onload=()=>{try{
   const cv=document.createElement('canvas'),k=Math.min(1,256/Math.max(im.naturalWidth,im.naturalHeight));
   cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));
   const ctx=cv.getContext('2d',{willReadFrequently:true}),w=cv.width,h=cv.height;
   ctx.drawImage(im,0,0,w,h);const data=ctx.getImageData(0,0,w,h),p=data.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let tail=0,head=0,changed=false;
   const add=i=>{if(seen[i])return;seen[i]=1;const j=i*4,r=p[j],g=p[j+1],b=p[j+2];if(p[j+3]<=8||(Math.min(r,g,b)>=235&&Math.max(r,g,b)-Math.min(r,g,b)<=18))queue[tail++]=i};
   for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
   while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w),j=i*4;if(p[j+3]){p[j+3]=0;changed=true}if(x>0)add(i-1);if(x<w-1)add(i+1);if(y>0)add(i-w);if(y<h-1)add(i+w)}
   if(!changed){resolve(value);return}ctx.putImageData(data,0,0);resolve(cv.toDataURL('image/png'));
  }catch{resolve(value)}};
  im.src=value;
 });
 if(wordTransparentCache.size>=128)wordTransparentCache.delete(wordTransparentCache.keys().next().value);
 wordTransparentCache.set(value,task);return task;
}
function setCustomCardImage(img,value){img.src=value;wordTransparent(value).then(v=>{if(img.src===value)img.src=v})}
async function wordImageFromFile(file){return wordTransparent(await AsobiSecurity.resize(file,256))}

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
  const im=document.createElement('img');setCustomCardImage(im,record.value);im.alt='';im.loading='lazy';row.append(im);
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
 for(const id of ['kanaWordManage','abcWordManage']){
  const b=$(id);let timer=null,pointer=null,startX=0,startY=0;
  b.textContent='⚙ えカード登録（長押し）';
  b.setAttribute('aria-label','絵カード登録（1秒長押し）');
  b.style.touchAction='none';b.style.userSelect='none';b.style.webkitTouchCallout='none';
  const cancel=()=>{clearTimeout(timer);timer=null;pointer=null;b.style.filter=''};
  b.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||pointer!==null)return;
   e.preventDefault();pointer=e.pointerId;startX=e.clientX;startY=e.clientY;b.style.filter='brightness(.8)';
   timer=setTimeout(()=>{cancel();openWordManager()},1000);
  });
  b.addEventListener('pointermove',e=>{if(e.pointerId===pointer&&Math.hypot(e.clientX-startX,e.clientY-startY)>12)cancel()});
  for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(type,e=>{if(e.pointerId===pointer)cancel()});
  b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('click',e=>e.preventDefault());
  window.addEventListener('blur',cancel);
 }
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

function wordLabel(w){return w.replace(/（(?:雹|鼻|凧)）$/,'')}
function wordDisplay(id,w){w=wordLabel(w);return id==='kana'?kanaValue(w):abcLower?w.toLowerCase():w;}
const wordColorSwatches=Object.freeze({'むらさき':'#8a59ad','Purple':'#8a59ad','ちゃいろ':'#8e523a','Brown':'#8e523a','しゅいろ':'#ed5837','Vermilion':'#ed5837','きいろ':'#ffe23c','Yellow':'#ffe23c'});
let openCardPractice=null;
function renderWordCards(id){
 const panel=$(id+'Words');panel.hidden=!wordMode[id];if(!wordMode[id])return;
 panel.replaceChildren();const key=wordChoice[id];const heading=document.createElement('div');heading.className='word-heading';heading.textContent=wordDisplay(id,key)+' の ことば';panel.append(heading);const sound=document.createElement('button');sound.type='button';sound.className='word-sound';sound.textContent=speakEnabled?'🔊':'🔇';sound.setAttribute('aria-label','おと');sound.onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled&&'speechSynthesis'in window){speechQueueToken++;speechSynthesis.cancel()}sound.textContent=speakEnabled?'🔊':'🔇'};heading.append(sound);
 const cards=document.createElement('div');cards.className='word-cards';panel.append(cards);
 const items=wordItems(id,key);
 if(!items.length){const note=document.createElement('p');note.textContent='このもじの えカードは まだないよ';cards.append(note);return;}
 for(const [word,emoji,custom] of items){const group=document.createElement('div');group.className='word-card-group';const card=document.createElement('button');card.type='button';card.className='word-card';const img=wordImages[word],tile=wordAtlas[word],color=wordColorSwatches[word];if(!custom&&color){const frame=document.createElement('span');frame.className='word-picture';frame.setAttribute('aria-hidden','true');const swatch=document.createElement('span');swatch.style.cssText='display:block;width:78%;aspect-ratio:1;border-radius:18%;box-sizing:border-box;border:2px solid #54382d;background:'+color;frame.append(swatch);card.append(frame)}else if(custom||revisedPresetImages[word]){const picture=document.createElement('img');if(custom)setCustomCardImage(picture,custom);else picture.src=revisedPresetImages[word];picture.alt='';picture.onerror=()=>{picture.remove()};card.append(picture)}else if(tile){const frame=document.createElement('span');frame.className='word-art';frame.setAttribute('aria-hidden','true');const picture=document.createElement('img');picture.src='./word-art/words-'+String(tile[0]).padStart(2,'0')+'.webp?v=2';picture.alt='';picture.style.left=-(tile[1]%4)*100+'%';picture.style.top=-Math.floor(tile[1]/4)*100+'%';picture.onerror=()=>{frame.replaceChildren();frame.className='word-picture';frame.textContent=emoji||'📖'};frame.append(picture);card.append(frame)}else if(img){const picture=document.createElement('img');picture.src='./'+img;picture.alt='';card.append(picture)}else{const picture=document.createElement('span');picture.className='word-picture';picture.textContent=emoji||'📖';picture.setAttribute('aria-hidden','true');card.append(picture)}
 const label=document.createElement('span');label.className='word-label';const shown=wordDisplay(id,word),needle=wordDisplay(id,key);const at=shown.toLowerCase().indexOf(needle.toLowerCase());if(at>=0){label.append(document.createTextNode(shown.slice(0,at)));const mark=document.createElement('strong');mark.textContent=shown.slice(at,at+needle.length);label.append(mark,document.createTextNode(shown.slice(at+needle.length)))}else label.textContent=shown;card.append(label);card.onclick=()=>id==='kana'?say(kanaValue(wordLabel(word))):abcSpeak(word);group.append(card);const detail=id==='kana'&&!custom&&wordDescriptions[word];if(detail){const explain=document.createElement('button');explain.type='button';explain.className='word-explain';explain.textContent=detail;explain.onclick=()=>say(detail);group.append(explain)}{const practice=document.createElement('button');practice.type='button';practice.className='word-practice';practice.textContent='✏️';practice.title='れんしゅう';practice.setAttribute('aria-label',wordDisplay(id,word)+' を れんしゅう');practice.onclick=()=>openCardPractice?.(id,word,custom??null);group.append(practice)}cards.append(group)}
}
function chooseWord(id,key){wordChoice[id]=key;renderWordCards(id);if(id==='kana')say(kanaValue(key));else abcSpeakLetters(key);document.querySelectorAll('#'+id+'Grid button').forEach(b=>b.classList.toggle('word-selected',b.dataset.wordKey===key));}
function setWordMode(id,on){if(id==='kana'&&kanaRecording)return;wordMode[id]=on;const screenEl=$(id);screenEl.classList.toggle('word-mode',on);const toggle=$(id+'WordToggle');toggle.textContent=on?'もじあそび':'ことばあそび';toggle.setAttribute('aria-pressed',String(on));if(on)$(id+'DictationWrap').hidden=true;id==='kana'?renderKana():renderABC();}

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
function renderKana(){const root=$('kanaGrid');root.replaceChildren();root.classList.toggle('small-mode',kanaTab==='small');const values=(kanaTab==='basic'||kanaTab==='small')?basicRows.join('').split(''):kanaTab==='voiced'?voicedRows.map(r=>r.padEnd(10,'　')).join('').split(''):combos;values.forEach(ch=>{const b=document.createElement('button');if(kanaTab==='small'){const smallMap={つ:'っ',や:'ゃ',ゆ:'ゅ',よ:'ょ',あ:'ぁ',い:'ぃ',う:'ぅ',え:'ぇ',お:'ぉ'};ch=smallMap[ch]||'　'}if(ch==='　'){b.disabled=true;b.dataset.empty='true';b.textContent='';}else{b.textContent=kanaValue(ch);if(katakana&&kanaHiraHint&&toKata(ch)!==ch){const hint=document.createElement('span');hint.className='kana-hira-hint';hint.textContent=toHira(ch);hint.setAttribute('aria-hidden','true');b.append(hint)}if(ch==='ー'||ch==='゛'||ch==='゜')b.classList.add('kana-special');if(ch==='゛'||ch==='゜'){b.classList.add('kana-mark');b.onclick=()=>kanaMark(ch)}else b.onclick=()=>kanaAdd(ch);b.dataset.wordKey=ch;if(wordMode.kana){b.onclick=()=>chooseWord('kana',ch);b.classList.toggle('word-selected',wordChoice.kana===ch)}}root.append(b)});if(wordMode.kana&&!Array.from(root.children).some(b=>b.dataset.wordKey===wordChoice.kana)){const first=Array.from(root.children).find(b=>wordItems('kana',b.dataset.wordKey,false).length);if(first){wordChoice.kana=first.dataset.wordKey;first.classList.add('word-selected')}}document.querySelectorAll('[data-kana-tab]').forEach(b=>b.classList.toggle('chosen',b.dataset.kanaTab===kanaTab));kanaRefresh();renderWordCards('kana')}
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
const oldBack=goBack;goBack=function(){if(screen==='coloring'&&!confirm('ぬりえを おわる？ ぬったいろは きえるよ'))return;if(screen==='kana'){kanaUnits=[];recognition?.stop();kanaRecording=false;try{speechSynthesis.cancel()}catch(e){}}if(screen==='abc'){abcUnits=[];abcInputMessage='';$('abcDictation').value='';$('abcDictationWrap').hidden=true;try{speechSynthesis.cancel()}catch(e){}abcRefresh()}if(screen==='tracing'&&traceLevel<=3){show('traceMenu');return}oldBack()};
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
function abcSpeakLetters(s){const names={a:'ay',b:'bee',c:'see',d:'dee',e:'ee',f:'eff',g:'gee',h:'aitch',i:'eye',j:'jay',k:'kay',l:'ell',m:'em',n:'en',o:'oh',p:'pee',q:'cue',r:'are',s:'ess',t:'tee',u:'you',v:'vee',w:'double you',x:'ex',y:'why',z:'zee'};abcSpeak(Array.from(s.toLowerCase()).map(c=>names[c]).filter(Boolean).join(', '));}
function abcSpeak(s){if(!speakEnabled||!('speechSynthesis'in window)||!s)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='en-US';u.rate=.86;const vs=speechSynthesis.getVoices();const voice=vs.find(v=>v.lang==='en-US'&&v.localService)||vs.find(v=>v.lang.startsWith('en'));if(voice)u.voice=voice;speechSynthesis.speak(u)}catch(e){}}
function abcRefresh(){ $('abcText').textContent=abcLower?abcUnits.join('').toLowerCase():abcUnits.join('').toUpperCase();$('abcText').scrollLeft=$('abcText').scrollWidth;$('abcSound').textContent=speakEnabled?'🔊':'🔇';$('abcStatus').textContent=abcUnits.length>=40?'40もじまでだよ':abcInputMessage;for(const b of $('abcGrid').querySelectorAll('button'))b.disabled=(!wordMode.abc&&abcUnits.length>=40)||b.dataset.empty==='true';}
function renderABC(){const root=$('abcGrid');root.replaceChildren();for(let n=0;n<30;n++){const b=document.createElement('button');if(n<26){const letter=String.fromCharCode((abcLower?97:65)+n);b.setAttribute('aria-label',letter);for(const lower of [false,true]){const span=document.createElement('span');span.textContent=String.fromCharCode((lower?97:65)+n);span.className=lower===abcLower?'abc-primary':'abc-secondary';span.setAttribute('aria-hidden','true');b.append(span)}b.dataset.wordKey=letter.toUpperCase();b.classList.toggle('word-selected',wordMode.abc&&wordChoice.abc===b.dataset.wordKey);b.onclick=()=>{if(wordMode.abc){chooseWord('abc',letter.toUpperCase());return}if(abcUnits.length<40){abcUnits.push(letter);abcRefresh();abcSpeakLetters(letter)}}}else{b.dataset.empty='true';b.disabled=true;}root.append(b)}$('abcScript').textContent=abcLower?'小 こもじ abc':'大 おおもじ ABC';abcRefresh();renderWordCards('abc')}
$('openABC').onclick=()=>{setWordMode('abc',false);show('abc')};$('abcScript').onclick=()=>{abcLower=!abcLower;renderABC()};$('abcDelete').onclick=()=>{abcUnits.pop();abcRefresh()};$('abcClear').onclick=()=>{abcUnits=[];abcRefresh()};$('abcPlay').onclick=()=>abcSpeakLetters(abcUnits.join(''));$('abcSound').onclick=()=>{speakEnabled=!speakEnabled;if(!speakEnabled&&'speechSynthesis'in window)speechSynthesis.cancel();abcRefresh()};

$('abcDictationOpen').onclick=()=>{const field=$('abcDictation');$('abcDictationWrap').hidden=false;field.focus()};
$('abcDictationAdd').onclick=()=>{const field=$('abcDictation');const letters=field.value.normalize('NFKC').replace(/[^a-zA-Z]/g,'');if(!letters){abcInputMessage='ABCの もじを いれてね';abcRefresh();return}abcUnits.push(...Array.from(letters).slice(0,40-abcUnits.length));abcInputMessage='';field.value='';$('abcDictationWrap').hidden=true;abcRefresh()};
$('abcDictation').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('abcDictationAdd').click()}});

$('kanaWordToggle').onclick=()=>setWordMode('kana',!wordMode.kana);
$('abcWordToggle').onclick=()=>setWordMode('abc',!wordMode.abc);

initWordManager();


/* Guided typing practice: reuse the same keyboard and card artwork. */
(()=>{
 const state={id:null,items:[],index:-1,units:[],pos:0,hint:true,done:false};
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
  if(src||tile||wordImages[word]){const img=make('img');img.alt='';if(custom)setCustomCardImage(img,custom);else if(src)img.src=src;else if(tile){frame.classList.add('practice-atlas');img.src='./word-art/words-'+String(tile[0]).padStart(2,'0')+'.webp?v=2';img.style.left=-(tile[1]%4)*100+'%';img.style.top=-Math.floor(tile[1]/4)*100+'%'}else img.src='./'+wordImages[word];frame.append(img)}else frame.textContent=emoji||'📖';
  return frame;
 }
 function mark(){
  if(!state.id)return;
  const expected=state.units[state.pos];
  for(const b of $(state.id+'Grid').querySelectorAll('button'))b.classList.toggle('practice-key',state.hint&&!state.done&&b.dataset.wordKey===expected);
 }
 function render(){
  if(!state.id)return;const id=state.id,u=ui[id],entry=state.items[state.index];
  if(!entry)return;
  u.model.textContent=wordDisplay(id,entry.item[0]);
  u.progress.replaceChildren();
  state.units.forEach((ch,i)=>{const span=make('span',i<state.pos?'practice-complete':i===state.pos&&state.hint?'practice-current':'',id==='kana'?kanaValue(ch):abcLower?ch.toLowerCase():ch);u.progress.append(span)});
  u.status.textContent=state.done?'🌟 できた！':'おてほんと おなじ もじを おしてね';
  if(id==='kana'&&state.hint&&!state.done){const ch=state.units[state.pos],tab=combos.includes(ch)?'combo':'ぁぃぅぇぉゃゅょっ'.includes(ch)?'small':voicedRows.join('').includes(ch)?'voiced':'basic';if(kanaTab!==tab){kanaTab=tab;renderKana()}}
  mark();
 }
 function pick(i){
  if(i<0||i>=state.items.length)return;state.index=i;state.units=state.items[i].units;state.pos=0;state.done=false;
  const u=ui[state.id];u.select.value=String(i);u.picture.replaceChildren(art(state.items[i].item));render();
 }
 function random(){const n=state.items.length;if(!n)return;let i=Math.floor(Math.random()*n);if(n>1&&i===state.index)i=(i+1)%n;pick(i)}
 function stop(){
  if(!state.id)return;const id=state.id;$(id).classList.remove('practice-mode');ui[id].panel.hidden=true;ui[id].entry.textContent='✏️ ことばれんしゅう';state.id=null;
  for(const b of $(id+'Grid').querySelectorAll('button'))b.classList.remove('practice-key');
  if(state.returnToWord){if(id==='kana')kanaTab=state.previousTab;setWordMode(id,true)}else id==='kana'?renderKana():renderABC();
 }
 function start(id,selectedWord=null,selectedImage=null){
  if(state.id===id){stop();return}if(id==='kana'&&kanaRecording)return;
  stop();state.returnToWord=wordMode[id];state.previousTab=kanaTab;setWordMode(id,false);if(id==='kana'){kanaUnits=[];kanaRefresh()}else{abcUnits=[];abcRefresh()}
  state.id=id;state.items=pool(id,selectedWord!==null);state.index=-1;state.hint=true;state.done=false;
  const u=ui[id];u.select.replaceChildren();
  state.items.forEach((e,i)=>{const o=make('option','',wordDisplay(id,e.item[0])+(e.item[2]?' ★':''));o.value=String(i);u.select.append(o)});
  $(id+'DictationWrap').hidden=true;$(id).classList.add('practice-mode');u.panel.hidden=false;u.entry.textContent='れんしゅうを おわる';u.hint.textContent='ヒント ON';u.hint.setAttribute('aria-pressed','true');if(state.items.length){const selected=state.items.findIndex(e=>e.item[0]===selectedWord&&(e.item[2]??null)===selectedImage);if(selected>=0)pick(selected);else if(selectedWord!==null){stop();return}else random()}else{state.units=[];state.pos=0;state.done=true;u.picture.replaceChildren();u.model.textContent='';u.progress.replaceChildren();u.status.textContent='れんしゅうできる カスタムえカードを とうろくしてね';mark()}
 }
 for(const id of ['kana','abc']){
  const root=$(id),panel=make('div','practice-panel');panel.hidden=true;
  const picture=make('div','practice-picture'),body=make('div','practice-body'),model=make('div','practice-model'),progress=make('div','practice-progress'),status=make('div','practice-status');status.setAttribute('aria-live','polite');
  const tools=make('div','practice-tools'),select=make('select');select.setAttribute('aria-label','れんしゅうする ことば');select.onchange=()=>pick(Number(select.value));
  const hint=button('ヒント ON',()=>{state.hint=!state.hint;hint.textContent=state.hint?'ヒント ON':'ヒント OFF';hint.setAttribute('aria-pressed',String(state.hint));render()});
  tools.append(select,button('🎲 ランダム',random),hint,button('↻ もういちど',()=>pick(state.index)));
  body.append(model,progress,status,tools);panel.append(picture,body);root.insertBefore(panel,$(id+'Words'));
  const entry=button('✏️ ことばれんしゅう',()=>start(id));entry.className='practice-entry';root.querySelector('.kana-bottom-actions').append(entry);
  ui[id]={panel,picture,model,progress,status,select,hint,entry};
  $(id+'Grid').addEventListener('click',e=>{
   if(state.id!==id)return;const b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
   if(state.done||!b.dataset.wordKey)return;
   if(b.dataset.wordKey!==state.units[state.pos]){status.textContent='もういちど やってみよう';return}
   const ch=state.units[state.pos++];state.done=state.pos===state.units.length;
   if(state.done){const w=state.items[state.index].item[0];id==='kana'?say(kanaValue(wordLabel(w))):abcSpeak(wordLabel(w))}
   else id==='kana'?kanaSayUnit(ch):abcSpeakLetters(ch);
   render();
  },true);
 }
 openCardPractice=(id,word,image)=>start(id,word,image);
 const oldKana=renderKana,oldABC=renderABC;
 renderKana=function(){oldKana();if(state.id==='kana'){const u=ui.kana;u.model.textContent=wordDisplay('kana',state.items[state.index]?.item[0]||'');mark()}};
 renderABC=function(){oldABC();if(state.id==='abc'){const u=ui.abc;u.model.textContent=wordDisplay('abc',state.items[state.index]?.item[0]||'');mark()}};
 for(const id of ['kana','abc'])$(id+'Script').addEventListener('click',()=>{if(state.id===id)render()});
 const back=goBack;goBack=function(){if(state.id){stop();return}back()};
})();

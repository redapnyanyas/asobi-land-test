'use strict';
const studio=id=>document.getElementById(id);
const phoneTools=document.querySelector('.step-tools');
const sceneFiles=['','soft-bg-pasture.webp','soft-bg-cafe.webp','soft-bg-bench.webp'];
const paperColors=['','#e15460','#f79d3d','#78bca4','#6da4eb','#b88bd8'];
const paperNames=['なし','あか','オレンジ','みどり','あお','むらさき'];
let sceneIndex=0,sleeveColor=0;
function keyButton(label,action){
 const button=document.createElement('button');
 button.type='button';button.textContent=label;button.onclick=action;
 return button;
}
function selectIn(row,index){
 row.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
}
function addColor(parent,label,color,click){
 const b=keyButton(color?'':label,click);
 b.setAttribute('aria-label',label);
 if(color)b.style.setProperty('--paper',color);
 parent.append(b);
}
for(const key of document.querySelectorAll('.studio [data-close]'))key.onclick=()=>key.closest('dialog').close();
const wallPalette=['#ffe3b9','#ffc4ce','#b2e8e2','#bddaff','#d9c6f1'];
const paletteNames=['クリーム','ピンク','みどり','あお','むらさき'];
// The two pattern buttons follow the usual background and three photographs.
// Their colors are independent of the wallpaper controls in the save dialog.
let sceneColor=0;
const sceneMotif=()=>Math.max(0,sceneIndex-sceneFiles.length+1);
const sceneLayer=document.createElement('canvas');
sceneLayer.id='scenePattern';sceneLayer.setAttribute('aria-hidden','true');
studio('preview').prepend(sceneLayer);
function refreshScenePattern(){
 if(!sceneMotif())return;
 const {width,height}=studio('preview').getBoundingClientRect();
 if(!width||!height)return;
 const scale=Math.min(window.devicePixelRatio||1,2400/width,1800/height);
 sceneLayer.width=Math.round(width*scale);sceneLayer.height=Math.round(height*scale);
 paintPattern(sceneLayer,sceneMotif(),sceneColor);
}
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{
 refreshScenePattern();
 // Safe-area padding can settle after the orientation resize event.
 if(step===4&&compactStudio.matches)alignPreviewDecorations();
}).observe(studio('preview'));
else window.addEventListener('resize',refreshScenePattern,{passive:true});
function setScene(i){
 sceneIndex=i;
 const target=studio('preview');
 target.style.backgroundImage=sceneFiles[i]?'url('+sceneFiles[i]+')':'';
 sceneLayer.hidden=!sceneMotif();
 refreshScenePattern();
 selectIn(studio('sceneGrid'),i);
}
['いつもの','ぼくじょう','カフェ','ベンチ','ドット','しましま'].forEach((label,i)=>{
 const b=keyButton(label,()=>{setScene(i);studio('sceneDialog').close()});
 if(sceneFiles[i]){const img=new Image();img.src=sceneFiles[i];img.alt='';b.prepend(img)}
 if(i>=sceneFiles.length){
  const sample=document.createElement('canvas');
  sample.width=460;sample.height=260;sample.setAttribute('aria-hidden','true');b.prepend(sample);
 }
 studio('sceneGrid').append(b);
});
function setSceneColor(i){
 sceneColor=i;
 selectIn(studio('sceneColors'),i);
 studio('sceneGrid').querySelectorAll('canvas').forEach((c,index)=>paintPattern(c,index+1,i));
 refreshScenePattern();
}
wallPalette.forEach((color,i)=>addColor(studio('sceneColors'),paletteNames[i],color,()=>setSceneColor(i)));
setSceneColor(0);setScene(0);
studio('sceneOpen').onclick=()=>studio('sceneDialog').showModal();
function sleeveCard(color,i){
 const button=keyButton(paperNames[i],()=>{sleeveColor=i;render()});
 button.className='sleeve-choice';
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 38 29');svg.setAttribute('aria-hidden','true');
 function path(d,fill,stroke='',opacity='1',kind=''){
  const node=document.createElementNS(ns,'path');node.setAttribute('d',d);node.setAttribute('fill',fill);
  if(stroke)node.setAttribute('stroke',stroke);node.setAttribute('opacity',opacity);if(kind)node.setAttribute('class',kind);svg.append(node);
 }
 const cone='M5 3 Q19 9 33 3 C28 12 22 22 19 27 Q18 29 17 26 C13 21 8 10 5 3 Z';
 const tray='M3 7 L18 11 L35 7 L30 20 L18 24 L8 20 Z';
 if(color){
  button.style.setProperty('--sleeve-card-color',tint(color,.64));
  path(cone,color,tint(color,-.38),'1','paper-card-cone');
  path('M23 6 Q29 5 33 3 L19 27 Q18 29 17 26Z',tint(color,-.14),'','1','paper-card-cone');
  path('M7 5 Q19 10 30 5','none','#fff2e7','.66','paper-card-cone');
  path(tray,color,tint(color,-.35),'1','paper-card-tray');
  path('M3 7 L18 11 L18 24 L8 20Z',tint(color,.35),'','1','paper-card-tray');
 }else{
  path(cone,'none','#aa856f','.82','paper-card-cone');
  path('M8 24 L30 5','none','#875d42','1','paper-card-cone');
  path(tray,'none','#aa856f','.82','paper-card-tray');
  path('M8 24 L30 5','none','#875d42','1','paper-card-tray');
 }
 button.prepend(svg);return button;
}
paperColors.forEach((color,i)=>studio('sleeveRail').append(sleeveCard(color,i)));

// The top arcs of the six paper PNGs, left to right, in source pixels.
const paperTopArcs=[
 [344,680,410,817,651,820,725.7,678],
 [352.3,663,420,784,648,785,725.9,670],
 [384.3,708,448,761,619,764,683.3,709],
 [358.8,673,426,744,618,753,686.2,688],
 [350.8,689,418,854,637,858,713.3,687],
 [139,869,231,1047,829,1048,935,873]
];
function paperFrame(cone){
 const base=coneGeometry[cone],v=approvedConeSettings(cone);
 const w=base.w*v.cw/100,h=base.h*v.ch/100;
 return {x:base.x+(base.w-w)/2+v.cx,y:base.y+(base.h-h)/2+v.cy,w,h};
}
function coneAbovePaper(cone,foreground){
 const original=coneSvg(cone,foreground);
 if(!sleeveColor)return original;
 const [lx,ly,a,b,c,d,rx,ry]=paperTopArcs[cone],{x,y,w,h}=paperFrame(cone);
 const id=foreground?'paperRimNear':'paperRimFar';
 // Keep a few source pixels under the paper so the two antialiased edges
 // overlap. Trim both cone layers; leave the ice and the artwork untouched.
 const top=`M0 0 H1086 V${ry} H${rx} C${c} ${d} ${a} ${b} ${lx} ${ly} H0 Z`;
 return `<defs><clipPath id="${id}" clipPathUnits="userSpaceOnUse"><path d="${top}" transform="translate(${x} ${y}) scale(${w/1086} ${h/1448}) translate(0 4)"/></clipPath></defs>
 <g clip-path="url(#${id})">${original}</g>`;
}
// Each transparent PNG is aligned to the cone's original 1086×1448 frame.
// Red stores the paper lighting and grain; green stores ink coverage.
function paperSleeve(cone){
 if(!sleeveColor)return '';
 const color=paperColors[sleeveColor],{x,y,w,h}=paperFrame(cone);
 const values=[.924,.886,.823].map((paper,i)=>{
  const ink=parseInt(color.slice(1+i*2,3+i*2),16)/255*.86+.11;
  return `0.55 ${(ink-paper).toFixed(4)} 0 0 ${(paper-.55*.54).toFixed(4)}`;
 }).join(' ');
 return `<defs><filter id="sleeveTone" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${values} 0 0 0 1 0"/></filter></defs>
 <image href="sleeve-print-${cone}.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" filter="url(#sleeveTone)"/>`;
}
function swirlViewBox(shape){
 const p=approvedIceBounds(shape);
 return [p.x,p.y,p.w,p.h].join(' ');
}
const decorMenuToggle=studio('decorMenuToggle');
function setDecorExpanded(on){
 document.body.classList.toggle('decor-expanded',on);
 decorMenuToggle.setAttribute('aria-expanded',String(!on));
 decorMenuToggle.textContent=on?'↙ メニューをだす':'↗ メニューをかくす';
}
function toggleDecorMenu(){
 if(step!==4||!compactStudio.matches)return;
 cancelCustomHold();
 setDecorExpanded(!document.body.classList.contains('decor-expanded'));
 render();
}
// A fast tap after a drag may not produce click. Accept touch on release,
// but never activate twice, or accept a swipe that comes back to the button.
let menuTouch=null,lastMenuTouch=-Infinity;
decorMenuToggle.onpointerdown=e=>{
 if(e.pointerType!=='touch'){lastMenuTouch=-Infinity;return}
 menuTouch=e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
};
function menuTapWithin(e){
 return menuTouch?.id===e.pointerId&&Math.hypot(e.clientX-menuTouch.x,e.clientY-menuTouch.y)<=16&&
  decorMenuToggle.contains(document.elementFromPoint(e.clientX,e.clientY));
}
decorMenuToggle.onpointermove=e=>{
 if(menuTouch?.id===e.pointerId&&!menuTapWithin(e))menuTouch=null;
};
decorMenuToggle.onpointercancel=decorMenuToggle.onlostpointercapture=()=>{menuTouch=null};
decorMenuToggle.onpointerup=e=>{
 if(e.pointerType!=='touch')return;
 const activate=menuTapWithin(e);
 menuTouch=null;lastMenuTouch=performance.now();
 e.preventDefault();
 if(activate)toggleDecorMenu();
};
decorMenuToggle.onclick=e=>{
 if(e.detail&&performance.now()-lastMenuTouch<700){e.preventDefault();return}
 toggleDecorMenu();
};
function syncStudio(){
 document.body.dataset.step=step;
 decorMenuToggle.hidden=step!==4||!compactStudio.matches;
 if(decorMenuToggle.hidden&&document.body.classList.contains('decor-expanded'))setDecorExpanded(false);
 const rail=studio('sleeveRail'),title=studio('sleeveTitle');
 const label=state.cone===5?'カップの かみの いろを えらぼう':'コーンの かみの いろを えらぼう';
 rail.classList.toggle('waffle-holder',state.cone===5);
 if(title.textContent!==label)title.textContent=label;
 const slot=compactStudio.matches?studio('preview'):document.querySelector('.step-row');
 if(phoneTools.parentNode!==slot)slot.append(phoneTools);
 studio('sleeveRail').hidden=step!==0;
 selectIn(studio('sleeveRail'),sleeveColor);
}
compactStudio.addEventListener('change',()=>{page=0;render()});

// Presets store only bounded geometry, known indices and fingerprints of
// locally registered pictures. Never copy image bytes or load a persisted URL.
const presetKey='asobi-test-soft-decor-v1';
const finiteIn=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
function validArrangement(p){
 return p&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=18&&
  Array.isArray(p.items)&&p.items.length>0&&p.items.length<=20&&p.items.every(item=>{
   if(!item||!finiteIn(item.rx,-.5,1.5)||!finiteIn(item.ry,-.5,1.5)||
    !finiteIn(item.scale,.45,3)||!finiteIn(item.rotation,-360,360)||!['back','front'].includes(item.layer))return false;
   const k=item.index;
   if(k===-1)return typeof item.key==='string'&&/^[0-9a-f]{64}$/.test(item.key);
   if(!Number.isInteger(k)||k<0||k>=toppingArtKinds.length)return false;
   return Number.isInteger(item.color)&&finiteIn(item.color,0,k===3?7:k===4?5:0);
  });
}
function readArrangements(){return AsobiSecurity.records(presetKey,validArrangement).slice(0,12)}
let arrangements=readArrangements();
const presetStatus=studio('presetStatus');
async function pictureKey(src){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(src));
 return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function storeArrangements(next){
 try{
  localStorage.setItem(presetKey,JSON.stringify(next));
  arrangements=next;
  renderSavedPresets();
  return true;
 }catch{presetStatus.textContent='保存できません。空き容量を確認してください。';return false}
}
async function saveArrangement(replace=-1){
 const name=studio('presetName').value.trim();
 if(!name||name.length>18){presetStatus.textContent='名前を18文字以内で入れてください。';return}
 if(!decors.length){presetStatus.textContent='先に飾りを置いてください。';return}
 if(replace===-1&&arrangements.length>=12){presetStatus.textContent='12件まで登録できます。';return}
 if(replace!==-1&&!confirm('この配置で上書きしますか？'))return;
 const existing=arrangements;
 try{
  const items=await Promise.all(decors.map(async d=>{
   const {rx,ry,scale,layer}=d;
   const index=toppingArtKinds.indexOf(d.kind);
   const item={index,rx,ry,scale,layer,rotation:d.rotation%360,color:d.color};
   if(index===-1){
    if(!customs.some(c=>c.data===d.src))throw Error('missing');
    item.key=await pictureKey(d.src);
   }
   return item;
  }));
  if(existing!==arrangements||!studio('presetEditor').open)return;
  const entry={name,items};
  if(!validArrangement(entry))throw Error('invalid');
  const next=arrangements.slice();
  next[replace===-1?next.length:replace]=entry;
  if(storeArrangements(next)){presetStatus.textContent='登録しました。';studio('presetName').value=''}
 }catch{presetStatus.textContent='飾りの画像や配置を確認してください。'}
}
async function useArrangement(p,editing){
 const status=editing?presetStatus:studio('toast');
 const previous=decors;
 try{
  const byKey=new Map();
  if(p.items.some(item=>item.index===-1)){
   for(const custom of customs)byKey.set(await pictureKey(custom.data),custom);
  }
  if(previous!==decors||step!==4)return;
  const items=p.items.map(item=>{
   const {index,rx,ry,scale,rotation,layer}=item;
   const kind=toppingArtKinds[index]||null,color=kind?item.color:0;
   const custom=kind?null:byKey.get(item.key);
   if(!kind&&!custom)throw Error('missing');
   return {id:++serial,kind,rx,ry,scale,rotation,layer,color,autoPreset:!editing,
    label:kind?decorations[index][0]:custom.name,emoji:kind?decorations[index][1]:'🖼️',
    src:kind?toppingArt(kind,color):custom.data};
  });
  if(editing&&decors.length&&!confirm('今の飾りを選んだ配置に置き換えますか？'))return;
  const manual=editing?[]:decors.filter(d=>!d.autoPreset);
  decors=manual.concat(items.slice(0,20-manual.length));
  activeToppingId=null;
  if(editing){studio('presetName').value=p.name;studio('presetEditor').close();customPanelOpen=false}
  render();beep(650);
  status.textContent=manual.length+items.length>20?'かざりは 20こまで！':'かざったよ！';
 }catch{status.textContent=editing?'使った画像がありません。':'つかった えが みつからないよ'}
}
function renderSavedPresets(){
 const page=studio('presetList'),picker=studio('decorPresetButtons');
 page.replaceChildren();
 for(const b of picker.querySelectorAll('.saved-preset'))b.remove();
 arrangements.forEach((p,i)=>{
  const b=keyButton('★ '+p.name,()=>useArrangement(p,false));b.className='saved-preset';picker.append(b);
  const row=document.createElement('div'),label=document.createElement('strong');
  label.textContent=p.name;
  row.append(label,keyButton('編集',()=>useArrangement(p,true)),keyButton('上書き',()=>saveArrangement(i)),
   keyButton('削除',()=>{
    if(confirm('この配置を削除しますか？'))storeArrangements(arrangements.filter((_,j)=>j!==i));
   }));
  page.append(row);
 });
}
studio('presetSave').onclick=()=>saveArrangement();
studio('presetManage').onclick=()=>{
 presetStatus.textContent='';
 studio('presetEditor').showModal();
};
studio('presetOpen').onclick=()=>{
 studio('presetPicker').append(studio('decorPresetButtons'));
 studio('presetDialog').showModal();
};
studio('decorPresetButtons').addEventListener('click',e=>{
 if(e.target.closest('button')&&studio('presetDialog').open)studio('presetDialog').close();
});
studio('presetDialog').onclose=()=>studio('decorPresets').append(studio('decorPresetButtons'));
window.addEventListener('storage',e=>{if(e.key===presetKey){arrangements=readArrangements();renderSavedPresets()}});
renderSavedPresets();
if(new URLSearchParams(location.search).get('adjust')==='decor'){
 step=4;customPanelOpen=true;
 studio('presetManage').scrollIntoView({block:'nearest'});
}

// Some Android browsers lose transient activation while the canvas or share
// target is being prepared. Both actions below come from a fresh tap, and
// the download remains available even after rejection or cancellation.
function prepareOutput(share,direct,status){
 let source='',file;
 function clear(){
  if(source)URL.revokeObjectURL(source);
  source='';file=null;
  direct.hidden=share.hidden=true;
  direct.removeAttribute('href');
 }
 function prepare(blob,name){
  clear();
  source=URL.createObjectURL(blob);
  direct.download=name;direct.href=source;direct.hidden=false;
  try{
   file=new File([blob],name,{type:blob.type});
   share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));
  }catch{share.hidden=true}
  return source;
 }
 share.onclick=async()=>{
  if(!file||share.disabled)return;
  const pending=file;
  share.disabled=true;
  try{await navigator.share({files:[pending]})}
  catch(e){
   if(pending===file)status.textContent=e.name==='AbortError'?'もういちど えらべるよ':'ダウンロードを ためしてね';
  }finally{share.disabled=false}
 };
 return {prepare,clear};
}
const photoOutput=prepareOutput(photoSave,studio('photoDirect'),photoStatus);
const saveDialog=studio('saveDialog'),saveStatus=studio('saveStatus'),savePreview=studio('savePreview');
const saveOutput=prepareOutput(studio('saveShare'),studio('saveDirect'),saveStatus);
let wallpaper=false,pattern=0,wallColor=0,saveToken=0;
let normalPhoto,cutout;
// Use the same motif scale on the stage and in JPEGs. On a normal save the
// food is already drawn, so both the white pattern and its color go behind it.
function paintPattern(c,kind,color){
 const ctx=c.getContext('2d'),scale=c.width/1080,height=c.height/scale;
 ctx.save();ctx.scale(scale,scale);
 const behind=ctx.globalCompositeOperation==='destination-over';
 const fillBase=()=>{ctx.fillStyle=wallPalette[color];ctx.fillRect(0,0,1080,height)};
 if(!behind)fillBase();
 ctx.fillStyle='rgba(255,255,255,.44)';
 if(kind===1){
  for(let y=0;y<height+80;y+=104)for(let x=(y/104%2)*52;x<1080+50;x+=104){
   ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();
  }
 }else if(kind===2){
  ctx.save();ctx.rotate(-.36);
  for(let x=-height;x<1080;x+=128)ctx.fillRect(x,0,52,height+1080);
  ctx.restore();
 }
 if(behind)fillBase();
 ctx.restore();
}
function wallpaperCanvas(ice){
 const c=document.createElement('canvas');
 c.width=1080;
 const short=Math.min(screen.width,screen.height),long=Math.max(screen.width,screen.height);
 c.height=Math.round(c.width*Math.max(1.6,Math.min(2.4,long/Math.max(short,1))));
 paintPattern(c,pattern,wallColor);
 const ctx=c.getContext('2d');
 const k=Math.min(c.width*.85/ice.width,c.height*.59/ice.height);
 const w=ice.width*k,h=ice.height*k;
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(ice,(c.width-w)/2,c.height*.62-h/2,w,h);
 return c;
}
async function refreshSave(){
 const token=++saveToken;
 studio('saveNormal').setAttribute('aria-pressed',String(!wallpaper));
 studio('saveWall').setAttribute('aria-pressed',String(wallpaper));
 studio('wallControls').hidden=!wallpaper;
 selectIn(studio('wallPattern'),pattern);selectIn(studio('wallColors'),wallColor);
 savePreview.hidden=true;savePreview.removeAttribute('src');saveOutput.clear();
 saveStatus.textContent='じゅんびしているよ…';
 try{
  const ice=await (wallpaper?(cutout??=renderIcePhoto(true)):(normalPhoto??=renderIcePhoto(false)));
  if(token!==saveToken)return;
  const canvas=wallpaper?wallpaperCanvas(ice):ice;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));
  if(token!==saveToken)return;
  if(!blob)throw Error('encode');
  savePreview.src=saveOutput.prepare(blob,wallpaper?'softcream-wallpaper.jpg':'softcream.jpg');
  savePreview.hidden=false;
  saveStatus.textContent=wallpaper?'うえは とけいの ばしょだよ':'アイスの えを ほぞんするよ';
 }catch{if(token===saveToken){cutout=normalPhoto=null;saveStatus.textContent='つくれなかったよ。もういちど ためしてね'}}
}
function save(){
 if(saveDialog.open)return;
 wallpaper=false;saveDialog.showModal();refreshSave();
}
studio('saveNormal').onclick=()=>{wallpaper=false;refreshSave()};
studio('saveWall').onclick=()=>{wallpaper=true;refreshSave()};
wallPalette.forEach((color,i)=>addColor(studio('wallColors'),paletteNames[i],color,()=>{wallColor=i;refreshSave()}));
Array.from(studio('wallPattern').children).forEach((b,i)=>b.onclick=()=>{pattern=i;refreshSave()});
saveDialog.onclose=()=>{
 ++saveToken;normalPhoto=cutout=null;
 saveOutput.clear();savePreview.removeAttribute('src');savePreview.hidden=true;
};
window.addEventListener('pagehide',()=>{if(saveDialog.open)saveDialog.close()});
render();
prepareSprinkleMasks();

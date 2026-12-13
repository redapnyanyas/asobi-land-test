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
if(typeof ResizeObserver==='function')new ResizeObserver(refreshScenePattern).observe(studio('preview'));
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

// Full generated cutouts, aligned to the existing cone frame so the shape
// settings for the scoop, sauces and toppings are unchanged. The only mask
// is at the near lip, where the ice goes inside the cone.
const wrappedConeArt=[
 {width:230,height:474,box:[196, 32, 887, 1415],lip:'M-5 42C-2.5 44.5 5.5 52.2 10 57C14.5 61.8 17.5 68.2 22 71C26.5 73.8 32.3 72.0 37 74C41.7 76.0 45.5 81.2 50 83C54.5 84.8 60.0 83.7 64 85C68.0 86.3 70.3 90.7 74 91C77.7 91.3 81.8 86.2 86 87C90.2 87.8 94.3 94.7 99 96C103.7 97.3 109.0 94.7 114 95C119.0 95.3 123.3 98.3 129 98C134.7 97.7 142.3 94.3 148 93C153.7 91.7 157.8 91.7 163 90C168.2 88.3 174.0 85.5 179 83C184.0 80.5 188.3 77.2 193 75C197.7 72.8 202.8 73.3 207 70C211.2 66.7 213.2 60.0 218 55C222.8 50.0 233.0 42.5 236 40L238 476H-8Z'},
 {width:239,height:474,box:[197, 36, 884, 1414],lip:'M-5 55C-2.3 56.5 5.3 62.3 11 64C16.7 65.7 24.0 63.3 29 65C34.0 66.7 36.7 71.8 41 74C45.3 76.2 50.2 76.3 55 78C59.8 79.7 65.2 82.5 70 84C74.8 85.5 79.2 85.3 84 87C88.8 88.7 94.3 92.7 99 94C103.7 95.3 107.8 93.7 112 95C116.2 96.3 119.7 101.3 124 102C128.3 102.7 132.7 99.7 138 99C143.3 98.3 150.5 99.2 156 98C161.5 96.8 164.7 94.0 171 92C177.3 90.0 187.0 88.8 194 86C201.0 83.2 207.2 79.0 213 75C218.8 71.0 223.7 66.3 229 62C234.3 57.7 242.3 51.2 245 49L247 476H-8Z'},
 {width:232,height:464,box:[211, 59, 875, 1390],lip:'M-6 45C-3.0 45.7 6.0 47.2 12 49C18.0 50.8 24.0 53.5 30 56C36.0 58.5 41.8 62.2 48 64C54.2 65.8 60.0 66.0 67 67C74.0 68.0 81.7 68.8 90 70C98.3 71.2 107.5 74.5 117 74C126.5 73.5 138.2 68.2 147 67C155.8 65.8 162.2 68.7 170 67C177.8 65.3 186.7 60.3 194 57C201.3 53.7 206.7 51.5 214 47C221.3 42.5 234.0 32.8 238 30L240 466H-8Z'},
 {width:236,height:473,box:[213, 34, 873, 1414],lip:'M-7 34C-4.5 35.7 3.2 40.3 8 44C12.8 47.7 17.7 52.8 22 56C26.3 59.2 29.7 62.2 34 63C38.3 63.8 42.7 59.5 48 61C53.3 62.5 60.3 69.5 66 72C71.7 74.5 77.0 75.3 82 76C87.0 76.7 91.0 74.3 96 76C101.0 77.7 106.5 85.3 112 86C117.5 86.7 123.2 79.7 129 80C134.8 80.3 141.3 88.2 147 88C152.7 87.8 158.0 81.3 163 79C168.0 76.7 172.3 75.8 177 74C181.7 72.2 186.7 69.2 191 68C195.3 66.8 198.7 69.5 203 67C207.3 64.5 210.7 58.5 217 53C223.3 47.5 237.0 37.2 241 34L244 475H-8Z'},
 {width:243,height:484,box:[179, 10, 901, 1437],lip:'M-5 33C-3.0 34.8 2.8 39.5 7 44C11.2 48.5 14.5 55.3 20 60C25.5 64.7 32.5 68.0 40 72C47.5 76.0 56.7 79.8 65 84C73.3 88.2 82.2 92.0 90 97C97.8 102.0 106.7 109.8 112 114C117.3 118.2 116.7 123.5 122 122C127.3 120.5 135.3 111.5 144 105C152.7 98.5 164.3 88.3 174 83C183.7 77.7 193.7 77.5 202 73C210.3 68.5 216.3 62.7 224 56C231.7 49.3 244.0 36.8 248 33L251 486H-8Z'},
 {width:400,height:279,box:[38, 378, 1046, 1173],lip:'M-7 82C-3.7 84.2 6.0 91.5 13 95C20.0 98.5 28.8 99.8 35 103C41.2 106.2 43.5 111.8 50 114C56.5 116.2 66.8 114.5 74 116C81.2 117.5 87.3 119.7 93 123C98.7 126.3 101.3 135.3 108 136C114.7 136.7 126.2 128.3 133 127C139.8 125.7 141.7 125.3 149 128C156.3 130.7 169.0 142.5 177 143C185.0 143.5 190.2 132.7 197 131C203.8 129.3 211.2 131.2 218 133C224.8 134.8 230.2 143.3 238 142C245.8 140.7 257.7 127.7 265 125C272.3 122.3 276.5 124.5 282 126C287.5 127.5 290.7 135.7 298 134C305.3 132.3 317.5 118.3 326 116C334.5 113.7 342.3 121.8 349 120C355.7 118.2 360.2 109.3 366 105C371.8 100.7 377.2 99.3 384 94C390.8 88.7 403.2 76.5 407 73L408 281H-8Z'},
];
function dressedConeSvg(cone,front){
 if(!sleeveColor)return coneSvg(cone,front);
 const art=wrappedConeArt[cone];
 const [left,top,right,bottom]=art.box;
 const base=coneGeometry[cone],settings=approvedConeSettings(cone);
 const w=base.w*settings.cw/100,h=base.h*settings.ch/100;
 const x=base.x+(base.w-w)/2+settings.cx+w*left/1086;
 const y=base.y+(base.h-h)/2+settings.cy+h*top/1448;
 const sx=w*(right-left)/(1086*art.width),sy=h*(bottom-top)/(1448*art.height);
 const file='sleeved-cone-'+cone+'-'+sleeveColor+'.webp';
 const image='<image href="'+file+'" width="'+art.width+'" height="'+art.height+'"/>';
 const layer=front?'<clipPath id="wrappedConeLip"><path d="'+art.lip+'"/></clipPath>'+
   '<g clip-path="url(#wrappedConeLip)">'+image+'</g>':image;
 return '<g transform="translate('+x+' '+y+') scale('+sx+' '+sy+')">'+layer+'</g>';
}
function swirlViewBox(shape){
 const p=approvedIceBounds(shape);
 return [p.x,p.y,p.w,p.h].join(' ');
}
function syncStudio(){
 document.body.dataset.step=step;
 const rail=studio('sleeveRail'),label=state.cone===5?'カップの かみうけ':'コーンの かみ';
 rail.classList.toggle('waffle-holder',state.cone===5);
 rail.setAttribute('aria-label',label);
 if(rail.querySelector('strong').textContent!==label)rail.querySelector('strong').textContent=label;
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

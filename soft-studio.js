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
function setScene(i){
 sceneIndex=i;
 const target=studio('preview');
 target.style.backgroundImage=i?'url('+sceneFiles[i]+')':'';
 selectIn(studio('sceneGrid'),i);
}
['いつもの','ぼくじょう','カフェ','ベンチ'].forEach((label,i)=>{
 const b=keyButton(label,()=>{setScene(i);studio('sceneDialog').close()});
 if(i){const img=new Image();img.src=sceneFiles[i];img.alt='';b.prepend(img)}
 studio('sceneGrid').append(b);
});
setScene(0);
studio('sceneOpen').onclick=()=>studio('sceneDialog').showModal();
paperColors.forEach((color,i)=>addColor(studio('sleeveRail'),paperNames[i],color,()=>{sleeveColor=i;render()}));

// Normalized wall widths sampled from each foreground image, before the
// per-cone transform. Nothing moves the existing rim or stretches the cone.
function paperSleeve(cone){
 if(!sleeveColor)return '';
 const [a,b,c,d]=[[31,66,41,56],[32,67,41,57],[33,65,42,55],[32,64,41,54],[31,67,42,56],[6,94,19,79]][cone];
 const base=coneGeometry[cone],v=approvedConeSettings(cone);
 const w=base.w*v.cw/100,h=base.h*v.ch/100;
 const x=base.x+(base.w-w)/2+v.cx,y=base.y+(base.h-h)/2+v.cy;
 const path='M'+a+' 46 Q50 51 '+b+' 46 L'+d+' 76 Q50 79 '+c+' 76 Z';
 return '<defs><linearGradient id="paperLight">'+
  '<stop stop-color="#6a3c2a" stop-opacity=".17"/><stop offset=".28" stop-color="white" stop-opacity=".19"/>'+
  '<stop offset=".52" stop-color="white" stop-opacity=".04"/><stop offset="1" stop-color="#57271c" stop-opacity=".34"/>'+
  '</linearGradient><pattern id="paperLines" patternUnits="userSpaceOnUse" width="2" height="2">'+
  '<path d="M0 .3H1.2M.9 1.6H2" stroke="#fff" stroke-width=".24" opacity=".2"/></pattern>'+
  '<path id="paperShape" d="'+path+'"/></defs>'+
  '<g transform="translate('+x+' '+y+') scale('+w/100+' '+h/100+')">'+
  '<use href="#paperShape" fill="'+paperColors[sleeveColor]+'"/><use href="#paperShape" fill="url(#paperLight)"/>'+
  '<use href="#paperShape" fill="url(#paperLines)"/>'+
  '<path d="M'+(b-4)+' 47.6 L'+(d-2)+' 76" stroke="#703d2a" stroke-opacity=".22" stroke-width=".65"/>'+
  '<path d="M'+a+' 46 Q50 51 '+b+' 46" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width=".65"/></g>';
}
function swirlViewBox(shape){
 const p=approvedIceBounds(shape);
 return [p.x,p.y,p.w,p.h].join(' ');
}
function syncStudio(){
 document.body.dataset.step=step;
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
const wallPalette=['#ffe3b9','#ffc4ce','#b2e8e2','#bddaff','#d9c6f1'];
function wallpaperCanvas(ice){
 const c=document.createElement('canvas');
 c.width=1080;
 const short=Math.min(screen.width,screen.height),long=Math.max(screen.width,screen.height);
 c.height=Math.round(c.width*Math.max(1.6,Math.min(2.4,long/Math.max(short,1))));
 const ctx=c.getContext('2d');
 ctx.fillStyle=wallPalette[wallColor];ctx.fillRect(0,0,c.width,c.height);
 ctx.fillStyle='rgba(255,255,255,.44)';
 if(pattern===1){
  for(let y=0;y<c.height+80;y+=104)for(let x=(y/104%2)*52;x<c.width+50;x+=104){
   ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();
  }
 }else if(pattern===2){
  ctx.save();ctx.rotate(-.36);
  for(let x=-c.height;x<c.width;x+=128)ctx.fillRect(x,0,52,c.height+c.width);
  ctx.restore();
 }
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
wallPalette.forEach((color,i)=>addColor(studio('wallColors'),['クリーム','ピンク','みどり','あお','むらさき'][i],color,()=>{wallColor=i;refreshSave()}));
Array.from(studio('wallPattern').children).forEach((b,i)=>b.onclick=()=>{pattern=i;refreshSave()});
saveDialog.onclose=()=>{
 ++saveToken;normalPhoto=cutout=null;
 saveOutput.clear();savePreview.removeAttribute('src');savePreview.hidden=true;
};
window.addEventListener('pagehide',()=>{if(saveDialog.open)saveDialog.close()});
render();
prepareSprinkleMasks();

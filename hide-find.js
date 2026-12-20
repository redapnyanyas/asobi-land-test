'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const image=src=>{const img=new Image();img.alt='';img.draggable=false;img.src=src;return img};
 const scenes={
  park:['こうえん',[[11,31],[34,33],[76,36],[19,72],[70,62],[51,75],[89,81]],['いぬ','うさぎ','すずめ','ねこ','ぱんだ','きつね']],
  market:['スーパー',[[12,35],[49,23],[80,31],[31,47],[15,76],[45,77],[81,74]],['ねずみ','ねこ','いぬ','うさぎ','ひよこ','ぱんだ']],
  sea:['すいぞくかん',[[14,25],[36,22],[76,23],[23,49],[68,48],[12,79],[46,72],[82,77]],['さかな','たこ','らっこ','まんぼう','ぺんぎん','かめ']],
  halloween:['ハロウィン',[[20,23],[48,26],[21,49],[73,46],[17,76],[50,75],[83,73]],['おばけ','こうもり','くろねこ','がいこつ','かぼちゃ','みいら']],
  build:['こうじげんば',[[21,40],[48,32],[80,21],[76,50],[15,73],[47,73],[80,73]],['だんぷかー','ぶるどーざー','くれーんしゃ','ろーどろーらー','いぬ','ねこ']]
 };
 const stock={いぬ:[0,4],うさぎ:[0,6],すずめ:[2,5],ねこ:[4,5],ぱんだ:[10,9],きつね:[1,3],ねずみ:[4,6],ひよこ:[4,15],さかな:[1,14],たこ:[16,1],らっこ:[13,0],まんぼう:[5,10],ぺんぎん:[10,15],かめ:[1,0],だんぷかー:[22,12],ぶるどーざー:[23,1],くれーんしゃ:[23,9],ろーどろーらー:[24,3],おばけ:['01',0],こうもり:['01',1],くろねこ:['04',1],がいこつ:['04',2],かぼちゃ:['04',0],みいら:['01',2]};
 function mix(list){
  const a=[...list];for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
 }
 const preference='asobi:hide:selection';
 let ids=[],custom=[],tab='cards',draft,page,turn=0,current=null,saved=null;
 try{const v=JSON.parse(localStorage.getItem(preference));if(Array.isArray(v))ids=v.filter(x=>typeof x==='string')}catch{}
 // Read only. Opening this game first must not create an empty database at version 1.
 function stored(dbName,store){
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open(dbName);let absent=false;
   r.onupgradeneeded=()=>{absent=true;r.transaction.abort()};
   r.onerror=()=>absent?resolve([]):reject(r.error);
   r.onsuccess=()=>{
    const db=r.result;
    if(!db.objectStoreNames.contains(store)){db.close();resolve([]);return}
    const op=db.transaction(store).objectStore(store).getAll();db.close();
    op.onsuccess=()=>resolve(op.result);op.onerror=()=>reject(op.error);
   };
  });
 }
 async function load(){
  const [cards,stamps]=await Promise.all([stored('asobi-custom-word-cards','cards'),stored('asobi-land-extra-v1','stamp')]);
  const rows=[];
  for(const [source,a] of [['cards',cards],['stamps',stamps]])for(const v of a){
   const id=source==='cards'?v?.key:v?.id,data=source==='cards'?v?.value:v?.data;
   if(typeof id==='string'&&AsobiSecurity.storedImage(data))rows.push({source,id:source+':'+id,data,name:typeof v.name==='string'?v.name.slice(0,80):'スタンプ'});
  }
  custom=rows;
 }
 function picker(){
  for(const k of ['cards','stamps'])$(k).setAttribute('aria-pressed',String(tab===k));
  const all=custom.filter(x=>x.source===tab),box=$('library');box.replaceChildren();
  if(!all.length)box.append(el('p','まだ登録されていません。'));
  for(const v of all.slice(page*12,page*12+12)){
   const b=el('button');b.append(image(v.data),el('span',v.name));
   b.setAttribute('aria-pressed',String(draft.has(v.id)));
   b.onclick=()=>{if(draft.has(v.id))draft.delete(v.id);else draft.add(v.id);picker()};box.append(b);
  }
  $('prev').disabled=!page;$('next').disabled=all.length<=(page+1)*12;
  $('count').textContent=(page+1)+' / '+Math.max(1,Math.ceil(all.length/12))+'　選択 '+draft.size+'枚';
 }
 for(const k of ['cards','stamps'])$(k).onclick=()=>{tab=k;page=0;picker()};
 $('prev').onclick=()=>{page--;picker()};$('next').onclick=()=>{page++;picker()};
 $('cancel').onclick=()=>$('parent').close();
 $('save').onclick=()=>{
  try{localStorage.setItem(preference,JSON.stringify([...draft]));ids=[...draft];$('status').textContent=ids.length?ids.length+'まいから さがすよ':'おまかせ'}
  catch{$('status').textContent='保存できませんでした。'}
  $('parent').close();
 };
 let timer;
 function cancel(){clearTimeout(timer);$('list').classList.remove('hold')}
 function hold(){
  cancel();$('list').classList.add('hold');
  timer=setTimeout(async()=>{
   cancel();
   try{await load();if(current)return;draft=new Set(custom.filter(x=>ids.includes(x.id)).map(x=>x.id));page=0;picker();$('parent').showModal()}
   catch{$('status').textContent='登録した絵を読み込めませんでした。'}
  },1000);
 }
 $('list').onpointerdown=e=>{if(e.isPrimary)hold()};
 $('list').onkeydown=e=>{if(!e.repeat&&['Enter',' '].includes(e.key))hold()};
 for(const type of ['keyup','blur','pointerup','pointerleave','pointercancel'])$('list').addEventListener(type,cancel);
 const sheet=()=>{const c=el('canvas');c.width=c.height=240;return c};
 async function render(v){
  const c=sheet(),ctx=c.getContext('2d',{willReadFrequently:true});
  if(typeof v==='string'){
   const [n,k]=stock[v],img=image(typeof n==='string'?'sticker-art-'+n+'.webp':'word-art/words-'+String(n).padStart(2,'0')+'.webp?v=2');
   await img.decode();const w=img.naturalWidth/4,h=img.naturalHeight/4;
   ctx.drawImage(img,k%4*w,Math.floor(k/4)*h,w,h,0,0,240,240);
  }else{
   const img=image(await AsobiWordCardArt.transparentBackground(v.data));await img.decode();
   const k=232/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;
   ctx.drawImage(img,(240-w)/2,(240-h)/2,w,h);
  }
  // Measure the visible area so transparent margins do not hide a small picture entirely.
  const pixels=ctx.getImageData(0,0,240,240).data;
  let sum=0,line=0,rows=[];
  for(let y=0;y<240;y++){for(let x=0;x<240;x++)sum+=pixels[(y*240+x)*4+3];rows.push(sum)}
  if(!sum)throw Error('empty');
  while(rows[line]<sum*.25)line++;
  return {c,line,name:typeof v==='string'?v:v.name};
 }
 function at(n,x,y){n.style.left=x+'%';n.style.top=y+'%'}
 function spawn(round,pic,[x,y],target){
  const b=el('button'),c=sheet(),ctx=c.getContext('2d'),size=round.lesson?26:20;
  at(b,x-size/2,y-size/2);b.style.width=b.style.height=size+'%';b.append(c);
  b.setAttribute('aria-label','ここを こする');$('scene').append(b);
  ctx.drawImage(pic.c,0,0);ctx.clearRect(0,pic.line+1,240,240);
  let marker;
  if(target){
   marker=el('div');marker.setAttribute('aria-label',pic.name);
   const icon=sheet();icon.getContext('2d').drawImage(pic.c,0,0);marker.append(icon);$('targets').append(marker);
  }
  function reveal(){
   if(b.disabled)return;
   ctx.clearRect(0,0,240,240);ctx.drawImage(pic.c,0,0);b.className='found';b.disabled=true;b.setAttribute('aria-label',pic.name);
   if(marker){marker.className='found';round.left--}
   if(round.left||round.done)return;
   round.done=true;
   $('scene').querySelector('.clue')?.remove();$('scene').classList.add('complete');
   $('hint').textContent='みつけたね！';$('hint').className='win';
   round.all.forEach(show=>show());
   for(let j=0;j<24;j++){
    const s=el('i');s.className='sparkle';s.style.left=Math.random()*98+'%';s.style.animationDelay=Math.random()*.5+'s';s.style.backgroundColor=['#ff7256','#ffdc43','#66ffe4'][j%3];$('scene').append(s);
   }
  }
  round.all.push(reveal);
  let last,travel=0;
  function rub(e){
   if(b.disabled)return;
   const r=b.getBoundingClientRect(),px=(e.clientX-r.left)*240/r.width,py=(e.clientY-r.top)*240/r.height;
   if(px<0||px>240||py<0||py>240){last=null;return}
   ctx.save();ctx.beginPath();ctx.arc(px,py,67,0,2*Math.PI);ctx.clip();ctx.clearRect(0,0,240,240);ctx.drawImage(pic.c,0,0);ctx.restore();
   if(last)travel+=Math.hypot(px-last.x,py-last.y);
   last={x:px,y:py};if(travel>=108)reveal();
  }
  b.onpointerdown=e=>{if(e.isPrimary){b.setPointerCapture(e.pointerId);last=null;rub(e)}};
  b.onpointermove=e=>{if(e.isPrimary&&b.hasPointerCapture(e.pointerId))rub(e)};
  b.onclick=e=>{if(!e.detail)reveal()};
 }
 function screen(){
  $('menu').hidden=!!current;$('game').hidden=!current;
  $('end').hidden=!saved;$('again').hidden=$('choose').hidden=!!saved;
  $('hint').className=current?.done?'win':'';
  $('hint').textContent=current?.done?'みつけたね！':saved?'こすってみよう':'どこかな？';
 }
 async function play(key,lesson=false){
  const ticket=++turn,places=scenes[key],pool=mix(places[2]);
  const prev=current?.key===key?current.first:null;
  const spots=lesson?[[50,50]]:mix(places[1]);if(spots[0]===prev)spots.push(spots.shift());
  const round={key,all:[],lesson,first:spots[0]};
  current=round;screen();$('scene').className='';$('scene').replaceChildren(image('hide-'+key+'.webp'));$('targets').replaceChildren();
  try{
   let targets=[];
   if(ids.length&&!lesson){
    await load();
    for(const pic of mix(custom.filter(v=>ids.includes(v.id)))){
     try{targets.push(await render(pic))}catch{}
     if(targets.length===3)break;
    }
   }
   if(!targets.length)targets=await Promise.all(pool.splice(0,lesson?1:3).map(render));
   const extra=await Promise.all(pool.slice(0,lesson?0:3).map(render));
   if(ticket!==turn)return;
   round.left=targets.length;
   [...targets,...extra].forEach((pic,i)=>spawn(round,pic,spots[i],i<targets.length));
   if(lesson){
    const n=el('span','ここを こすろう');n.className='clue';at(n,50,31);$('scene').append(n);
   }
  }catch{if(ticket===turn){$('hint').textContent='もういちど ためしてね';round.failed=true}}
 }
 function menu(){turn++;current=null;screen();$('scene').replaceChildren();$('targets').replaceChildren()}
 const keys=Object.keys(scenes);
 for(const key of [...keys,'mix']){
  const b=el('button');
  if(key==='mix'){
   const grid=el('span');for(const k of keys.slice(0,4))grid.append(image('hide-'+k+'.webp'));
   b.className='mix';b.append(grid,el('strong','？'));
  }else b.append(image('hide-'+key+'.webp'));
  b.append(el('b',scenes[key]?.[0]||'おまかせ'));
  b.onclick=()=>play(key==='mix'?mix(keys)[0]:key);$('places').append(b);
 }
 $('choose').onclick=menu;$('again').onclick=()=>play(current.key);
 $('help').onclick=()=>$('guide').showModal();$('closeGuide').onclick=()=>$('guide').close();
 $('try').onclick=()=>{
  $('guide').close();if(saved||current&&!current.left&&!current.done&&!current.failed)return;
  saved={current,nodes:[...$('scene').childNodes],targets:[...$('targets').childNodes]};
  play('park',true);
 };
 $('end').onclick=()=>{
  turn++;current=saved.current;$('scene').replaceChildren(...saved.nodes);$('targets').replaceChildren(...saved.targets);
  $('scene').className=current?.done?'complete':'';saved=null;screen();
 };
 $('back').onclick=e=>{if(current){e.preventDefault();if(saved)$('end').click();else menu()}};
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();

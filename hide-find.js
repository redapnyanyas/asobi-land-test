'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const image=src=>{const img=new Image();img.alt='';img.draggable=false;img.src=src;return img};
 const scenes=HidePlaces;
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
  // Normalize transparent padding, keeping the full picture (including ears and tails).
  const pixels=ctx.getImageData(0,0,240,240).data;
  let l=240,t=240,r=-1,b=-1;
  for(let y=0;y<240;y++)for(let x=0;x<240;x++){
   if(pixels[(y*240+x)*4+3]<10)continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(r<0)throw Error('empty');
  const flat=sheet(),w=r-l+1,h=b-t+1,k=218/Math.max(w,h);
  flat.getContext('2d').drawImage(c,l,t,w,h,(240-w*k)/2,(240-h*k)/2,w*k,h*k);
  return {c:flat,name:typeof v==='string'?v:v.name};
 }
 function at(n,x,y){n.style.left=x+'%';n.style.top=y+'%'}
 // Use the same foreground shape for fitting and for drawing. Sample only the
 // sticker's ink so thin or irregular pictures still give a useful clue.
 const mask=el('canvas');mask.width=mask.height=600;
 const maskCtx=mask.getContext('2d',{willReadFrequently:true});
 function tuck(actor,spot,edge){
  const {size,angle}=spot,a=angle*Math.PI/180;
  maskCtx.clearRect(0,0,600,600);maskCtx.fill(edge,'evenodd');
  const cover=maskCtx.getImageData(0,0,600,600).data;
  const sample=el('canvas');sample.width=sample.height=48;
  const ctx=sample.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(actor,0,0,48,48);
  const ink=ctx.getImageData(0,0,48,48).data,weights=[];
  let total=0;
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
   const alpha=ink[(y*48+x)*4+3];
   if(!alpha)continue;
   const offset=Math.floor((y+.5)*size/48)*600+Math.floor((x+.5)*size/48);
   weights.push([offset,alpha]);total+=alpha;
  }
  const clamp=n=>Math.max(2,Math.min(598-size,Math.round(n-size/2)));
  let best,loss=Infinity;
  for(let d=-size*.25;d<=size*.61;d+=2){
   const x=clamp(spot.x+Math.sin(a)*d),y=clamp(spot.y+Math.cos(a)*d);
   const base=y*600+x;
   let hidden=0;
   for(const [offset,weight] of weights)hidden+=cover[(base+offset)*4+3]*weight;
   const error=Math.abs(hidden/255-total*.73);
   if(error<loss){best={x,y};loss=error}
   // Use the near edge, even if the opposite side would be an equally good fit.
   if(hidden>=255*total*.73)break;
  }
  return best;
 }
 function spawn(round,pic,spot,target){
  const b=el('button'),actor=sheet(),front=sheet(),size=spot.size;
  const art=actor.getContext('2d'),ctx=front.getContext('2d');
  // Lean around the side of an object. Keep rotated corners inside the canvas.
  const lean=-spot.angle*Math.PI/1080;
  const k=Math.min(1,1.08/(Math.abs(Math.sin(lean))+Math.cos(lean)));
  art.translate(120,120);art.rotate(lean);art.scale(k,k);art.drawImage(pic.c,-120,-120);
  const edge=new Path2D(spot.edge),{x,y}=tuck(actor,spot,edge);
  at(b,x/6,y/6);b.style.width=b.style.height=size/6+'%';
  b.setAttribute('aria-label','ここを こする');b.append(actor,front);$('scene').append(b);
  // Paint a matching cutout from the actual scene above the sticker. Rubbing
  // removes only this local copy, leaving the original scenery untouched.
  front.className='cover';
  ctx.save();ctx.scale(240/size,240/size);ctx.translate(-x,-y);
  ctx.clip(edge,'evenodd');ctx.drawImage(round.background,0,0,600,600);ctx.restore();
  ctx.globalCompositeOperation='destination-out';
  let marker;
  if(target){
   marker=el('div');marker.setAttribute('aria-label',pic.name);
   const icon=sheet();icon.getContext('2d').drawImage(pic.c,0,0);marker.append(icon);$('targets').append(marker);
  }
  function reveal(){
   if(b.disabled)return;
   front.remove();art.resetTransform();art.clearRect(0,0,240,240);art.drawImage(pic.c,0,0);
   b.className='found';b.disabled=true;b.setAttribute('aria-label',pic.name);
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
   ctx.beginPath();ctx.arc(px,py,67,0,2*Math.PI);ctx.fill();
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
  const ticket=++turn,places=scenes[key],pool=mix(places.pool);
  const prev=current?.key===key?current.first:null;
  const spots=lesson?[places.spots[0]]:mix(places.spots);if(spots[0]===prev)spots.push(spots.shift());
  const background=image('hide-'+key+'.webp');
  const round={key,all:[],background,first:spots[0]};
  current=round;screen();$('scene').className='';$('scene').replaceChildren(background);$('targets').replaceChildren();
  try{
   await background.decode();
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
    const n=el('span','ここを こすろう');n.className='clue';at(n,spots[0].x/6,(spots[0].y-spots[0].size*.6)/6);$('scene').append(n);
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
  b.append(el('b',scenes[key]?.name||'おまかせ'));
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

'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const image=src=>{const img=new Image();img.alt='';img.draggable=false;img.src=src;return img};
 const scenes=HidePlaces;
 const stock={いぬ:[0,4],うさぎ:[0,6],すずめ:[2,5],ねこ:[4,5],ぱんだ:[10,9],きつね:[1,3],ねずみ:[4,6],ひよこ:[4,15],さかな:[1,14],たこ:[16,1],らっこ:[13,0],まんぼう:[5,10],ぺんぎん:[10,15],かめ:[1,0],だんぷかー:[22,12],ぶるどーざー:[23,1],くれーんしゃ:[23,9],ろーどろーらー:[24,3],おばけ:['01',0],こうもり:['01',1],くろねこ:['04',1],がいこつ:['04',2],かぼちゃ:['04',0],みいら:['01',2]};
 Object.assign(stock,{
  ぱとかー:[23,4],しょうぼうしゃ:[17,10],きゅうきゅうしゃ:[11,5],ばす:[10,0],ごみしゅうしゅうしゃ:[22,8],とらっく:[20,2],ふぉーくりふと:[24,0],くるま:[1,5],ばいく:[22,15],じてんしゃ:[9,2],
  いちご:[0,3],りんご:[7,5],ばなな:[9,15],ぷりん:[10,12],けーき:[1,8],にんじん:[3,15],なす:[3,12],だいこん:[9,7],すいか:[2,4],ぱん:[8,5],とまと:[3,9],
  かに:[16,0],えび:[0,9],ちょうちんあんこう:[18,0],しろくま:[2,1],あひる:[0,1],わに:[16,4],つる:[3,4],
  きりん:[1,2],ぞう:[9,6],らいおん:[7,2],とら:[3,10],こあら:[1,11],ごりら:[8,14],ぶた:[10,4]
 });
 const friends='いぬ うさぎ すずめ ねこ ぱんだ きつね ねずみ ひよこ あひる つる ぞう きりん らいおん とら こあら ごりら ぶた かめ';
 const neighbours={
  park:friends,market:'いちご りんご ばなな ぷりん けーき にんじん なす だいこん すいか ぱん とまと あひる',
  sea:'かに えび ちょうちんあんこう しろくま あひる わに つる いるか くらげ ひとで くまのみ ひよこ',
  halloween:'ねずみ きつね うさぎ いぬ ぱんだ すずめ ひよこ ぶた けーき ぷりん りんご かめ',
  build:'ぱとかー しょうぼうしゃ きゅうきゅうしゃ ばす ごみしゅうしゅうしゃ とらっく ふぉーくりふと くるま ばいく じてんしゃ しょべるかー うさぎ'
 };
 const single={いるか:'dolphin-bold.webp',くらげ:'jellyfish-bold.webp',ひとで:'starfish-bold.webp',くまのみ:'clownfish-bold.webp',しょべるかー:'excavator-clear.png'};
 const large=matchMedia('(min-width:750px) and (min-height:600px), (min-height:750px) and (min-width:600px)');
 const counts=[3,5,8,10,15],countKey='asobi:hide:wide-count';
 let count=3;
 try{const n=Number(localStorage.getItem(countKey));if(counts.includes(n))count=n}catch{}
 function options(){
  $('amount').hidden=!large.matches;
  for(const b of $('amount').querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.value)===count));
 }
 for(const n of counts){
  const b=el('button',String(n));b.value=n;
  b.onclick=()=>{count=n;options();try{localStorage.setItem(countKey,String(n))}catch{}};
  $('amount').append(b);
 }
 options();large.addEventListener('change',options);
 function mix(list){
  const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
 }
 const preference='asobi:hide:selection';
 let ids=[],custom=[],draft,page,turn=0,current=null,saved=null;
 try{const v=JSON.parse(localStorage.getItem(preference));if(Array.isArray(v))ids=v.filter(x=>typeof x==='string'&&x.startsWith('cards:'))}catch{}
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
  const cards=await stored('asobi-custom-word-cards','cards');
  custom=cards.filter(v=>typeof v?.key==='string'&&AsobiSecurity.storedImage(v.value))
   .map(v=>({id:'cards:'+v.key,data:v.value,name:typeof v.name==='string'?v.name.slice(0,80):'絵カード'}));
 }
 function picker(){
  const all=custom,box=$('library');box.replaceChildren();
  if(!all.length)box.append(el('p','まだ登録されていません。'));
  for(const v of all.slice(page*12,page*12+12)){
   const b=el('button');b.append(image(v.data),el('span',v.name));
   b.setAttribute('aria-pressed',String(draft.has(v.id)));
   b.onclick=()=>{if(draft.has(v.id))draft.delete(v.id);else draft.add(v.id);picker()};box.append(b);
  }
  $('prev').disabled=!page;$('next').disabled=all.length<=(page+1)*12;
  $('count').textContent=(page+1)+' / '+Math.max(1,Math.ceil(all.length/12))+'　選択 '+draft.size+'枚';
 }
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
  if(typeof v==='string'&&Object.hasOwn(single,v)){
   const img=image('sticker-art/'+single[v]);await img.decode();
   const scale=240/Math.max(img.naturalWidth,img.naturalHeight);
   ctx.drawImage(img,0,0,img.naturalWidth*scale,img.naturalHeight*scale);
  }else if(typeof v==='string'){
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
 const travelRange=spot=>spot.inside?[-.27*spot.size,.27*spot.size]:[0,.30*spot.size];
 const clampStart=(center,size,limit)=>Math.max(2,Math.min(limit-2-size,Math.round(center-size/2)));
 const mask=el('canvas');mask.width=mask.height=600;
 const maskCtx=mask.getContext('2d',{willReadFrequently:true});
 function tuck(actor,spot,edge,{width,height}){
  const {size,angle}=spot,a=angle*Math.PI/180;
  maskCtx.clearRect(0,0,width,height);maskCtx.fill(edge,'evenodd');
  // Only read the local window reached by the search, not the entire map per actor.
  const x0=Math.max(0,Math.floor(spot.x-size*1.25)),y0=Math.max(0,Math.floor(spot.y-size*1.25));
  const stride=Math.ceil(size*2.5);
  const cover=maskCtx.getImageData(x0,y0,stride,stride).data;
  const sample=el('canvas');sample.width=sample.height=48;
  const ctx=sample.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(actor,0,0,48,48);
  const ink=ctx.getImageData(0,0,48,48).data,weights=[];
  let total=0,bottom=24;
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
   const alpha=ink[(y*48+x)*4+3];
   if(!alpha)continue;
   if(alpha>8&&y>=bottom)bottom=y+1;
   const offset=Math.floor((y+.5)*size/48)*stride+Math.floor((x+.5)*size/48);
   weights.push([offset,alpha]);total+=alpha;
  }
  const clamp=(n,limit)=>clampStart(n,size,limit);
  // Stand the visible ink on the floor even for short or tilted stickers.
  const floorY=spot.floor==null?null:clamp(spot.floor-size*(bottom/48-.5),height);
  const target=total*spot.coverage;
  let best,loss=Infinity;
  const [first,last]=travelRange(spot);
  for(let d=first;d<=last;d++){
   const x=clamp(spot.x+Math.sin(a)*d,width),y=floorY??clamp(spot.y+Math.cos(a)*d,height);
   const base=(y-y0)*stride+x-x0;
   let hidden=0;
   for(const [offset,weight] of weights)hidden+=cover[(base+offset)*4+3]*weight;
   const error=Math.abs(hidden/255-target);
   if(error<loss){best={x,y};loss=error}
   // Use the near edge, even if the opposite side would be an equally good fit.
   if(!spot.inside&&hidden>=255*target)break;
  }
  return best;
 }
 function spawn(round,pic,spot,target){
  const b=el('button'),actor=sheet(),size=spot.size;
  const art=actor.getContext('2d');
  // Lean around the side of an object. Keep rotated corners inside the canvas.
  const lean=-spot.angle*Math.PI/1080;
  const k=Math.min(1,1.08/(Math.abs(Math.sin(lean))+Math.cos(lean)));
  function paint(offset=0,turn=0){
   art.save();
   art.translate(120-offset*Math.sin(spot.angle*Math.PI/180),120-offset*Math.cos(spot.angle*Math.PI/180));art.rotate(lean+turn);art.scale(k,k);art.drawImage(pic.c,-120,-120);
   art.restore();
  }
  paint();
  const {width,height}=round;
  const edge=new Path2D(spot.edge),{x,y}=tuck(actor,spot,edge,round);
  // The scene image is the only background. Knock the foreground out of the
  // sticker so fractional CSS scaling cannot resample patches of the scene.
  function maskActor(){
   art.save();
   art.scale(240/size,240/size);art.translate(-x,-y);
   art.clip(edge,'evenodd');
   art.resetTransform();art.clearRect(0,0,240,240);
   art.restore();
  }
  maskActor();
  at(b,x*100/width,y*100/height);
  b.style.width=size*100/width+'%';b.style.height=size*100/height+'%';
  b.setAttribute('aria-label','ここを こする');b.append(actor);$('scene').append(b);
  let marker,stopHint=()=>{};
  if(target){
   marker=el('button');marker.setAttribute('aria-label',pic.name+' の ヒント');
   let frame,still;
   stopHint=()=>{
    if(!still)return;
    cancelAnimationFrame(frame);
    art.clearRect(0,0,240,240);art.drawImage(still,0,0);still=null;
   };
   marker.onclick=()=>{
    if(b.disabled||current!==round)return;
    stopHint();GameCues.play('hint');
    // Keep previous rubs and the foreground fixed while the whole picture peeks out.
    still=sheet();still.getContext('2d').drawImage(actor,0,0);
    const start=performance.now(),quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function peek(now){
     const t=Math.max(0,(now-start)/740);
     if(t>=1||current!==round||b.disabled){stopHint();return}
     const pulse=Math.sin(Math.PI*t);
     art.clearRect(0,0,240,240);
     if(quiet){
      art.globalAlpha=1-.55*pulse;art.drawImage(still,0,0);art.globalAlpha=1;
     }else{
      paint(17*pulse,.13*pulse*Math.sin(4*Math.PI*t));maskActor();
     }
     frame=requestAnimationFrame(peek);
    }
    frame=requestAnimationFrame(peek);
   };
   const icon=sheet();icon.getContext('2d').drawImage(pic.c,0,0);marker.append(icon);$('targets').append(marker);
  }
  function reveal(){
   if(b.disabled)return;
   stopHint();art.clearRect(0,0,240,240);art.drawImage(pic.c,0,0);
   b.className='found';b.disabled=true;b.setAttribute('aria-label',pic.name);
   if(!round.done)GameCues.play(marker?'found':'miss');
   if(marker){marker.disabled=true;marker.setAttribute('aria-label',pic.name);marker.className='found';round.left--}
   if(round.left||round.done)return;
   round.done=true;GameCues.clear();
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
   stopHint();
   const r=b.getBoundingClientRect(),px=(e.clientX-r.left)*240/r.width,py=(e.clientY-r.top)*240/r.height;
   if(px<0||px>240||py<0||py>240){last=null;return}
   // Restore only the rubbed circle, without accumulating translucent ink.
   art.save();art.beginPath();art.arc(px,py,67,0,2*Math.PI);art.clip();
   art.clearRect(0,0,240,240);paint();art.restore();
   if(last)travel+=Math.hypot(px-last.x,py-last.y);
   last={x:px,y:py};if(travel>=108)reveal();
  }
  b.onpointerdown=e=>{if(e.isPrimary){b.setPointerCapture(e.pointerId);last=null;rub(e)}};
  b.onpointermove=e=>{if(e.isPrimary&&b.hasPointerCapture(e.pointerId))rub(e)};
  b.onclick=e=>{if(!e.detail)reveal()};
 }
 $('scene').addEventListener('pointerdown',e=>{
  if(e.target===$('scene')&&current?.left&&!current.done)GameCues.play('miss');
 });
 function screen(){
  GameCues.stop();
  $('game').classList.toggle('wide',!!current?.wide);
  $('menu').hidden=!!current;$('game').hidden=!current;
  $('end').hidden=!saved;$('again').hidden=$('choose').hidden=!!saved;
  $('hint').className=current?.done?'win':'';
  $('hint').textContent=current?.done?'みつけたね！':saved?'こすってみよう':'えを おすと ゆれるよ！';
 }
 // Keep the recent views per board, including when returning from the menu.
 // The tutorial uses neither the draw nor the history.
 const recent=new Map();
 const shareable={
  park:['playhouse','kiosk','sandbox'],
  market:['bread table','checkout','fruit'],
  sea:['ship','cave','left reef','rock pile'],
  build:['earth','boards','pipes','bricks'],
  halloween:['witch house','pumpkin house','bush','straw']
 };
 // Bound the entire touch rectangle, including all possible adjustments in tuck.
 function bounds(spot,width,height){
  const {size,x,y,angle}=spot,a=angle*Math.PI/180;
  const [start,end]=travelRange(spot);
  function axis(c,d,limit){
   const lo=clampStart(c+Math.min(d*start,d*end),size,limit);
   const hi=clampStart(c+Math.max(d*start,d*end),size,limit);
   return [lo,hi+size];
  }
  const [l,r]=axis(x,Math.sin(a),width),[t,b]=axis(y,Math.cos(a),height);
  // For shelves the ink can end anywhere from the center to the bottom.
  return {spot,l,r,t,b:spot.floor==null?b:clampStart(spot.floor,size,height)+size};
 }
 function separate(p,q,gap){
  return p.r+gap<=q.l||q.r+gap<=p.l||p.b+gap<=q.t||q.b+gap<=p.t;
 }
 function spread(list,n,{key,width,height},history){
  const groups=new Map(),pairs=[];
  const ranked=[];
  for(const spot of list){
   const p=bounds(spot,width,height);
   const age=history.findIndex(round=>round.has(spot));
   p.cost=Math.random()+(age<0?0:2/(age+1));
   ranked.push(p);
   if(!groups.has(spot.name))groups.set(spot.name,[]);
   const group=groups.get(spot.name);
   if(shareable[key].includes(spot.name)){
    for(const q of group)if(separate(p,q,Math.ceil(Math.min(spot.size,q.spot.size)*.19)))pairs.push([p,q]);
   }
   group.push(p);
  }
  for(const group of groups.values())group.sort((a,b)=>a.cost-b.cost);
  // At most one shared prop per round. Try it first so dense scenes can
  // accommodate both views, then fall back to a single occupant per prop.
  const starts=Math.random()<.25?pairs.sort(([a,b],[c,d])=>a.cost+b.cost-c.cost-d.cost).slice(0,4):[];
  // Reserve a fresh view before solving the crowded board. Otherwise the
  // same few easy-to-place props can exclude a valid alternative forever.
  ranked.sort((a,b)=>a.cost-b.cost);
  for(const view of ranked.slice(0,3))starts.push([view]);
  starts.push([]);
  for(const initial of starts){
   const chosen=initial.slice();
   const props=mix([...groups.values()].filter(g=>g[0].spot.name!==initial[0]?.spot.name))
    .map(g=>g.filter(p=>initial.every(q=>separate(p,q,2)))).filter(g=>g.length);
   // When almost every prop is needed, resolve the most constrained one
   // first. Only test each remaining view against the newest rectangle.
   function pick(remaining){
    const need=n-chosen.length;
    if(!need)return true;
    if(remaining.length<need)return false;
    if(remaining.length-need<=2)remaining.sort((a,b)=>a.length-b.length);
    const [group,...rest]=remaining;
    for(const view of group){
     chosen.push(view);
     const next=rest.map(g=>g.filter(p=>separate(p,view,2))).filter(g=>g.length);
     if(pick(next))return true;
     chosen.pop();
    }
    return remaining.length>need&&pick(rest);
   }
   if(pick(props))return mix(chosen.map(p=>p.spot));
  }
  throw Error('Not enough separate hiding places');
 }
 async function play(key,lesson=false){
  const ticket=++turn,places=scenes[key],wide=large.matches&&!lesson;
  const goal=lesson?1:wide?count:3;
  const pool=mix(wide?new Set([...places.pool,...neighbours[key].split(' ')]):places.pool);
  const list=wide?WidePlaces[key]:places.spots,history=recent.get(list)||[];
  const scene=$('scene');
  const replay=!lesson&&current?.key===key&&current.wide===wide&&!current.failed;
  const background=replay?current.background:image((wide?'wide-':'hide-')+key+'.webp');
  const round={key,all:[],background,wide,width:wide?768:600,height:wide?512:600};
  // Keep the previous board and mission at their final size during async loads.
  // On replay, even the decoded background node stays in place.
  if(!replay){
   current=round;screen();scene.className='';scene.replaceChildren(background);$('targets').replaceChildren();
  }
  try{
   if(!replay||current.left===undefined)await background.decode();
   if(ticket!==turn)return;
   let targets=[];
   if(ids.length&&!lesson){
    await load();
    if(ticket!==turn)return;
    for(const pic of mix(custom.filter(v=>ids.includes(v.id)))){
     try{targets.push(await render(pic))}catch{}
     if(ticket!==turn)return;
     if(targets.length===goal)break;
    }
   }
   if(wide||!targets.length)targets.push(...await Promise.all(pool.splice(0,goal-targets.length).map(render)));
   if(ticket!==turn)return;
   const extra=await Promise.all(pool.slice(0,lesson?0:wide?Math.max(3,15-goal):3).map(render));
   if(ticket!==turn)return;
   const spots=lesson?[places.spots[0]]:spread(list,targets.length+extra.length,round,history);
   // Prefer a new view for the actual targets, even on a crowded board.
   if(history.length)spots.sort((a,b)=>Number(history[0].has(a))-Number(history[0].has(b)));
   if(replay){
    current=round;screen();scene.className='';
    for(const child of [...scene.children])if(child!==background)child.remove();
    $('targets').replaceChildren();
   }
   mask.width=round.width;mask.height=round.height;
   round.left=targets.length;
   [...targets,...extra].forEach((pic,i)=>spawn(round,pic,spots[i],i<targets.length));
   if(!lesson)recent.set(list,[new Set(spots),...history.slice(0,7)]);
   if(lesson){
    const n=el('span','ここを こすろう');n.className='clue';at(n,spots[0].x/6,(spots[0].y-spots[0].size*.6)/6);$('scene').append(n);
   }
  }catch{if(ticket===turn){$('hint').textContent='もういちど ためしてね';current.failed=true}}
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

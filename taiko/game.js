'use strict';
(()=>{
 const $=id=>document.getElementById(id),art=TaikoArt,sound=TaikoBeat.audio(),songs=TaikoBeat.songs;
 const storage='asobi:taiko:1:',read=(key,def)=>{try{return JSON.parse(localStorage.getItem(storage+key))??def}catch{return def}};
 function save(k,v){try{localStorage.setItem(storage+k,JSON.stringify(v));return true}catch{notice('ほぞん できなかったよ');return false}}
 const setting=(key,max,def=0)=>{const n=read(key,def);return Number.isSafeInteger(n)&&n>=0&&n<=max?n:def};
 let state='menu',level=setting('level',3),gift=setting('gift',2),song=songs.find(s=>s.id===read('song'))||songs[0];
 const pref=read('cast',[]),validKey=k=>typeof k==='string'&&k.length>0&&k.length<200;
 let ids=Array.isArray(pref)?pref.filter(validKey).slice(0,8):[],cast=art.defaults;
 let g,frame,token=0,ready=false,noticeTimer;
 function notice(msg){clearTimeout(noticeTimer);$('status').textContent=msg;$('status').hidden=false;noticeTimer=setTimeout(()=>$('status').hidden=true,2600)}
 const bestKey=()=>song.id+':'+level;
 const icon=(key)=>{const el=document.createElement('canvas');el.setAttribute('aria-hidden','true');el.art=key;return el};
 const levels=[...$('levels').children],gifts=[...$('gifts').children],songButtons=[];
 for(const item of songs){
  const b=document.createElement('button'),name=document.createElement('span');
  name.textContent=item.name;name.append(document.createElement('small'));b.append(icon(item.art),name);
  b.onclick=()=>{song=item;save('song',song.id);choose()};$('songs').append(b);songButtons.push(b);
 }
 levels.forEach((b,i)=>b.onclick=()=>{level=i;save('level',i);choose()});
 gifts.forEach((b,i)=>{b.prepend(icon(art.themes[i][0]));b.onclick=()=>{gift=i;save('gift',i);choose()}});
 const treats=['ghostCandy','witchCatCandy','batCandy','cookie','choco'];
 const rewards=()=>song.id==='mountain'&&gift===1?treats:art.themes[gift];
 function menuArt(){
  if(!ready||$('menu').hidden)return;
  art.poster($('band'),cast);
  for(const el of document.querySelectorAll('#menu canvas, #options[open] canvas'))if(el.art)art.icon(el,el.art);
 }
 function summary(){
  const recommended=!ids.length&&gift===0&&+$('bgm').value===75&&+$('se').value===85;
  $('summary').textContent=recommended?'おすすめ':gifts[gift].textContent+' ・ '+(ids.length?'えらんだ なかま':'おまかせ');
 }
 $('optionsOpen').onclick=()=>{$('options').showModal();menuArt()};
 $('optionsDone').onclick=()=>$('options').close();
 function choose(){
  summary();
  document.querySelector('main').classList.toggle('halloween',song.id==='mountain');
  gifts[1].querySelector('canvas').art=song.id==='mountain'?treats[0]:art.themes[1][0];
  [levels,gifts,songButtons].forEach((list,i)=>list.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===[level,gift,songs.indexOf(song)][i]))));
  songButtons.forEach((b,i)=>b.querySelector('small').textContent='ベスト '+setting(songs[i].id+':'+level,10000)+' てん');
  $('preview').replaceChildren(...cast.slice(0,3).map(icon));menuArt();
 }
 function resize(){
  menuArt();
  if(state==='paused')art.stage($('stage'),$('drum'),g,g.t);
  if(state==='result')art.result($('pile'),g,(performance.now()-g.finish)/1000);
  if(!$('play').hidden)art.icon($('earned').firstChild,rewards()[0]);
 }
 new ResizeObserver(resize).observe(document.querySelector('main'));
 // Read the same two libraries as hide-find.js. Never create or upgrade a store.
 function library(source,selected){
  const [name,store]=source==='cards'?['asobi-custom-word-cards','cards']:['asobi-land-extra-v1','stamp'];
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open(name);let absent=false;
   req.onupgradeneeded=()=>{absent=true;req.transaction.abort()};
   req.onerror=()=>absent?resolve([]):reject(req.error);
   req.onblocked=()=>reject(Error('blocked'));
   req.onsuccess=()=>{
    const db=req.result;
    if(!db.objectStoreNames.contains(store)){db.close();resolve([]);return}
    const rows=[],cursor=db.transaction(store).objectStore(store).openCursor();db.close();
    let bytes=0;
    cursor.onerror=()=>reject(cursor.error);
    cursor.onsuccess=()=>{
     const cur=cursor.result;if(!cur||rows.length>=2000){resolve(rows);return}
     const v=cur.value,key=source==='cards'?v?.key:v?.id;
     if(!validKey(key)){cur.continue();return}
     const id=source+':'+key;
     const data=source==='cards'?v?.value:v?.data;
     if((!selected||selected.has(id))&&typeof data==='string'&&data.length<=8388608&&bytes+data.length<=67108864&&AsobiSecurity.storedImage(data)){
      bytes+=data.length;rows.push({id,data,name:typeof v.name==='string'?v.name.slice(0,80):'スタンプ'});
     }
     cur.continue();
    };
   };
  });
 }
 async function loadCast(){
  cast=art.defaults;
  if(!ids.length)return;
  const selected=new Set(ids),rows=new Map();
  for(const tab of ['cards','stamps']){
   if(ids.some(id=>id.startsWith(tab+':')))for(const row of await library(tab,selected))rows.set(row.id,row.data);
  }
  const list=[];
  for(const id of ids){
   if(rows.has(id))try{list.push(await art.custom(rows.get(id)))}catch{}
   if(list.length>=8)break;
  }
  if(list.length)cast=list;
 }
 let draft,source,seq=0,holdTimer,anchor;
 const picker=$('picker');
 function count(){$('amount').textContent=draft.size?'えらんだ かず　'+draft.size+' / 8':'おまかせ'}
 async function tab(name){
  source=name;const id=++seq,container=$('library');container.replaceChildren();
  for(const k of ['cards','stamps'])$(k).setAttribute('aria-pressed',String(k===name));
  try{
   const rows=await library(source);
   if(id!==seq||!picker.open)return;
   for(const row of rows){
    const b=document.createElement('button'),im=new Image(),txt=document.createElement('span');
    im.loading='lazy';im.alt='';im.src=row.data;txt.textContent=row.name;b.append(im,txt);
    b.setAttribute('aria-pressed',String(draft.has(row.id)));
    b.onclick=()=>{
     if(draft.has(row.id))draft.delete(row.id);
     else if(draft.size<8)draft.add(row.id);
     else{$('amount').textContent='8まいまで えらべるよ';return}
     b.setAttribute('aria-pressed',String(draft.has(row.id)));count();
    };
    container.append(b);
   }
   if(!rows.length){const p=document.createElement('p');p.textContent='まだ とうろく されていません';container.append(p)}
  }catch{if(id===seq)container.textContent='よみこめませんでした'}
 }
 const friends=$('friends');
 function release(){clearTimeout(holdTimer);anchor=null;friends.classList.remove('hold')}
 function hold(e){
  release();anchor=e;friends.classList.add('hold');
  holdTimer=setTimeout(()=>{
   release();draft=new Set(ids);picker.showModal();count();tab('cards');
  },1000);
 }
 friends.onpointerdown=e=>{if(e.isPrimary&&e.button===0)hold(e)};
 friends.onpointermove=e=>{if(anchor&&Math.hypot(e.clientX-anchor.clientX,e.clientY-anchor.clientY)>12)release()};
 friends.onkeydown=e=>{if(!e.repeat&&['Enter',' '].includes(e.key))hold(e)};
 for(const k of ['pointerup','pointerleave','pointercancel','keyup','blur'])friends.addEventListener(k,release);
 $('cards').onclick=()=>tab('cards');$('stamps').onclick=()=>tab('stamps');
 $('auto').onclick=()=>{draft.clear();count();tab(source)};
 $('cancel').onclick=()=>picker.close();
 picker.onclose=()=>{seq++;$('library').replaceChildren()};
 $('save').onclick=async()=>{
  ids=[...draft];save('cast',ids);picker.close();$('start').disabled=friends.disabled=true;
  try{await loadCast()}catch{notice('なかまを よみこめなかったよ')}
  choose();$('start').disabled=friends.disabled=false;
 };
 function volume(){sound.volume(+$('bgm').value,+$('se').value)}
 for(const k of ['bgm','se']){
  $(k).value=setting(k,100,k==='bgm'?75:85);
  $(k).oninput=volume;$(k).onchange=()=>{save(k,+$(k).value);summary()};
 }
 for(const b of document.querySelectorAll('.volume'))b.onclick=()=>$('sound').showModal();
 $('done').onclick=()=>$('sound').close();
 function stop(){
  token++;cancelAnimationFrame(frame);sound.stop();release();
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
 }
 function screen(name){document.querySelector('main').dataset.view=name;for(const key of ['play','result','menu'])$(key).hidden=key!==name}
 function menu(){stop();state='menu';screen('menu');choose();$('start').disabled=!ready}
 async function start(){
  if(!ready||state==='loading')return;
  $('continue').textContent='つづける ▶';
  stop();state='loading';const roundId=token;$('start').disabled=true;
  try{
   await sound.unlock();
   if(roundId!==token||document.hidden)return;
   volume();
   g={level,gift,cast,halloween:song.id==='mountain',round:TaikoBeat.round(song,level),items:[],joined:[],partyAt:-10,judgeAt:-10,tapAt:-10,...sound.start(song)};
   g.joined.push(sound.now()-g.at);
   $('song').textContent=song.name;$('earned').replaceChildren(icon(rewards()[0]),document.createTextNode('0'));
   screen('play');state='playing';resize();tick();
  }catch{menu();notice('おとが でないよ　もういちど おしてね')}
 }
 function tick(){
  if(state!=='playing')return;
  const t=g.t=sound.now()-g.at;
  g.round.advance(t);
  if(t>=g.end){finish();return}
  $('time').value=Math.max(0,t/g.end);
  art.stage($('stage'),$('drum'),g,t);
  frame=requestAnimationFrame(tick);
 }
 function strike(rim,x,y,ms){
  if(state!=='playing')return;
  if(g.level<2)rim=false;
  sound.hit(rim);
  const t=sound.now(Math.abs(ms-performance.now())<250?ms:performance.now())-g.at;
  Object.assign(g,{x,y,rim,tapAt:t});
  const hit=g.round.tap(t,rim);
  if(hit){
   g.judge=hit.roll?hit.count+' れんだ！':['ぴったり！','いいね！','おしい！'][hit.rank];
   g.judgeAt=t;g.rank=hit.rank;
   while(g.joined.length<art.dancers(g.cast,g.round))g.joined.push(t);
   if(hit.count===1&&g.round.stats().combo%5===0)g.partyAt=t;
   const list=rewards();g.items.push({key:list[Math.floor(Math.random()*list.length)],t,rank:hit.rank});
   $('earned').lastChild.textContent=g.items.length;
  }
  $('points').textContent=g.round.stats().score+'てん';
 }
 $('pad').onpointerdown=e=>{
  if(e.button!==0)return;
  e.preventDefault();
  const b=$('pad').getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
  strike(art.rimHit(x,y,b.width,b.height),x,y,e.timeStamp);
 };
 for(const k of ['don','ka'])$(k).onclick=e=>{if(!e.detail&&!e.pointerType)strike(k==='ka',k==='ka'?.9:.5,.4,e.timeStamp)};
 function pause(){
  if(state!=='playing')return;
  state='paused';cancelAnimationFrame(frame);sound.pause();$('rest').showModal();
 }
 sound.interrupt=pause;
 $('rest').oncancel=e=>e.preventDefault();
 $('continue').onclick=async()=>{
  const id=token;
  try{await sound.unlock()}catch{sound.session(false);$('continue').textContent='もういちど おしてね';return}
  if(token!==id||state!=='paused'||document.hidden)return;
  $('rest').close();state='playing';tick();
 };
 function finish(){
  state='result';sound.stop();sound.session(true);
  const {score,max,full}=g.round.stats(),best=setting(bestKey(),10000);
  const record=score>best&&save(bestKey(),score);
  screen('result');
  $('win').textContent=full?'★ フルコンボ！ ★':g.items.length?'じょうずに できたね！':'おしまい！';
  $('prizes').textContent=gifts[gift].textContent+'　'+g.items.length+(gift?'こ':'だい');
  $('stats').textContent=(record?'ベストこうしん！'+(innerWidth<500?'\n':'　'):'')+score+'てん　'+max+' コンボ';
  if(g.items.length)GameCues.clear();
  g.finish=performance.now();
  let restored=false,last=-1;
  function animate(){
   const t=(performance.now()-g.finish)/1000;
   if(t>=5&&!restored){sound.session(false);restored=true}
   if(t-last>1/32){art.result($('pile'),g,t);last=t}
   if(t<5||!matchMedia('(prefers-reduced-motion: reduce)').matches)frame=requestAnimationFrame(animate);
  }
  animate();
 }
 $('start').onclick=$('retry').onclick=$('again').onclick=()=>{$('points').textContent='0てん';start()};
 $('pause').onclick=pause;$('back').onclick=$('select').onclick=$('quit').onclick=menu;
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  release();if(state==='loading')menu();else pause();sound.session(false);
 });
 window.addEventListener('pagehide',menu);
 choose();resize();friends.disabled=true;
 Promise.all([art.init(),loadCast().catch(()=>notice('なかまを よみこめなかったよ'))]).then(()=>{
  ready=true;choose();$('start').disabled=friends.disabled=false;
 }).catch(()=>notice('えを よみこめなかったよ　もういちど ひらいてね'));
})();


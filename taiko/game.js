'use strict';
(()=>{
 const $=id=>document.getElementById(id),art=TaikoArt,sound=TaikoBeat.audio(),custom=TaikoCustom.library();
 let songs=[...TaikoBeat.songs,...custom.songs];
 const storage='asobi:taiko:1:',read=(key,def)=>{try{return JSON.parse(localStorage.getItem(storage+key))??def}catch{return def}};
 function save(k,v){try{localStorage.setItem(storage+k,JSON.stringify(v));return true}catch{notice('ほぞん できなかったよ');return false}}
 const setting=(key,max,def=0)=>{const n=read(key,def);return Number.isSafeInteger(n)&&n>=0&&n<=max?n:def};
 let state='menu',level=setting('level',3),giftChoice=setting('gift',3,3),gift=0,demo=false,song=songs.find(s=>s.id===read('song'))||songs[0];
 const crew=TaikoCast({art,read,save,choose});
 let cast=art.defaults;
 let g,frame,token=0,ready=false,noticeTimer;
 function notice(msg){clearTimeout(noticeTimer);$('status').textContent=msg;$('status').hidden=false;noticeTimer=setTimeout(()=>$('status').hidden=true,2600)}
 const bestKey=()=>song.id+':'+level;
 const icon=(key)=>{const el=document.createElement('canvas');el.setAttribute('aria-hidden','true');el.art=key;return el};
 const levels=[...$('levels').children],gifts=[...$('gifts').children],songButtons=[];
 function addSongButton(item){
  const b=document.createElement('button'),name=document.createElement('span');
  if(item.free)b.classList.add('freePlay');
  name.textContent=item.name;
  name.classList.toggle('longTitle',item.name.length>14);
  b.append(icon(item.art),name);
  b.onclick=()=>{selectSong(item,true);AsobiVoice.say(item.name)};$('songs').append(b);songButtons.push(b);
 }
 songs.forEach(addSongButton);
 custom.connect((items,selected,renamed)=>{
  const id=selected||(renamed?.from===song.id?renamed.to:song.id);
  songs=[...TaikoBeat.songs,...items];
  for(const b of songButtons.splice(TaikoBeat.songs.length))b.remove();
  items.forEach(addSongButton);
  loadIcons();
  selectSong(songs.find(item=>item.id===id)||songs[0],!!selected);
 },crew);
 async function loadIcons(){
  const current=songs,ids=new Set(current.map(s=>s.icon).filter(id=>id?.startsWith('cards:')));
  if(!ids.size)return;
  const rows=await crew.library(ids).catch(()=>[]);
  for(const row of rows){
   const image=await crew.picture(row);
   if(current!==songs)return;
   if(!image)continue;
   current.forEach((item,i)=>{
    if(item.icon!==row.id)return;
    item.art=image;songButtons[i].firstChild.art=image;
    if(song===item)$('selectedIcon').art=image;
   });
  }
  menuArt();
 }
 function selectSong(item,setup){
  song=item;save('song',song.id);
  if(setup)screen('setup');
  choose();
  if(setup)(song.free?$("optionsOpen"):levels[level]).focus({preventScroll:true});
 }
 function revealSong(){
  if($('menu').hidden)return;
  const list=$('songs'),card=songButtons[songs.indexOf(song)].getBoundingClientRect();
  const box=list.getBoundingClientRect();
  if(card.top<box.top+4)list.scrollTop+=card.top-box.top-5;
  else if(card.bottom>box.bottom-6)list.scrollTop+=card.bottom-box.bottom+8;
 }
 $('toSongs').onclick=()=>{
  menu();songButtons[songs.indexOf(song)].focus({preventScroll:true});
 };
 levels.forEach((b,i)=>b.onclick=()=>{level=i;save('level',i);choose()});
 gifts.forEach((b,i)=>{if(art.themes[i])b.prepend(icon(art.themes[i][0]));b.onclick=()=>{giftChoice=i;save('gift',i);choose()}});
 const scene=()=>({bells:'winter',mountain:'halloween',star:'night'})[song.id]||'day';
 const treats=['ghostCandy','witchCatCandy','batCandy','cookie','choco'];
 const rewards=()=>scene()==='halloween'&&gift===1?treats:art.themes[gift];
 function fitTitles(){
  if($('menu').hidden)return;
  const labels=songButtons.map(b=>b.lastElementChild);
  for(const label of labels)label.classList.remove('larger','tight');
  const heights=labels.map(label=>[label.clientHeight,label.scrollHeight]);
  for(const label of labels)label.classList.add('larger');
  const tight=labels.filter((label,i)=>label.clientHeight!==heights[i][0]||label.scrollHeight>heights[i][1]+1);
  for(const label of tight)label.classList.replace('larger','tight');
 }
 function menuArt(){
  if(!ready)return;
  if(!$('setup').hidden)art.poster($('band'),cast);
  for(const el of document.querySelectorAll('#menu:not([hidden]) canvas, #setup:not([hidden]) canvas, #options[open] canvas')){
   if(el.art)art.icon(el,el.art);
  }
 }
 function summary(){
  $('summary').textContent=gifts[giftChoice].textContent+(demo&&!song.free?' ・ おてほん':'');
  $('demo').disabled=!!song.free;
  $('demo').setAttribute('aria-checked',String(demo&&!song.free));
  $('demo').textContent=song.free?'おてほん　きょくのみ':demo?'おてほん　あり':'おてほん　なし';
  $('start').textContent=demo&&!song.free?'おてほんを みる ▶':'あそぶ ▶';
 }
 $('demo').onclick=()=>{demo=!demo;summary()};
 $('optionsOpen').onclick=()=>{$('options').showModal();menuArt()};
 $('optionsDone').onclick=()=>$('options').close();
 function choose(){
  cast=crew.cast;
  summary();
  document.querySelector('main').dataset.scene=scene();
  gifts[1].querySelector('canvas').art=scene()==='halloween'?treats[0]:art.themes[1][0];
  [levels,gifts,songButtons].forEach((list,i)=>list.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===[level,giftChoice,songs.indexOf(song)][i]))));
  $('selectedIcon').art=song.art;
  $('modeTitle').textContent=song.free?'じゆうに たたこう':'むずかしさ';
  $('levels').hidden=!!song.free;
  $('freeOptions').hidden=!song.free;
  $('best').textContent=song.free?'おんがくなし・じかんむせいげん':'ベスト '+setting(bestKey(),Number.MAX_SAFE_INTEGER)+' てん';
  $('currentSong').textContent=song.name;
  $('currentSong').classList.toggle('longTitle',song.name.length>14);
  fitTitles();revealSong();
  $('preview').replaceChildren(...cast.slice(0,3).map(icon));menuArt();
 }
 function resize(){
  fitTitles();revealSong();menuArt();
  if(state==='paused')drawPlay(g.t);
  if(state==='result'&&!lesson)art.result($('pile'),g,(performance.now()-g.finish)/1000);
  if(!$('play').hidden)art.icon($('earned').firstChild,rewards()[0]);
 }
 new ResizeObserver(resize).observe(document.querySelector('main'));
 // Guard the whole document, including modal dialogs and scrollable lists.
 // Keep pointer events for simultaneous drum hits and native single-finger scrolling.
 const gestureOptions={passive:false,capture:true};
 function guardZoom(e){
  if(e.cancelable)e.preventDefault();
 }
 for(const event of ['gesturestart','gesturechange','gestureend','dblclick'])
  document.addEventListener(event,guardZoom,gestureOptions);
 document.addEventListener('touchstart',e=>{
  if(e.touches.length>1)guardZoom(e);
 },gestureOptions);
 document.addEventListener('touchmove',e=>{
  if(!e.cancelable)return;
  if(e.touches.length>1){guardZoom(e);return}
  if(!e.target.closest('main'))return;
  const panel=e.target.closest('#songs,#choices');
  if(!panel||panel.scrollHeight<=panel.clientHeight)e.preventDefault();
 },gestureOptions);
 const friends=$('friends');
 friends.onclick=crew.open;
 function volume(){sound.volume(+$('bgm').value,+$('se').value)}
 for(const k of ['bgm','se']){
  $(k).value=setting(k,100,k==='bgm'?75:85);
  $(k).oninput=volume;$(k).onchange=()=>{save(k,+$(k).value);summary()};
 }
 for(const b of document.querySelectorAll('.volume'))b.onclick=()=>$('sound').showModal();
 $('done').onclick=()=>$('sound').close();
 function stop(){
  AsobiVoice.stop();
  token++;cancelAnimationFrame(frame);clearTimeout(backup);sound.stop();cancelHolds();
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
 }
 function screen(name){document.querySelector('main').dataset.view=name;for(const key of ['play','result','menu','setup'])$(key).hidden=key!==name}
 let lesson=null;
 function menu(){
  const scroll=lesson?.scroll;
  lesson?.coach.stop();lesson=null;
  stop();state='menu';screen('menu');choose();$('start').disabled=!ready;
  if(scroll!=null)$('songs').scrollTop=scroll;
 }
 function practice(){
  if(!ready){notice('もうすこし まってね');return}
  if(lesson)menu();
  lesson={coach:PlayPractice.create(menu,practice),scroll:$('songs').scrollTop,step:0};
  start();
 }
 $('gameGuide').addEventListener('practice',practice);
 function drumHint(note){
  const text=note.duration?'あと '+(g.round.rollGoal-note.count)+'かい ポン！':note.rim?'あおい ふちを カッ！':'まんなかを ドン！';
  lesson.coach.point(text,()=>{
   const b=$('pad').getBoundingClientRect(),w=Math.min(b.width,b.height*1.9);
   return {x:b.left+b.width/2+(note.rim?.4*w:0),y:b.top+b.height/2-.107*w/1.9,r:Math.max(14,w*.064)};
  });
 }
 // Pause each note on the ring until the child hits it. Only the practice
 // clock waits. The same note renderer, hit zones and roll counter are used.
 function practiceTime(now){
  const note=g.round.notes[lesson.step];
  const t=Math.min(now-g.at,note.at+note.count*.12);
  if(t>=note.at&&!lesson.prompted){drumHint(note);lesson.prompted=true}
  return t;
 }
 async function start(){
  if(!ready||state==='loading')return;
  $('continue').textContent='つづける ▶';
  stop();state='loading';const roundId=token;$('start').disabled=true;
  try{
   const free=!lesson&&!!song.free,mute=free&&$('muteDrum').checked;
   await sound.unlock(free||!!lesson,mute);
   $('time').hidden=$('points').hidden=free;
   if(roundId!==token||document.hidden)return;
   volume();
   gift=giftChoice===3?Math.floor(Math.random()*3):giftChoice;
   const chart=lesson?{tempo:60,tracks:[],charts:{2:[[12,1,0],[36,2,0],[60,1,24]]}}:song;
   g={free,mute,demo:!lesson&&demo&&!free,next:0,queued:0,level:free||lesson?2:level,gift,cast,halloween:scene()==='halloween',round:TaikoBeat.round(chart,lesson?2:level),items:[],prizes:[],earned:0,joined:[],partyAt:-10,judgeAt:-10,tapAt:-10,...sound.start(lesson?{free:true}:song)};
   if(lesson)$('time').hidden=$('points').hidden=true;
   g.joined.push(sound.now()-g.at);
   if(g.demo)g.strokes=TaikoBeat.example(g.round);
   $('song').textContent=lesson?'れんしゅう':g.demo?'おてほん':song.name;$('earned').replaceChildren(icon(rewards()[0]),document.createTextNode('0'));
   screen('play');state='playing';resize();tick();
  }catch{sound.session(false);menu();notice('おとが でないよ　もういちど おしてね')}
 }
 let backup;
 function schedulePlay(){
  // Some standalone views stop delivering animation frames while audio runs.
  frame=requestAnimationFrame(()=>{
   clearTimeout(backup);
   g.timerMode=false;
   tick();
  });
  backup=setTimeout(()=>{
   cancelAnimationFrame(frame);
   if(state!=='playing'||document.hidden)return;
   g.timerMode=true;
   tick();
  },g.timerMode?33:250);
 }
 function drawPlay(t){
  const el=$('stage');
  if(!g.simpleStage){
   try{art.stage(el,$('drum'),g,t);return}
   catch(error){
    console.warn('Taiko stage fallback',error.name);
    g.simpleStage=true;
    el.width=el.clientWidth;el.height=el.clientHeight;
   }
  }
  // Keep the same chart, hit timing and lane geometry without image effects.
  const c=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight;
  if(!c||!w||!h)return;
  c.setTransform(el.width/w,0,0,el.height/h,0,0);
  c.clearRect(0,0,w,h);
  const lane=Math.min(h*.37,w*.23),y=h-lane/2;
  const goal=Math.max(lane*.65,w*.17),speed=(w-goal)/g.round.travel;
  const r=Math.min(lane*.34,w*.05,g.round.spacing*speed*.44);
  c.fillStyle='#343757';c.fillRect(0,h-lane,w,lane);
  function dot(x,radius,color){
   c.beginPath();c.arc(x,y,radius,0,2*Math.PI);c.fillStyle=color;c.fill();
  }
  if(g.free){
   g.items.slice(-7).forEach((it,i)=>dot(w*(i+1)/8,lane*.25,it.rim?'#44baff':'#ff533a'));
   return;
  }
  dot(goal,r*1.2,'#ffe585');dot(goal,r,'#645878');
  for(const n of g.round.notes){
   if(n.done)continue;
   const x=goal+(n.at-t)*speed;
   if(x>w+r)break;
   if(n.duration){
    const left=Math.max(goal,x);
    c.fillStyle='#ffbc24';c.fillRect(left-r,y-r,x+n.duration*speed-left+2*r,2*r);
   }else dot(x,r,n.rim?'#44baff':'#ff533a');
  }
 }
 function tick(){
  if(state!=='playing')return;
  const t=g.t=lesson?practiceTime(sound.now()):sound.now()-g.at;
  if(g.demo){
   // Schedule sound on the music clock. Draw and judge on the audible timeline.
   while(g.queued<g.strokes.length&&g.strokes[g.queued].at<=t+.28){
    const {at,rim}=g.strokes[g.queued++];sound.hit(rim,g.at+at);
   }
   while(g.next<g.strokes.length&&g.strokes[g.next].at<=t){
    const {at,rim}=g.strokes[g.next++];judge(at,rim,rim?.9:.5,.4);
   }
  }
  g.round.advance(t);
  if(t>=g.end){finish();return}
  // Even with missed notes, everyone joins by the last fifth of the song.
  const progress=Math.max(0,t/g.end),n=g.cast.length;
  const byTime=1+Math.floor(progress*(n-1)/.8);
  const byHits=1+Math.floor(g.round.stats().hits*(g.free?1/4:n/g.round.notes.length));
  const count=Math.min(n,Math.max(byTime,byHits));
  while(g.joined.length<count)g.joined.push(t);
  $('time').value=progress;
  drawPlay(t);
  schedulePlay();
 }
 function reward(t,rank){
  const list=rewards(),stack=g.prizes;
  let key=list[Math.floor(Math.random()*list.length)];
  if(!g.earned)g.firstPrize=t;
  g.earned++;
  // Keep the real total independent of the number of pictures on screen.
  let previous=1;
  for(const {value,keys} of art.tiers){
   if(g.earned%value)break;
   // The last piece is still in key, not yet on the stack.
   stack.splice(1-value/previous);
   const options=keys[gift];
   key=options[Math.floor(Math.random()*options.length)]+value;
   previous=value;
  }
  if(g.free&&stack.length>=40)stack.shift();
  const item={key,t,rank,rim:g.rim};
  stack.push(item);
  // Only transient effects use individual hits (the longest lasts 1.24 s).
  while(g.items.length&&t-g.items[0].t>1.25)g.items.shift();
  g.items.push(item);
  $('earned').lastChild.textContent=g.earned;
 }
 function strike(rim,x,y,ms){
  if(state!=='playing')return;
  if(g.demo)return;
  if(g.level<2)rim=false;
  sound.hit(rim);
  const t=sound.now(Math.abs(ms-performance.now())<250?ms:performance.now())-g.at;
  if(lesson){
   const n=g.round.notes[lesson.step];
   if(g.t<n.at||(!n.duration&&rim!==n.rim))return;
   judge(g.t,rim,x,y);
   if(n.duration&&n.count<g.round.rollGoal){drumHint(n);return}
   n.done=true;
   lesson.coach.hide();lesson.prompted=false;
   if(++lesson.step===g.round.notes.length){
    state='result';cancelAnimationFrame(frame);clearTimeout(backup);
    drawPlay(g.t);sound.session(false);lesson.coach.finish();
   }else g.at=sound.now()-g.t;
   return;
  }
  judge(t,rim,x,y);
 }
 function judge(t,rim,x,y){
  Object.assign(g,{x,y,rim,tapAt:t});
  const hit=g.round.tap(t,rim);
  if(hit){
   g.judge=g.free?(rim?'カッ！':'ドン！'):hit.bonus?'＋'+hit.bonus+'てん！':hit.roll?hit.count+' れんだ！':['ぴったり！','いいね！','おしい！'][hit.rank];
   g.judgeAt=t;g.rank=hit.rank;
   if(hit.count===1&&g.round.stats().combo%5===0)g.partyAt=t;
   reward(t,hit.rank);
  }
  if(!g.free)$('points').textContent=g.round.stats().score+'てん';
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
  state='paused';cancelAnimationFrame(frame);clearTimeout(backup);sound.pause();$('rest').showModal();
 }
 sound.interrupt=pause;
 $('rest').oncancel=e=>e.preventDefault();
 $('continue').onclick=async()=>{
  const id=token;
  try{await sound.unlock(g.free||!!lesson,g.mute)}catch{sound.session(false);$('continue').textContent='もういちど おしてね';return}
  if(token!==id||state!=='paused'||document.hidden)return;
  $('rest').close();state='playing';tick();
 };
 function finish(){
  state='result';sound.stop();sound.session(true);
  const {score,max,full}=g.round.stats(),best=setting(bestKey(),Number.MAX_SAFE_INTEGER);
  const record=!g.demo&&score>best&&save(bestKey(),score);
  screen('result');
  $('win').textContent=g.demo?'おてほん おしまい！':full?'★ フルコンボ！ ★':g.earned?'じょうずに できたね！':'おしまい！';
  $('prizes').textContent=gifts[gift].textContent+'　'+g.earned+(gift?'こ':'だい');
  $('stats').textContent=(record?'ベストこうしん！'+(innerWidth<500?'\n':'　'):'')+score+'てん　'+max+' コンボ';
  if(g.earned)sound.clear();
  g.finish=performance.now();
  let restored=false,last=-1;
  function animate(){
   const t=(performance.now()-g.finish)/1000;
   if(t>=5&&!restored){sound.session(false);restored=true}
   if(t-last>(t<2.7?1/30:1/16)){art.result($('pile'),g,t);last=t}
   if(t<5||!matchMedia('(prefers-reduced-motion: reduce)').matches)frame=requestAnimationFrame(animate);
  }
  animate();
 }
 $('start').onclick=$('retry').onclick=$('again').onclick=()=>{$('points').textContent='0てん';if(lesson)practice();else start()};
 $('pause').onclick=pause;$('back').onclick=$('select').onclick=$('quit').onclick=menu;
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  AsobiVoice.stop();cancelHolds();if(state==='loading')menu();else pause();sound.session(false);
 });
 window.addEventListener('pagehide',menu);
 choose();resize();friends.disabled=true;
 Promise.all([art.init(),crew.load().catch(()=>notice('なかまを よみこめなかったよ'))]).then(()=>{
  ready=true;choose();loadIcons();$('start').disabled=friends.disabled=false;
 }).catch(()=>notice('えを よみこめなかったよ　もういちど ひらいてね'));
})();


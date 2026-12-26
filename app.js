'use strict';
const $=id=>document.getElementById(id);const screens=['home','gallery','difficulty','game','parent','colorGallery','scratchPaint','coloring','colorParent','kana','abc','traceMenu','traceGallery','tracing','traceParent'];let screen='home',images=[],current=null,placed=new Set(),order=[],hint=false,db=null,audio=null,drag=null,gridSize=3,selectedImage=null,puzzleMode='normal',slideTiles=[],slideEmpty=-1,slideMoves=0,slideTrail=[];
const DB='asobi-land-v1';
const builtinPuzzles=[
 {id:'builtin-emergency-cars',data:'puzzle-emergency-cars.webp?v=294',name:'はたらくくるま'},
 {id:'builtin-construction-cars',data:'puzzle-construction-cars.webp?v=294',name:'こうじのくるま'},
 {id:'builtin-trex',data:'puzzle-trex.webp?v=294',name:'ティラノサウルス'},
 {id:'builtin-shinkansen',data:'puzzle-shinkansen.webp?v=294',name:'しんかんせんと でんしゃ'},
 {id:'builtin-space',data:'puzzle-space.webp?v=294',name:'うちゅう'},
 {id:'builtin-ancient-sea',data:'puzzle-ancient-sea.webp?v=294',name:'むかしの うみ'},
 {id:'builtin-armored-robot',data:'puzzle-armored-robot.webp?v=294',name:'パトカーいろの ロボット'},
 {id:'builtin-unicorn-princess',data:'puzzle-unicorn-princess.webp',name:'ユニコーンと おひめさま'}
];
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('pictures',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function transact(mode,callback){return new Promise((resolve,reject)=>{const t=db.transaction('pictures',mode);const store=t.objectStore('pictures');let req=callback(store);t.oncomplete=()=>resolve(req.result);t.onabort=()=>reject(t.error||req.error);req.onerror=()=>reject(req.error)})}
async function refresh(){images=(await transact('readonly',s=>s.getAll())).filter(x=>x&&AsobiSecurity.storedImage(x.data));AsobiMedia.sorted(images.sort((a,b)=>a.created-b.created));renderGallery();renderManage()}
// One hold owns a single pointer. Cancel on travel, backgrounding or navigation.
const pendingHolds=new Set();
function cancelHolds(){for(const cancel of pendingHolds)cancel()}
function bindHold(button,ms,perform){
 let contact=null,timer;
 function cancel(){
  clearTimeout(timer);contact=null;button.classList.remove('holding');pendingHolds.delete(cancel);
 }
 function start(id,x,y){
  if(contact||button.disabled)return;
  const duration=typeof ms==='function'?ms():ms;
  cancelHolds();contact={id,x,y};pendingHolds.add(cancel);
  button.style.setProperty('--hold-time',duration+'ms');button.classList.add('holding');
  timer=setTimeout(()=>{cancel();if(button.getClientRects().length&&!button.disabled)perform()},duration);
 }
 function move(id,x,y){
  if(contact?.id===id&&Math.hypot(x-contact.x,y-contact.y)>12)cancel();
 }
 button.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();start(e.pointerId,e.clientX,e.clientY);
 });
 button.addEventListener('pointermove',e=>move(e.pointerId,e.clientX,e.clientY));
 for(const t of ['pointerup','pointercancel','pointerleave','lostpointercapture']){
  button.addEventListener(t,e=>{if(contact?.id===e.pointerId)cancel()});
 }
 if(!window.PointerEvent){
  button.addEventListener('touchstart',e=>{
   e.preventDefault();const t=e.changedTouches[0];start(t.identifier,t.clientX,t.clientY);
  },{passive:false});
  button.addEventListener('touchmove',e=>{for(const t of e.changedTouches)move(t.identifier,t.clientX,t.clientY)});
  for(const t of ['touchend','touchcancel'])button.addEventListener(t,cancel);
 }
 button.addEventListener('keydown',e=>{
  if(!['Enter',' '].includes(e.key))return;
  e.preventDefault();if(!e.repeat)start(e.key,0,0);
 });
 button.addEventListener('keyup',e=>{if(contact?.id===e.key)cancel()});
 button.addEventListener('blur',cancel);
 button.addEventListener('contextmenu',e=>e.preventDefault());
}
const REGISTER_HOLD_MS=1000;
function show(name){
 cancelHolds();
 if(screen==='game'&&name!=='game')cancelPuzzleInput();
 if(screen!==name)document.dispatchEvent(new CustomEvent('asobi-leave',{detail:screen}));
 screen=name;
 $('app').dataset.screen=name;
 $('lock').setAttribute('aria-label','保護者モード（'+REGISTER_HOLD_MS/1000+'秒長押し）');
 screens.forEach(s=>$(s).classList.toggle('hidden',s!==name));$('back').classList.toggle('hidden',name==='home');$('reset').classList.toggle('hidden',name!=='game');$('hint').classList.toggle('hidden',name!=='game');$('hintToggle').classList.toggle('hidden',name!=='game'||!$('hintCheck').checked);if(name!=='game')$('hintHelp').classList.add('hidden');$('lock').classList.toggle('hidden',!['gallery','colorGallery','traceGallery'].includes(name));$('title').textContent=({home:'あそびランド',gallery:'パズルを えらぼう',difficulty:'むずかしさを えらぼう',game:puzzleMode==='slide'?`${gridSize}×${gridSize} スライドパズル`:`${gridSize*gridSize}ピース パズル`,parent:'おうちのひと',colorGallery:'ぬりえ・おえかき',scratchPaint:'すくらっちぬりえ',coloring:'ぬりえ・おえかき',colorParent:'ぬりえの とうろく',kana:'あいうえお',abc:'ABC',traceMenu:'なぞりがき',traceGallery:'なぞりがき',tracing:'なぞりがき',traceParent:'じゆうなぞりの とうろく'})[name];if(name!=='game')clearHint()}
function goBack(){if(screen==='game')show('difficulty');else if(screen==='difficulty'||screen==='parent')show('gallery');else if(screen==='gallery'||screen==='colorGallery'||screen==='traceMenu')show('home');else if(screen==='coloring'||screen==='scratchPaint')show('colorGallery');else if(screen==='colorParent')show('colorGallery');else if(screen==='kana'||screen==='abc')show('home');else if(screen==='traceGallery')show('traceMenu');else if(screen==='tracing')show('traceGallery');else if(screen==='traceParent')show('traceGallery')}
function renderGallery(){const root=$('tiles');root.replaceChildren();const gallery=[...builtinPuzzles,...images];$('empty').classList.toggle('hidden',gallery.length>0);gallery.forEach(im=>{const b=document.createElement('button');b.className='tile';const img=document.createElement('img');img.loading='lazy';img.decoding=builtinPuzzles.includes(im)?'sync':'async';img.src=im.data;img.alt=im.name||'パズル';b.append(img);b.onclick=()=>{selectedImage=im;show('difficulty')};root.append(b)})}
function renderManage(){const root=$('manage');root.replaceChildren();images.forEach(im=>{const tile=document.createElement('div');tile.className='tile';const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.src=im.data;const del=document.createElement('button');del.className='delete';del.textContent='×';del.setAttribute('aria-label','画像を削除');del.onclick=async()=>{if(await AsobiMedia.confirmRemove(im)){await transact('readwrite',s=>s.delete(im.id));await refresh()}};tile.append(img,del);root.append(tile)})}
function shuffled(){const count=gridSize*gridSize;const arr=Array.from({length:count},(_,i)=>i);for(let i=count-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
function position(i){return `${(i%gridSize)*100/(gridSize-1)}% ${Math.floor(i/gridSize)*100/(gridSize-1)}%`}
document.querySelectorAll('.difficulty-btn').forEach(btn=>btn.addEventListener('click',()=>{gridSize=Number(btn.dataset.size);puzzleMode=btn.dataset.mode==='slide'?'slide':'normal';if(selectedImage)startGame(selectedImage)}));
let slideTimer,finishTimer,pieceSparkTimer;
function clearPieceSpark(){
 clearTimeout(pieceSparkTimer);
 $('cells').querySelector('.piece-spark')?.remove();
}
function celebratePiece(target){
 // The existing success tone already plays the same two notes as the sticker quiz.
 const spark=document.createElement('span');
 spark.className='piece-spark';spark.setAttribute('aria-hidden','true');
 spark.textContent='⭐';target.append(spark);
 pieceSparkTimer=setTimeout(()=>spark.remove(),740);
}
function cancelPuzzleInput(){
 clearPieceSpark();
 clearTimeout(slideTimer);clearTimeout(finishTimer);clearTimeout(hintTimer);clearTimeout(hintHelpTimer);
 hintPointer=null;hintHeld=false;$('hintHelp').classList.add('hidden');
 if(slideGesture){
  const btn=slideGesture.btn;btn.style.transform='';btn.classList.remove('slide-moving','slide-ready');slideGesture=null;
 }
 if(slideAnimating){slideAnimating=false;if(screen==='game'&&puzzleMode==='slide')renderBoard()}
 if(drag){drag.source.style.opacity='1';drag=null;$('dragPiece').classList.add('hidden')}
 setHint($('hintCheck').checked);
}
function startGame(im){GameCues.stop();cancelPuzzleInput();current=im;placed=new Set();order=shuffled();$('referenceImg').src=im.data;$('ghost').style.backgroundImage=`url(${im.data})`;clearHint();document.getElementById('game').classList.toggle('slide-game',puzzleMode==='slide');document.getElementById('game').classList.toggle('slide-five',puzzleMode==='slide'&&gridSize===2);$('hint').textContent=puzzleMode==='slide'?'💡 1て うごかす':'💡 ヒント';$('slideInfo').textContent='あいている ところへ ゆびで スライドしてね！';$('slideInfo').hidden=puzzleMode!=='slide';$('tray').hidden=puzzleMode==='slide';if(puzzleMode==='slide')newSlideBoard();renderBoard();renderTray();show('game');requestAnimationFrame(()=>{fitPuzzleLayout();requestAnimationFrame(fitPuzzleLayout)})}
function puzzleTrayShape(){
 const count=gridSize*gridSize;
 const rows=count<=16?2:3;
 return {rows,cols:Math.ceil(count/rows)};
}
// Use a single right column on tablets. The tray gets several rows on
// portrait tablets rather than forcing the board into a narrow half-screen.
function fitTabletPuzzle(area,layout){
 const {width,height}=layout.getBoundingClientRect();
 const slide=puzzleMode==='slide', portrait=height>width;
 const gap=10,cols=portrait?Math.min(gridSize,4):gridSize;
 const rows=Math.ceil(gridSize*gridSize/cols);
 const reserve=Math.max(cols*46+4,Math.round(width*(portrait ? .245 : .34)));
 const board=Math.floor(Math.min(width-reserve-gap,slide?(height-75)*(gridSize+1)/gridSize:height-38,slide?950:820));
 const right=width-board-gap;
 const available=height-48;
 const piece=Math.floor(Math.min((board-8)/gridSize,(right-4)/cols,(available-Math.min(right,available*.48))/rows,106));
 const reference=Math.floor(Math.min(right-4,available-(slide?0:rows*piece)));
 area.classList.remove('puzzle-side');
 layout.style.setProperty('--left-board',board+'px');
 layout.style.setProperty('--reference-size',reference+'px');
 area.style.setProperty('--puzzle-board-size',board+'px');
 area.style.setProperty('--slide-fraction',gridSize/(gridSize+1));
 area.style.setProperty('--puzzle-piece-size',piece+'px');
 $('tray').style.setProperty('--tray-cols',cols);
 $('tray').style.setProperty('--tray-rows',rows);
}
// On narrow portrait screens the board spans the top, using the lower
// area for a full example beside the tray. Try different tray shapes so
// 16- and 25-piece games do not have to squeeze into two wide rows.
function fitPhonePuzzle(area,layout){
 const {width,height}=layout.getBoundingClientRect();
 if(width<100||height<100)return;
 const tray=$('tray'),slide=puzzleMode==='slide',n=gridSize;
 const w=Math.floor(width)-4,h=Math.floor(height)-36;
 const gap=8,caption=20,maxBoard=Math.min(w,760),maxReference=Math.min(w,200);
 let board,reference,piece=1,cols=1,rows=1;
 if(slide){
  const fraction=n/(n+1),info=44;
  board=Math.max(90,Math.min(maxBoard,Math.floor((h-info-caption-Math.min(130,h*.30))/fraction)));
  reference=Math.max(1,Math.min(maxReference,Math.floor(h-info-caption-board*fraction)));
 }else{
  const preferred=Math.min(106,Math.round((w-112-gap)/n),Math.floor((maxBoard-6)/n));
  const minBoard=Math.min(maxBoard,Math.max(96,Math.min(Math.floor(maxBoard*.87),h-78)));
  let best=-Infinity;
  for(let b=maxBoard;b>=minBoard;b--){
   const below=h-b;
   for(let c=n;c<=Math.min(n*n,8);c++){
    const r=Math.ceil(n*n/c);
    const cap=Math.min(106,Math.floor((b-6)/n),Math.floor((below-caption)/r),Math.floor((w-gap-42)/c));
    for(let p=cap;p>=1;p--){
     const ref=Math.min(maxReference,below-caption,w-gap-c*p);
     if(ref<42)break;
     const score=Math.min(p/Math.max(1,preferred),1)*3.7+
      Math.min(ref/120,1)*2+b/maxBoard*4+p/106*.9+ref/maxReference*.55;
     if(score>best){best=score;board=b;piece=p;reference=ref;cols=c;rows=r}
    }
   }
  }
  // Very short split-screen windows fall back to the existing sizing.
  if(!board)return false;
 }
 layout.style.setProperty('--phone-reference',reference+'px');
 layout.style.setProperty('--phone-tray',cols*piece+'px');
 area.style.setProperty('--puzzle-board-size',board+'px');
 area.style.setProperty('--puzzle-piece-size',piece+'px');
 tray.style.setProperty('--tray-cols',cols);
 tray.style.setProperty('--tray-rows',rows);
 area.classList.remove('puzzle-side');
 return true;
}
function fitPuzzleLayout(){
 if(screen!=='game')return;
 const area=document.querySelector('#game .game-area');
 if(!area)return;
 const layout=area.parentElement;
 const tablet=matchMedia('(min-width:700px) and (min-height:600px)').matches;
 layout.classList.toggle('tablet-puzzle',tablet);
 const phone=!tablet&&matchMedia('(orientation:portrait)').matches;
 layout.classList.toggle('phone-puzzle',phone);
 if(tablet)return fitTabletPuzzle(area,layout);
 if(phone&&fitPhonePuzzle(area,layout))return;
 layout.classList.remove('phone-puzzle');
 const r=area.getBoundingClientRect();
 if(r.width<100||r.height<100)return;
 const count=gridSize*gridSize;
 const vh=window.innerHeight;
 const width=Math.max(90,r.width-4);
 const height=Math.max(90,Math.min(r.height,vh-r.top-6));
 // On landscape tablets reserve only a narrow strip for the picture example,
 // then put the loose-piece tray beside a genuinely large board.
 const sideBySide=puzzleMode!=='slide'&&width>=410&&width/height>1.12;
 area.classList.toggle('puzzle-side',sideBySide);
 let cols,rows,boardPx,waitingPx;
 if(puzzleMode==='slide'){
  rows=0;cols=0;
  const info=$('slideInfo').getBoundingClientRect().height;
  boardPx=Math.floor(Math.min(width,(height-40-Math.max(20,info))*(gridSize+1)/gridSize,820));
  waitingPx=0;
 }else if(sideBySide){
  rows=gridSize;cols=gridSize;
  const rightReserve=Math.max(gridSize*36,Math.min(210,width*.26));
  boardPx=Math.floor(Math.min(height-38,width-rightReserve-8,760));
  const sideWidth=width-boardPx-8;
  waitingPx=Math.floor(Math.min((boardPx-8)/gridSize,(sideWidth-4)/cols,(height-44)/rows,106));
 }else{
  rows=count<=16?2:3;
  cols=Math.ceil(count/rows);
  // The board owns the screen width. The tray can use small, unscaled tiles;
  // grabbing one expands it to the board's cell size.
  const waitingMax=Math.floor(Math.min(76,(width-4)/cols));
  const trayHeight=rows*Math.min(waitingMax,Math.floor((height-48)/(rows+gridSize)))+10;
  boardPx=Math.floor(Math.min(width,height-trayHeight-28,760));
  waitingPx=Math.floor(Math.min((boardPx-8)/gridSize,(width-4)/cols,(height-boardPx-38)/rows,76));
 }
 boardPx=Math.max(90,boardPx);
 waitingPx=Math.max(1,waitingPx);
 area.style.setProperty('--puzzle-piece-size',waitingPx+'px');
 area.style.setProperty('--puzzle-board-size',boardPx+'px');
 area.style.setProperty('--puzzle-layout-mode',sideBySide?'side':'bottom');
 const tray=$('tray');
 tray.style.setProperty('--tray-cols',cols);
 tray.style.setProperty('--tray-rows',rows);
}
const bigReference=$('bigReference');
function viewReference(){
 if(drag||slideGesture||screen!=='game')return;
 bigReference.querySelector('img').src=$('referenceImg').src;
 bigReference.showModal();
}
$('referenceImg').onclick=viewReference;
$('referenceImg').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();viewReference()}};
bigReference.onclick=()=>bigReference.close();
bigReference.onclose=()=>bigReference.querySelector('img').removeAttribute('src');
document.addEventListener('asobi-leave',()=>{if(bigReference.open)bigReference.close()});
let fitFrame=0;
window.addEventListener('resize',()=>{
 if(screen!=='game')return;
 if(drag||slideGesture)cancelPuzzleInput();
 if(!fitFrame)fitFrame=requestAnimationFrame(()=>{fitFrame=0;fitPuzzleLayout()});
});
// Starting from the solved arrangement and taking only legal blank moves
// ensures every randomized slide puzzle is solvable.
// Easy 4-piece slide: a 2x2 complete picture plus an extra empty cell
// to the upper right (two rows, three columns with lower-right absent).
function slideFive(){return puzzleMode==='slide'&&gridSize===2;}
function slideGoal(){
 // Every difficulty has a complete square picture plus ONE extra blank
 // at the upper-right, without creating extra sliding cells below it.
 return [...Array.from({length:gridSize},(_,i)=>i),-1,
  ...Array.from({length:gridSize*(gridSize-1)},(_,i)=>i+gridSize)];
}
function slideCoords(index){
 const firstRow=gridSize+1;
 return index<firstRow?{col:index,row:0}:
  {col:(index-firstRow)%gridSize,row:1+Math.floor((index-firstRow)/gridSize)};
}
function slideNeighbours(index){
 const c=slideCoords(index),results=[];
 for(let i=0;i<slideTiles.length;i++){
  if(i===index)continue;
  const other=slideCoords(i);
  if(Math.abs(other.col-c.col)+Math.abs(other.row-c.row)===1)results.push(i);
 }
 return results;
}
function slideSolved(){const goal=slideGoal();return slideTiles.length===goal.length&&slideTiles.every((v,i)=>v===goal[i]);}
function slideKey(tiles){return tiles.join(',');}
function slideTrailRecord(){
 const latest={tiles:slideTiles.slice(),empty:slideEmpty};
 const previous=slideTrail.at(-2);
 if(previous&&slideKey(previous.tiles)===slideKey(latest.tiles)){slideTrail.pop();return;}
 slideTrail.push(latest);
}
// Guaranteed solvable randomization: move from the completed picture along
// legal paths and keep a reversible trail for "one step" on larger boards.
function newSlideBoard(){
 slideTiles=slideGoal();slideEmpty=slideTiles.indexOf(-1);slideMoves=0;
 slideTrail=[{tiles:slideTiles.slice(),empty:slideEmpty}];
 let previous=-1;
 const steps=gridSize===2?7:gridSize===3?32:gridSize===4?75:130;
 for(let k=0;k<steps;k++){
  const adjacent=slideNeighbours(slideEmpty).filter(i=>i!==previous);
  const opts=adjacent.length?adjacent:slideNeighbours(slideEmpty);
  const target=opts[Math.floor(Math.random()*opts.length)];
  const oldEmpty=slideEmpty;
  slideTiles[oldEmpty]=slideTiles[target];slideTiles[target]=-1;
  slideEmpty=target;previous=oldEmpty;slideTrailRecord();
 }
 if(slideSolved()){
  const target=slideNeighbours(slideEmpty)[0];
  slideTiles[slideEmpty]=slideTiles[target];slideTiles[target]=-1;slideEmpty=target;slideTrailRecord();
 }
}
// On the five-cell beginner board, BFS gives a genuine shortest hint even
// if the child has moved tiles independently of the shuffle history.
function slideFiveHint(){
 const goal=slideGoal(),key=slideKey(slideTiles),wanted=slideKey(goal);
 if(key===wanted)return null;
 const queue=[{tiles:slideTiles.slice(),empty:slideEmpty,first:null,depth:0}];
 const seen=new Set([key]);
 for(let p=0;p<queue.length;p++){
  const node=queue[p];
  for(const neighbor of slideNeighbours(node.empty)){
   const next=node.tiles.slice();
   next[node.empty]=next[neighbor];next[neighbor]=-1;
   const nk=slideKey(next);if(seen.has(nk))continue;
   const first=node.first===null?neighbor:node.first;
   if(nk===wanted)return {index:first,remaining:node.depth+1};
   seen.add(nk);queue.push({tiles:next,empty:neighbor,first,depth:node.depth+1});
  }
 }
 return null;
}
function slideHintStep(){
 if(screen!=='game'||puzzleMode!=='slide'||slideAnimating||slideGesture)return false;
 const suggested=slideFive()?slideFiveHint():null;
 let index=null,remaining=0;
 if(slideFive()){
  if(suggested){index=suggested.index;remaining=suggested.remaining;}
 }else if(slideTrail.length>1){
  index=slideTrail.at(-2).empty;
  remaining=slideTrail.length-1;
 }
 if(index===null||remaining<=1){
  $('slideInfo').textContent='あと 1て！ じぶんで うごかしてね！';
  return false;
 }
 if(!slideNeighbours(slideEmpty).includes(index))return false;
 const tile=$('cells').querySelector('[data-index="'+index+'"]');
 const dir=slideDirection(index);if(!tile||!dir)return false;
 slideAnimating=true;
 tile.classList.add('slide-moving');
 tile.style.transition='transform 180ms ease-in-out';
 tile.style.transform=slideTranslate(dir.dx,dir.dy,1);
 $('slideInfo').textContent='この ピースを うごかすよ！';
 slideTimer=setTimeout(()=>{
  tile.style.transform='';tile.style.transition='';
  slideMove(index,true);
  slideAnimating=false;
  if(slideFive()?(slideFiveHint()?.remaining===1):(slideTrail.length===2))$('slideInfo').textContent='あと 1て！ じぶんで うごかしてね！';
 },195);
 return true;
}
let slideGesture=null,slideAnimating=false;
// A tile always travels at most one cell. Percentages track its size if
// the phone or tablet rotates while a release/hint animation is settling.
function slideTranslate(dx,dy,fraction){
 return `translate(${dx*100*fraction}%,${dy*100*fraction}%)`;
}
function slideDirection(index){
 if(!slideNeighbours(slideEmpty).includes(index))return null;
 const a=slideCoords(slideEmpty),b=slideCoords(index);
 const dx=a.col-b.col;
 const dy=a.row-b.row;
 return {dx,dy};
}
function beginSlide(e){
 if(e.button!==0||slideAnimating||slideGesture||puzzleMode!=='slide')return;
 const btn=e.currentTarget,index=Number(btn.dataset.index),direction=slideDirection(index);
 if(!direction)return;
 e.preventDefault();
 const r=btn.getBoundingClientRect();
 slideGesture={id:e.pointerId,index,btn,dx:direction.dx,dy:direction.dy,
  x:e.clientX,y:e.clientY,extent:direction.dx?r.width:r.height,progress:0};
 btn.setPointerCapture(e.pointerId);
 btn.classList.add('slide-moving');
}
function moveSlide(e){
 const g=slideGesture;if(!g||g.id!==e.pointerId)return;
 e.preventDefault();
 const along=(e.clientX-g.x)*g.dx+(e.clientY-g.y)*g.dy;
 const sideways=(e.clientX-g.x)*g.dy-(e.clientY-g.y)*g.dx;
 // The physical tile is constrained to its rail; sideways motion never moves it.
 const amount=Math.max(0,Math.min(g.extent,along));
 g.progress=amount;
 g.btn.style.transform=slideTranslate(g.dx,g.dy,amount/g.extent);
 g.btn.classList.toggle('slide-ready',amount>=g.extent*.25);
}
function finishSlide(e,cancel=false){
 const g=slideGesture;if(!g||g.id!==e.pointerId)return;
 moveSlide(e);
 slideGesture=null;
 const commit=!cancel&&g.progress>=g.extent*.25;
 slideAnimating=true;
 g.btn.style.transition='transform 115ms ease-out';
 g.btn.style.transform=slideTranslate(g.dx,g.dy,commit?1:0);
 g.btn.classList.remove('slide-ready');
 slideTimer=window.setTimeout(()=>{
  g.btn.style.transition='';
  g.btn.style.transform='';
  g.btn.classList.remove('slide-moving');
  if(commit&&puzzleMode==='slide'&&screen==='game')slideMove(g.index);
  slideAnimating=false;
 },125);
}
function slideMove(index,fromHint=false){
 if(puzzleMode!=='slide'||screen!=='game'||!slideNeighbours(slideEmpty).includes(index))return false;
 slideTiles[slideEmpty]=slideTiles[index];slideTiles[index]=-1;slideEmpty=index;slideMoves++;
 slideTrailRecord();puzzleClick('release');renderBoard();
 if(!fromHint)$('slideInfo').textContent='あいている ところへ ゆびで スライドしてね！';
 if(slideSolved()&&!fromHint)finishTimer=setTimeout(()=>{if(screen==='game'&&slideSolved())complete()},420);
 return true;
}
function renderBoard(){const root=$('cells');root.replaceChildren();if(puzzleMode==='slide'){renderSlideBoard();return;}root.style.gridTemplateColumns=`repeat(${gridSize},1fr)`;root.style.gridTemplateRows=`repeat(${gridSize},1fr)`;$('board').style.setProperty('--grid-size',gridSize);for(let i=0;i<gridSize*gridSize;i++){const el=document.createElement('div');el.className='cell';el.dataset.index=i;if(placed.has(i))el.classList.add('is-placed');root.append(el)}}
function renderSlideBoard(){
 const root=$('cells'),movable=new Set(slideNeighbours(slideEmpty));
 root.style.gridTemplateColumns=`repeat(${gridSize+1},1fr)`;
 root.style.gridTemplateRows=`repeat(${gridSize},1fr)`;
 $('board').style.setProperty('--grid-size',gridSize);
 $('board').style.setProperty('--slide-cols',gridSize+1);
 $('board').style.setProperty('--slide-rows',gridSize);
 // Keep the same passive slots under the pieces as the blank moves.
 const slots=$('slideSlots');
 if(slots.childElementCount!==slideTiles.length){
  const contents=document.createDocumentFragment();
  slideTiles.forEach((_,i)=>{
   const slot=document.createElement('span'),pos=slideCoords(i);
   slot.style.gridColumn=pos.col+1;slot.style.gridRow=pos.row+1;
   contents.append(slot);
  });
  slots.replaceChildren(contents);
 }
 slideTiles.forEach((tile,i)=>{
  const btn=document.createElement('button');btn.type='button';
  btn.className='cell slide-cell'+(tile<0?' slide-blank':'');
  btn.dataset.index=i;btn.dataset.tile=tile;
  const cellPos=slideCoords(i);btn.style.gridColumn=cellPos.col+1;btn.style.gridRow=cellPos.row+1;
  if(tile>=0){
   btn.style.backgroundImage=`url(${current.data})`;
   btn.style.backgroundPosition=position(tile);
   btn.setAttribute('aria-label',`ピース ${tile+1}`);
   if(movable.has(i)){
    btn.classList.add('slide-movable');
    btn.addEventListener('pointerdown',beginSlide);
    btn.addEventListener('pointermove',moveSlide);
    btn.addEventListener('pointerup',finishSlide);
    btn.addEventListener('pointercancel',e=>finishSlide(e,true));
    btn.addEventListener('lostpointercapture',e=>finishSlide(e,true));
   }
  }else{btn.disabled=true;btn.setAttribute('aria-label','あいている マス');}
  root.append(btn);
 });
 // Unused cells in the extra column are NOT part of the sliding board.
}
function renderTray(){const root=$('tray');if(puzzleMode==='slide'){root.replaceChildren();return;}root.replaceChildren();root.style.setProperty('--grid-size',gridSize);order.forEach(i=>{const slot=document.createElement('div');slot.className='slot';if(!placed.has(i)){const piece=document.createElement('div');piece.className='piece';piece.dataset.index=i;piece.style.backgroundImage=`url(${current.data})`;piece.style.backgroundPosition=position(i);piece.addEventListener('pointerdown',startDrag);slot.append(piece)}root.append(slot)});fitPuzzleLayout()}
function startDrag(e){
 if(e.button!==0||drag||screen!=='game'||!e.isPrimary)return;
 e.preventDefault();
 const piece=e.currentTarget,rect=piece.getBoundingClientRect(),clone=$('dragPiece');
 const cell=$('cells').querySelector('.cell');
 const size=cell?cell.getBoundingClientRect().width:Math.max(rect.width,rect.height);
 clone.classList.remove('hidden');clone.style.width=size+'px';clone.style.height=size+'px';
 clone.style.backgroundImage=piece.style.backgroundImage;clone.style.backgroundPosition=piece.style.backgroundPosition;
 clone.style.backgroundSize=`${gridSize*100}% ${gridSize*100}%`;
 const bounds=$('game').getBoundingClientRect();
 drag={id:Number(piece.dataset.index),pointer:e.pointerId,source:piece,size,dx:size/2,dy:size/2,bounds};
 piece.style.opacity='.2';
 piece.onlostpointercapture=()=>{if(drag?.source===piece)cancelPuzzleInput()};
 puzzleClick('grab');moveDrag(e);piece.setPointerCapture(e.pointerId);
}
function moveDrag(e){
 if(!drag||drag.pointer!==e.pointerId)return;
 const {bounds,size,dx,dy}=drag,clone=$('dragPiece');
 // Keep the preview clear of the app header and the device safe areas.
 clone.style.left=Math.max(bounds.left,Math.min(bounds.right-size,e.clientX-dx))+'px';
 clone.style.top=Math.max(bounds.top,Math.min(bounds.bottom-size,e.clientY-dy))+'px';
}
function endDrag(e){
 if(!drag||drag.pointer!==e.pointerId)return;
 const d=drag;drag=null;
 $('dragPiece').classList.add('hidden');d.source.style.opacity='1';puzzleClick('release');
 if(screen!=='game'||puzzleMode==='slide')return;
 clearPieceSpark();
 const {clientX:x,clientY:y}=e,{bounds}=d;
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<bounds.left||x>=bounds.right||y<bounds.top||y>=bounds.bottom)return;
 const target=$('cells').querySelector(`[data-index="${d.id}"]`);
 if(!target)return;
 // Do not count overlap created by clamping the visual preview at an edge.
 const left=x-d.dx,top=y-d.dy,b=target.getBoundingClientRect();
 const overlapX=Math.max(0,Math.min(left+d.size,b.right)-Math.max(left,b.left));
 const overlapY=Math.max(0,Math.min(top+d.size,b.bottom)-Math.max(top,b.top));
 if(overlapX*overlapY/(b.width*b.height)>=.5){
  placed.add(d.id);tone(true);
  target.classList.add('is-placed','just-placed');
  d.source.remove();
  if(placed.size===gridSize*gridSize)finishTimer=setTimeout(complete,550);
  else celebratePiece(target);
 }else tone(false);
}
window.addEventListener('pointermove',moveDrag);window.addEventListener('pointerup',endDrag);window.addEventListener('pointercancel',e=>{if(drag&&drag.pointer===e.pointerId){drag.source.style.opacity='1';puzzleClick('release');drag=null;$('dragPiece').classList.add('hidden')}});
function clearHint(){$('hintCheck').checked=false;$('hintToggle').classList.add('hidden');$('hintHelp').classList.add('hidden');setHint(false)}
function setHint(value){value=value&&puzzleMode!=='slide';hint=value;$('board').classList.toggle('hinted',value)}
// Short, distinct puzzle pickup and release sounds. Unlock audio in pointerdown.
function puzzleClick(kind){
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type='sine';
  const f=kind==='grab'?780:540;
  osc.frequency.setValueAtTime(f,t);
  osc.frequency.exponentialRampToValueAtTime(kind==='grab'?1050:680,t+.075);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(.16,t+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.105);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);osc.stop(t+.11);
 }catch(err){}
}
function tone(correct){try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const now=audio.currentTime;const notes=correct?[[660,0,.09],[880,.09,.1]]:[[260,0,.12],[190,.11,.12]];notes.forEach(([f,delay,len])=>{const o=audio.createOscillator(),g=audio.createGain();o.type=correct?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,now+delay);g.gain.exponentialRampToValueAtTime(.12,now+delay+.01);g.gain.exponentialRampToValueAtTime(.0001,now+delay+len);o.connect(g).connect(audio.destination);o.start(now+delay);o.stop(now+delay+len+.01)})}catch(e){}}
function complete(){if(screen!=='game'||(puzzleMode==='slide'?!slideSolved():placed.size!==gridSize*gridSize))return;$('doneImg').src=current.data;$('complete').classList.remove('hidden');const box=$('confetti');box.replaceChildren();for(let i=0;i<55;i++){const el=document.createElement('span');el.className='confetti';el.textContent=['⭐','✨','🎉','💛','❤️'][i%5];el.style.left=Math.random()*100+'%';el.style.animationDelay=Math.random()*.7+'s';box.append(el)}GameCues.clear()}
$('start').onclick=()=>show('gallery');$('back').onclick=goBack;$('reset').onclick=()=>{if(current)startGame(current)};$('again').onclick=()=>{$('complete').classList.add('hidden');startGame(current)};$('next').onclick=()=>{$('complete').classList.add('hidden');show('gallery')};
const hintBtn=$('hint');let hintTimer=null,hintHelpTimer=null,hintPointer=null,hintHeld=false;
function hintHelp(){clearTimeout(hintHelpTimer);$('hintHelp').textContent='1びょう ながおしで ヒントを とめる・はずす';$('hintHelp').classList.remove('hidden');}
function finishHint(e,allowStep){
 if(hintPointer!==e.pointerId)return;
 clearTimeout(hintTimer);hintTimer=null;hintPointer=null;
 if(screen!=='game')return;
 if(puzzleMode==='slide'){
  if(allowStep&&!hintHeld&&hintBtn.contains(document.elementFromPoint(e.clientX,e.clientY)))slideHintStep();
  return;
 }
 setHint($('hintCheck').checked);
 hintHelpTimer=setTimeout(()=>$('hintHelp').classList.add('hidden'),1600);
}
hintBtn.addEventListener('pointerdown',e=>{
 if(screen!=='game'||hintPointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;
 e.preventDefault();hintPointer=e.pointerId;hintHeld=false;hintBtn.setPointerCapture(e.pointerId);
 if(puzzleMode!=='slide'){hintHelp();setHint(true)}
 hintTimer=setTimeout(()=>{
  if(hintPointer!==e.pointerId||screen!=='game')return;
  hintHeld=true;
  if(puzzleMode==='slide')return;
  const checked=!$('hintCheck').checked;
  $('hintCheck').checked=checked;
  $('hintToggle').classList.toggle('hidden',!checked);
  setHint(checked);
  $('hintHelp').textContent=checked?'ヒントちゅう・1びょう ながおしで はずす':'ヒントを はずしたよ';
 },1000);
});
hintBtn.addEventListener('click',e=>{if(e.detail===0&&screen==='game'&&puzzleMode==='slide')slideHintStep()});
hintBtn.addEventListener('pointerup',e=>finishHint(e,true));
for(const ev of ['pointercancel','lostpointercapture'])hintBtn.addEventListener(ev,e=>finishHint(e,false));
hintBtn.addEventListener('contextmenu',e=>e.preventDefault());

const lock=$('lock');
function openParent(){
 if(screen==='colorGallery')show('colorParent');
 else if(screen==='traceGallery'){renderTraceManage();show('traceParent')}
 else if(screen==='gallery'){gridSize=3;selectedImage=null;show('parent')}
}
bindHold(lock,REGISTER_HOLD_MS,openParent);
// Temporary access while the sandbox is under construction.
bindHold($('openSand'),2000,()=>{if(screen==='home')location.assign('sand.html?v=328')});

function cancelInteractions(){
 cancelHolds();
 if(screen==='game')cancelPuzzleInput();
 cropPointers.clear();lastPoint=null;lastPinch=0;
}
window.addEventListener('blur',cancelInteractions);
window.addEventListener('pagehide',cancelInteractions);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelInteractions()});
let cropImage=null,cropScale=1,cropX=0,cropY=0,cropPointers=new Map(),lastPinch=0,lastPoint=null;const canvas=$('cropCanvas'),ctx=canvas.getContext('2d');
function cropDraw(){if(!cropImage)return;const s=420;ctx.clearRect(0,0,s,s);const base=Math.max(s/cropImage.width,s/cropImage.height);const w=cropImage.width*base*cropScale,h=cropImage.height*base*cropScale;cropX=Math.min(Math.max(cropX,s-w),0);cropY=Math.min(Math.max(cropY,s-h),0);ctx.drawImage(cropImage,cropX,cropY,w,h);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(1,1,418,418)}
$('file').multiple=true;
AsobiMedia.install($('manage'),'puzzle',()=>images,async changes=>{
 await AsobiMedia.commit(db,'pictures',changes);await refresh();
});
function encodePuzzle(image,x,y,sourceSize){
 const output=document.createElement('canvas');
 const size=Math.max(1,Math.min(2048,Math.floor(sourceSize)));
 output.width=output.height=size;
 const out=output.getContext('2d');out.imageSmoothingQuality='high';
 out.drawImage(image,x,y,sourceSize,sourceSize,0,0,size,size);
 let data;
 try{data=output.toDataURL('image/webp',.95)}catch{}
 if(!data?.startsWith('data:image/webp;'))data=output.toDataURL('image/jpeg',.95);
 output.width=output.height=1;
 if(!AsobiSecurity.storedImage(data))throw Error('画像を保存できませんでした。');
 return {id:crypto.randomUUID?.()||String(Date.now())+Math.random(),created:Date.now(),data};
}
$('file').onchange=async e=>{
 const files=Array.from(e.target.files);e.target.value='';if(!files.length)return;
 try{
  if(files.length===1){
   const img=await AsobiSecurity.load(files[0]);cropImage=img;cropScale=1;
   const base=Math.max(420/img.width,420/img.height);
   cropX=(420-img.width*base)/2;cropY=(420-img.height*base)/2;
   $('zoom').value='1';$('cropModal').classList.remove('hidden');cropDraw();return;
  }
  const batch=await AsobiMedia.prepare(files,async file=>{
   const img=await AsobiSecurity.load(file),size=Math.min(img.width,img.height);
   return encodePuzzle(img,(img.width-size)/2,(img.height-size)/2,size);
  });
  const add=await AsobiMedia.preview(batch,images,{caption:'複数枚は中央で切り抜きます。範囲を変えるときは1枚ずつ選んでください。'});
  if(add.length){await AsobiMedia.commit(db,'pictures',{add});await refresh()}
 }catch(err){alert(err.message||'画像を読み込めませんでした。')}
};
$('zoom').oninput=e=>{const old=cropScale;cropScale=Number(e.target.value);cropX=210-(210-cropX)*cropScale/old;cropY=210-(210-cropY)*cropScale/old;cropDraw()};
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*420/r.width,y:(e.clientY-r.top)*420/r.height}}
canvas.addEventListener('pointerdown',e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);cropPointers.set(e.pointerId,point(e));lastPoint=point(e);lastPinch=0});canvas.addEventListener('pointermove',e=>{if(!cropPointers.has(e.pointerId))return;const p=point(e);cropPointers.set(e.pointerId,p);const pts=[...cropPointers.values()];if(pts.length===1&&lastPoint){cropX+=p.x-lastPoint.x;cropY+=p.y-lastPoint.y;lastPoint=p}else if(pts.length===2){const dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);if(lastPinch){const old=cropScale;cropScale=Math.min(3,Math.max(1,cropScale*dist/lastPinch));cropX=210-(210-cropX)*cropScale/old;cropY=210-(210-cropY)*cropScale/old;$('zoom').value=cropScale}lastPinch=dist}cropDraw()});['pointerup','pointercancel'].forEach(ev=>canvas.addEventListener(ev,e=>{cropPointers.delete(e.pointerId);lastPoint=cropPointers.values().next().value||null;lastPinch=0}));
$('cropCancel').onclick=()=>{$('cropModal').classList.add('hidden');cropImage=null};$('cropSave').onclick=async()=>{
 if(!cropImage||$('cropSave').disabled)return;
 $('cropSave').disabled=true;
 try{
  const size=Math.min(cropImage.naturalWidth,cropImage.naturalHeight)/cropScale;
  const row=encodePuzzle(cropImage,-cropX*size/420,-cropY*size/420,size);
  if(images.some(im=>im.data===row.data)){alert('重複 1枚を除外しました。');return}
  await AsobiMedia.commit(db,'pictures',{add:[row]});
  $('cropModal').classList.add('hidden');cropImage=null;await refresh();
 }catch(err){alert('保存できませんでした。ストレージの空き容量を確認してください。')}
 finally{$('cropSave').disabled=false}
};
show('home');renderGallery();(async()=>{try{db=await openDB();await refresh()}catch(e){alert('画像保存を利用できません。Safariの通常モードで開いてください。')}})();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

// Prevent native browser dragging/selection without interfering with custom Pointer Events.
document.addEventListener('dragstart',e=>e.preventDefault(),{capture:true});document.addEventListener('selectstart',e=>{if(!(e.target instanceof Element?e.target:e.target.parentElement)?.closest('input,textarea,[contenteditable]'))e.preventDefault()},{capture:true});document.addEventListener('contextmenu',e=>{if(e.target.closest('button,.piece,canvas,img'))e.preventDefault()});

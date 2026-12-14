'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const atlas=(name,sheet,cell)=>({name,sheet,cell});
 const pictures={
  table:[atlas('おにぎり',0,12),atlas('いちご',0,3),atlas('りんご',7,5),atlas('ばなな',9,15),atlas('ぷりん',10,12),atlas('ぴざ',10,11),atlas('どーなつ',9,13),atlas('らーめん',7,4)],
  zoo:[atlas('きりん',1,2),atlas('ぞう',9,6),atlas('ぱんだ',10,9),atlas('らいおん',7,2),atlas('とら',3,10),atlas('さる',1,15),atlas('しまうま',2,2),atlas('ぺんぎん',10,15)],
  quiz:[
   {name:'かがみもち',file:'mochi',category:'newyear'},
   {name:'くりすますつりー',file:'christmas-tree',category:'christmas'},
   {name:'おせちりょうり',file:'osechi',category:'newyear'},
   {name:'さんたさん',file:'santa',category:'christmas'}
  ]
 };
 const categories={newyear:'おしょうがつ',christmas:'クリスマス'};
 const shuffled=items=>{
  const arr=items.slice();
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr;
 };
 // Main play state is always retained while optional practice uses its own state.
 const initial=()=>({scene:'table',albums:{table:[],zoo:[]},chosen:{table:null,zoo:null},quiz:shuffled(pictures.quiz),progress:0,note:'どっちの シールかな？',wrong:null});
 const live=initial();
 let state=live,mode='menu',tutorial=null;
 const sceneItems=()=>pictures[state.scene],placements=()=>state.albums[state.scene];
 const practiceStep=(kind,step)=>tutorial?.kind===kind&&tutorial.step===step;
 const section={menu:$('modeMenu'),free:$('freePlay'),quiz:$('quizPlay')};
 const targets=[...document.querySelectorAll('.sort-target')];
 const help=$('helpDialog');
 function art(item){
  if(item.file){
   const img=document.createElement('img');
   img.className='art';img.alt='';img.draggable=false;
   img.src='word-art/'+item.file+'.webp';
   return img;
  }
  const span=document.createElement('span');span.className='art atlas';
  span.style.backgroundImage='url("word-art/words-'+String(item.sheet).padStart(2,'0')+'.webp?v=2")';
  span.style.backgroundPosition=(item.cell%4)*100/3+'% '+Math.floor(item.cell/4)*100/3+'%';
  span.setAttribute('aria-hidden','true');return span;
 }
 function show(which,focus=true){
  mode=which;
  for(const [key,el] of Object.entries(section))el.hidden=key!==which;
  $('practiceBar').hidden=!tutorial;
  if(which==='free')renderFree();
  if(which==='quiz')renderQuiz();
  if(focus){
   const title=section[which].querySelector('h1');title.tabIndex=-1;title.focus({preventScroll:true});
   window.scrollTo({top:0,behavior:'instant'});
  }
 }
 function refreshFree(){
  const selected=state.chosen[state.scene];
  $('album').dataset.scene=state.scene;
  $('album').classList.toggle('selected',selected!==null);
  $('sceneTable').setAttribute('aria-pressed',String(state.scene==='table'));
  $('sceneZoo').setAttribute('aria-pressed',String(state.scene==='zoo'));
  for(const b of $('tray').children)b.setAttribute('aria-pressed',String(Number(b.dataset.sticker)===selected));
  $('undo').disabled=$('clearScene').disabled=!placements().length;
  $('freeStatus').textContent=practiceStep('free',2)?'はれたね！':selected===null?'シールを えらんで、えに はろう':sceneItems()[selected].name+'を すきな ところに はろう';
  $('selectTip').hidden=!practiceStep('free',0);
  $('placeTip').hidden=!practiceStep('free',1);
  $('tray').classList.toggle('is-guided',practiceStep('free',0));
  $('album').classList.toggle('is-guided',practiceStep('free',1));
  $('placed').replaceChildren(...placements().map(({item,x,y})=>{
   const sticker=document.createElement('span');sticker.className='placed-sticker';
   sticker.style.setProperty('--x',x+'%');sticker.style.setProperty('--y',y+'%');sticker.append(art(item));return sticker;
  }));
 }
 function renderFree(){
  $('tray').replaceChildren(...sceneItems().map((item,n)=>{
   const b=document.createElement('button');b.type='button';b.className='sticker-choice';
   b.dataset.sticker=n;
   const label=document.createElement('span');label.textContent=item.name;
   b.append(art(item),label);
   b.onclick=()=>choose(n);
   return b;
  }));
  refreshFree();
 }
 function choose(n){
  state.chosen[state.scene]=state.chosen[state.scene]===n&&!tutorial?null:n;
  if(practiceStep('free',0))tutorial.step=1;
  refreshFree();
 }
 function place(n,x,y){
  const board=$('album'),r=board.getBoundingClientRect(),scope=placements();
  if(!r.width||!r.height||!sceneItems()[n])return false;
  // Keep normalized positions; CSS clamps to the current sticker size on resize.
  const clamp=v=>Math.min(100,Math.max(0,v));
  const px=clamp((x-r.left)*100/r.width);
  const py=clamp((y-r.top)*100/r.height);
  if(scope.length>=150){$('freeStatus').textContent='シールで いっぱい！ ひとつ もどせるよ';return false;}
  scope.push({item:sceneItems()[n],x:px,y:py});
  if(tutorial?.kind==='free')tutorial.step=2;
  refreshFree();return true;
 }
 function changeScene(scene){
  state.scene=scene;renderFree();
 }
 function renderQuiz(){
  const item=state.quiz[state.progress];
  const wrap=$('quizCard');
  wrap.replaceChildren();
  if(item){
   const tile=document.createElement('button');tile.type='button';tile.className='quiz-card';
   const name=document.createElement('span');name.textContent=item.name;
   tile.append(art(item),name);wrap.append(tile);
   tile.onclick=()=>{if(state.wrong)return;state.note=item.name+'は どっちかな？';$('quizStatus').textContent=state.note;};
  }
  for(const b of targets){
   const category=b.dataset.category;
   b.disabled=!item;
   b.classList.toggle('try-again',state.wrong===category);
   const finished=state.quiz.slice(0,state.progress).filter(x=>x.category===category);
   b.querySelector('.sorted').replaceChildren(...finished.map(art));
   b.setAttribute('aria-label',categories[category]+(finished.length?'、'+finished.map(x=>x.name).join('、'):''));
  }
  $('quizStatus').textContent=state.note;
  $('quizTip').hidden=!practiceStep('quiz',0);
  $('restart').textContent=state.progress===state.quiz.length?'もういちど':'さいしょから';
 }
 function answer(category){
  const item=state.quiz[state.progress];if(!item)return;
  if(item.category!==category){
   state.note='おしい！ もう ひとつの ほうも みてみよう';state.wrong=category;
  }else{
   state.progress++;state.wrong=null;
   if(tutorial?.kind==='quiz')tutorial.step=1;
   state.note=state.progress===state.quiz.length?'ぜんぶ はれたね！':'ぴったり！ つぎは どっちかな？';
  }
  renderQuiz();
 }
 function restartQuiz(){
  const items=tutorial?.kind==='quiz'?pictures.quiz.slice(0,1):shuffled(pictures.quiz);
  Object.assign(state,{quiz:items,progress:0,note:'どっちの シールかな？',wrong:null});
  if(tutorial?.kind==='quiz')tutorial.step=0;
  renderQuiz();
 }
 $('album').onclick=e=>{
  const n=state.chosen[state.scene];
  if(n===null){$('freeStatus').textContent='さきに シールを えらぼう';return;}
  const r=$('album').getBoundingClientRect();
  place(n,e.detail===0?r.left+r.width/2:e.clientX,e.detail===0?r.top+r.height/2:e.clientY);
 };
 $('undo').onclick=()=>{placements().pop();refreshFree();};
 $('clearScene').onclick=()=>$('clearDialog').showModal();
 $('confirmClear').onclick=()=>{$('clearDialog').close();state.albums[state.scene]=[];refreshFree();};
 $('cancelClear').onclick=()=>$('clearDialog').close();
 $('sceneTable').onclick=()=>changeScene('table');
 $('sceneZoo').onclick=()=>changeScene('zoo');
 $('freeMode').onclick=()=>show('free');
 $('quizMode').onclick=()=>show('quiz');
 $('restart').onclick=restartQuiz;
 for(const b of targets)b.onclick=()=>answer(b.dataset.category);
 for(const b of document.querySelectorAll('[data-menu]'))b.onclick=()=>{
  if(tutorial)endPractice('menu');
  else show('menu');
 };
 $('stickerHelp').onclick=()=>help.showModal();
 $('closeHelp').onclick=()=>help.close();
 function endPractice(which=tutorial?.origin||'menu'){
  if(!tutorial)return;
  tutorial=null;state=live;show(which);
  $('stickerHelp').focus({preventScroll:true});
 }
 for(const b of document.querySelectorAll('[data-practice]'))b.onclick=()=>{
  const kind=b.dataset.practice,origin=tutorial?.origin||mode;
  help.close();tutorial={kind,origin,step:0};state=initial();
  if(kind==='quiz')restartQuiz();
  show(kind);
 };
 $('practiceExit').onclick=()=>endPractice();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();

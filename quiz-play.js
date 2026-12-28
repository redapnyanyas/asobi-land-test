'use strict';
/* The ordinary game stays mounted in memory when we temporarily run a lesson. */
window.StickerQuizzes=function({root,library,art,shuffle,speak,stop,celebrate,clearEffects,classic,cars,practiceExit}){
 const {groups,cards,questions}=library;
 const node=(tag,cls,text)=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text)n.textContent=text;
  return n;
 };
 const div=cls=>node('div',cls);
 function button(cls,label,action){
  const b=node('button',cls,label);b.type='button';
  b.addEventListener('click',action);return b;
 }
 const read=(key,initial)=>{try{return localStorage.getItem('asobi-sticker:'+key)??initial;}catch{return initial;}};
 function save(key,value){try{localStorage.setItem('asobi-sticker:'+key,value);}catch{}}
 let count=Number(read('size','4')),voice=read('auto','on')!=='off';
 if(![4,8,12].includes(count))count=4;
 let view='home',group='all',manual=false,round=null,practice=null,ghost=null,animations=[];
 const queues=new Map();
 function stopHighlights(){animations.forEach(a=>a.cancel());animations=[];}
 function stopAll(){
  stop();clearEffects();stopHighlights();ghost?.remove();ghost=null;
  if(round)round.drag=null;
 }
 function show(kind,...nodes){
  stopAll();view=kind;root.replaceChildren(...nodes);root.scrollTop=0;
 }
 function card(icon,label,fn){
  const b=button('sq-card',null,fn);
  const image=div('sq-icon');image.append(art(icon));b.append(image,node('b',null,label));
  return b;
 }
 function settings(){
  const controls=div('sq-controls'),tabs=div('sq-tabs'),counts=div('sq-tabs');
  counts.setAttribute('aria-label','ならべる シールの かず');
  ['おまかせ','えらぶ'].forEach((label,index)=>{
   const b=button('',label,()=>{manual=Boolean(index);home();});
   b.setAttribute('aria-pressed',String(Boolean(index)===manual));tabs.append(b);
  });
  for(const size of [4,8,12]){
   const b=button('',size+'まい',()=>{
    count=size;save('size',size);
    for(const node of counts.children)node.setAttribute('aria-pressed',String(node===b));
   });
   b.setAttribute('aria-pressed',String(size===count));counts.append(b);
  }
  const toggle=button('sq-sound','',()=>{
   voice=!voice;save('auto',voice?'on':'off');if(!voice)stop();label();
  });
  function label(){
   toggle.setAttribute('aria-pressed',String(voice));
   toggle.setAttribute('aria-label','じどう よみあげ '+(voice?'オン':'オフ'));
   toggle.textContent=voice?'🔊':'🔇';
  }
  label();controls.append(tabs,counts,toggle);return controls;
 }
 function home(reset=false){
  if(reset)manual=false;
  const grid=div('sq-menu sq-groups');
  for(const [key,title,picture] of groups){
   const tile=card(cards.get(picture),title,()=>{
    group=key;
    if(manual)picker();else next();
   });
   tile.dataset.group=key;grid.append(tile);
  }
  show('home',settings(),grid);
 }
 function pool(){return group==='all'?questions:questions.filter(q=>q.group===group);}
 function picker(){
  const title=div('sq-controls');
  title.append(button('','‹ しゅるい',()=>{manual=true;home();}),node('b',null,groups.find(g=>g[0]===group)[1]));
  const grid=div('sq-menu');
  for(const q of pool()){
   const tile=card(q.yes[0],q.title,()=>play(q));tile.dataset.problem=q.key;
   if(q.group==='color')tile.dataset.tone=q.scene;
   grid.append(tile);
  }
  if(group==='season'||group==='all'){
   const b=card(cards.get('かがみもち'),'おしょうがつ と クリスマス',classic);
   b.firstChild.append(art(cards.get('くりすますつりー')));grid.append(b);
  }
  show('pick',title,grid);
 }
 function next(){
  let q=queues.get(group);
  if(!q?.length){
   q=shuffle(pool());
   if(q.length>1&&q.at(-1)===round?.problem)q.unshift(q.pop());
   queues.set(group,q);
  }
  play(q.pop());
 }
 // Keep the full board and chosen drop coordinates. Only specific scenes constrain location.
 const zones={tree:[.1,.08,.9,.63],root:[.04,.43,.96,.95],sky:[.04,.04,.96,.65],sea:[.04,.35,.96,.95],rail:[.04,.45,.96,.85]};
 function picture(scene){
  const bg=div('sq-bg');bg.setAttribute('aria-hidden','true');
  for(const cls of ['cloud','hill','field','feature','edge'])bg.append(div('sq-'+cls));
  return bg;
 }
 function play(problem,lesson=false){
  const n=lesson?4:count;
  const samples=problem.yes.slice(0,2);
  const num=Math.max(n-problem.no.length,Math.min(n/2,problem.yes.length-samples.length));
  const choices=shuffle([...shuffle(problem.yes.slice(samples.length)).slice(0,num),...shuffle(problem.no).slice(0,n-num)]);
  const game=div('sq-game'),board=node('button','sq-board'),shelf=div('sq-shelf'),top=div('sq-top'),footer=div('sq-footer');
  const scene=problem.scene||problem.group;
  const region=zones[scene]||[0,0,1,1];
  const clue=div('sq-clue'),status=node('span','sq-note'),pips=div('sq-pips');
  const examples=samples.map(sample=>{const el=div('sq-example');el.append(art(sample));return el;});
  const dots=Array.from({length:num},()=>node('i'));pips.append(...dots);
  const [l,t,r,b]=region;
  function at(el,x,y){el.style.left=100*x+'%';el.style.top=100*y+'%';}
  at(clue,l,t);clue.style.width=(r-l)*100+'%';clue.style.height=(b-t)*100+'%';
  // Anchor the examples to the ground without narrowing the free drop area.
  const exampleY={road:.70,work:.70,land:.76,flower:.76}[scene]??(t+.44*(b-t));
  examples.forEach((el,i)=>at(el,l+(.16+i*.26)*(r-l),exampleY));
  game.dataset.scene=scene;
  board.type='button';board.setAttribute('aria-label',problem.title+'を はる。おてほんは '+samples.map(sample=>sample.name).join('、'));
  board.append(picture(scene),clue,...examples);
  const again=button('sq-replay','',()=>demo(true));
  again.append(...samples.map(sample=>art(sample)));again.setAttribute('aria-label','おてほんを もういちど');
  status.setAttribute('role','status');
  const prompt=node('strong','',problem.title);
  const promptBox=div('sq-prompt');promptBox.append(prompt,status);
  top.append(again,promptBox,pips);
  game.append(top,shelf,board,footer);
  show('play',game);
  const state={problem,selected:null,solved:0,drag:null};
  round=state;
  function note(text){
   status.textContent=text||((lesson?'おてほんの なかま':'なかま')+'を はろう');
  }
  function demo(force){
   stopHighlights();
   if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const glow='drop-shadow(0 0 3px white) drop-shadow(0 0 6px #ffad18)';
    animations=examples.map(example=>example.firstChild.animate(
     [{filter:'none'},{filter:glow},{filter:'none'}],{duration:650,iterations:2,easing:'ease-in-out'}));
   }
   if(voice||force)speak(problem.title+'。'+(zones[scene]?'おてほんと おなじ ところに、':'')+'なかまを はろう。');
  }
  function controls(){
   footer.replaceChildren();
   if(lesson){
    footer.append(button('','もういっかい',()=>play(problem,true)),button('sq-primary','れんしゅうを おわる',practiceExit));return;
   }
   if(state.solved===num)footer.append(button('sq-primary','つぎへ',next));
   footer.append(button('',state.solved===num?'もういっかい':'やりなおし',()=>play(problem)),button('','えらぶ',picker));
   if(problem.group==='rides'){
    const shortcut=button('sq-cars','くるま',cars);
    shortcut.setAttribute('aria-label','くるまで あそぶ');
    shortcut.prepend(art(cards.get('ぱとかー')));footer.append(shortcut);
   }
  }
  function select(index){
   state.selected=index;
   Array.from(shelf.children).forEach((e,i)=>e.setAttribute('aria-pressed',String(i===index)));
   board.classList.toggle('sq-ready',index!==null);
   if(lesson)game.classList.toggle('sq-guide-drop',index!==null);
   note(index===null?'':choices[index].name+' を はろう');
  }
  function flicker(el){
   if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{transform:'scale(1)'},{transform:'scale(.9)'},{transform:'scale(1)'}],300);
  }
  function put(index,cx,cy){
   if(round!==state||state.solved===num)return;
   if(index===null){demo(true);return;}
   const item=choices[index],tile=shelf.children[index];
   if(tile.disabled)return;
   if(!problem.yes.includes(item)){
    select(null);note('ほかの シールを みてみよう');flicker(tile);return;
   }
   const rect=board.getBoundingClientRect();
   let x=(cx-rect.left)/rect.width,y=(cy-rect.top)/rect.height;
   const dx=Math.max(l-x,0,x-r)*rect.width,dy=Math.max(t-y,0,y-b)*rect.height;
   if(Math.max(dx,dy)>Math.min(32,Math.min(rect.width,rect.height)*.105)){
    select(index);note('ひかる ところに はろう');
    stopHighlights();animations.push(clue.animate([{opacity:.96},{opacity:.32},{opacity:.96},{opacity:.32}],{duration:1500}));
    return;
   }
   const sticker=div('sq-stuck');sticker.append(art(item));
   const mx=Math.min(.1,.15*rect.height/rect.width),my=Math.min(.15,.1*rect.width/rect.height);
   x=Math.min(r,1-mx,Math.max(l,mx,x));y=Math.min(b,1-my,Math.max(t,my,y));at(sticker,x,y);board.append(sticker);
   tile.disabled=true;tile.classList.add('sq-used');dots[state.solved++].classList.add('sq-filled');
   select(null);flicker(sticker.firstChild);
   const done=state.solved===num;
   if(done){game.classList.add('sq-finished');note('ぜんぶ はれたね！');controls();}
   else note('できた！ あと '+(num-state.solved)+'まい');
   celebrate(done,rect.left+x*rect.width,rect.top+y*rect.height);
  }
  board.addEventListener('click',e=>{
   if(!e.detail){const rect=board.getBoundingClientRect();put(state.selected,rect.left+rect.width*.55,rect.top+rect.height*(t+b)/2);}
   else put(state.selected,e.clientX,e.clientY);
  });
  shelf.style.setProperty('--rows',n/4);
  choices.forEach((item,i)=>{
   const tile=button('sq-tile','',e=>{if(!e.detail||!window.PointerEvent)select(state.selected===i?null:i);});
   tile.append(art(item));tile.setAttribute('aria-label',item.name);tile.setAttribute('aria-pressed','false');
   if(lesson&&problem.yes.includes(item))tile.classList.add('sq-guide-choice');
   shelf.append(tile);
   tile.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||state.drag||tile.disabled)return;
    tile.setPointerCapture(e.pointerId);
    state.drag={id:e.pointerId,x:e.clientX,y:e.clientY};
   });
   tile.addEventListener('pointermove',e=>{
    const d=state.drag;if(!d||d.id!==e.pointerId)return;
    if(!ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return;
    if(!ghost){
     ghost=div('drag-ghost is-quiz');ghost.append(art(item));document.body.append(ghost);
     const size=tile.firstChild.getBoundingClientRect().width;ghost.style.width=ghost.style.height=size+'px';
    }
    ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
   });
   tile.addEventListener('pointerup',e=>{
    const d=state.drag;if(!d||d.id!==e.pointerId)return;
    state.drag=null;
    if(ghost){
     ghost.remove();ghost=null;
     if(board.contains(document.elementFromPoint(e.clientX,e.clientY)))put(i,e.clientX,e.clientY);
    }else if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)select(state.selected===i?null:i);
   });
   for(const event of ['pointercancel','lostpointercapture'])tile.addEventListener(event,e=>{
    if(state.drag?.id===e.pointerId){state.drag=null;ghost?.remove();ghost=null;}
   });
  });
  controls();note(lesson?'ひかる シールを えらぼう':'');
  if(lesson)game.classList.add('sq-guide');
  demo(false);
 }
 function practiceStart(){
  if(practice)return;
  practice={round,view,nodes:[...root.childNodes]};
  play(questions.find(q=>q.key==='tree'),true);
 }
 function practiceEnd(){
  if(!practice)return;
  show(practice.view,...practice.nodes);round=practice.round;practice=null;
 }
 window.addEventListener('pagehide',stopAll);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll();});
 window.addEventListener('resize',()=>{if(round)round.drag=null;ghost?.remove();ghost=null;});
 return {home,stopAll,practiceStart,practiceEnd,back(){
  if(view==='home')return false;
  if(view==='pick'||!manual)home();else picker();
  return true;
 }};
};

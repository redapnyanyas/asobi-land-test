'use strict';

(()=>{
 const board=$('kana'),dialog=$('playGuide');
 const make=(tag,text,id)=>{
  const node=document.createElement(tag);
  if(id)node.id=id;
  if(tag==='button')node.type='button';
  if(text)node.textContent=text;
  return node;
 };
 const menu=make('div',null,'kanaLessonMenu');
 const notice=make('div');
 notice.setAttribute('role','status');
 const header=make('div',null,'kanaLesson');
 const tip=make('strong',null,'kanaLessonTip'),progress=make('span'),bubble=make('span',null,'kanaLessonBubble');
 const voice=make('button','🔊','kanaLessonSay'),exit=make('button','× おわる','kanaLessonExit');
 header.hidden=true;
 tip.setAttribute('role','status');tip.setAttribute('aria-live','polite');tip.setAttribute('aria-atomic','true');
 tip.append(progress,bubble);
 voice.setAttribute('aria-label','あんないを きく');
 header.append(tip,voice,exit);$('paintLesson').after(header);

 // Each step names a real control and checks the result of its existing handler.
 const key=ch=>'#kanaGrid [data-word-key="'+ch+'"]';
 const tabs={
  basic:['「あ」で もとに もどろう'],
  semi:['「゜」で ぱぴぷぺぽ','まるを おすと、ぱぴぷぺぽが でるよ'],
  small:['「ぁ」で ちいさい もじ','ちいさい あを おそう'],
  voiced:['「゛」で ざじずぜぞ','てんてんを おすと、ざじずぜぞが でるよ'],
  combo:['「きゃきゅきょ」を おそう']
 };
 function typing(units){
  const steps=[];
  let tab='basic',entered='';
  for(const ch of units){
   const next=({'ぴ':'semi','っ':'small','じ':'voiced','しゃ':'combo'})[ch]||'basic';
   if(tab!==next){
    const [text,spoken]=tabs[next];
    steps.push({selector:'[data-kana-tab="'+next+'"]',text,spoken,ok:()=>kanaTab===next});
    tab=next;
   }
   entered+=ch;
   const expected=entered;
   steps.push({selector:key(ch),text:'「'+ch+'」を おそう',ok:()=>kanaString()===expected});
  }
  steps.push({selector:'#kanaPlay',text:'「よむ」を おそう',ok:()=>kanaString()===entered});
  return steps;
 }
 const dog='#kanaWords .word-card-group:first-child ';
 const lessons={
  letters:{title:'もじあそび',detail:'いぬを よもう',steps:typing(['い','ぬ'])},
  words:{title:'ことばあそび',detail:'えカードを みよう',steps:[
   {selector:key('い'),text:'「い」で えカードを だそう',ok:()=>wordChoice.kana==='い'},
   {selector:dog+'.word-card',text:'いぬの えを おそう',ok:()=>wordChoice.kana==='い'},
   {selector:dog+'.word-practice',text:'えんぴつで れんしゅうへ',ok:()=>board.classList.contains('practice-mode')&&board.querySelector('.practice-model').textContent==='いぬ'}
  ]},
  practice:{title:'ことばれんしゅう',detail:'おてほんを まねよう',steps:['い','ぬ'].map((ch,i)=>({
   selector:key(ch),text:i?'つぎは「ぬ」を おそう':'おてほんの「い」を おそう',
   ok:()=>board.querySelectorAll('.practice-complete').length===i+1
  }))},
  advanced:{title:'おまけ・おうよう',detail:'ぴっかぴかの じてんしゃ',steps:typing(['ぴ','っ','か','ぴ','か','の','じ','て','ん','しゃ'])}
 };
 for(const [mode,lesson] of Object.entries(lessons)){
  const button=make('button',lesson.title);
  button.dataset.kanaLesson=mode;
  button.append(make('small',lesson.detail));
  button.onclick=()=>start(mode);
  menu.append(button);
 }
 $('guideKana').prepend(make('strong','いっしょに やってみよう'),menu,notice);
 dialog.addEventListener('close',()=>{notice.textContent=''});

 let session=null;
 function start(mode){
  if(session||!dialog.open)return;
  const restore=startKanaGuideActivity(mode);
  if(!restore){notice.textContent='マイクを とめてから はじめてね';return}
  dialog.close();
  const tracker=new ResizeObserver(schedule);
  const changes=new MutationObserver(schedule);
  session={mode,lesson:lessons[mode],index:0,target:null,frame:0,pending:0,restore,tracker,changes};
  header.hidden=false;$('app').classList.add('kana-practicing');
  // The long-press manager and native selector act before click.
  for(const el of board.querySelectorAll('#kanaWordManage,select'))el.inert=true;
  tracker.observe(board);tracker.observe(bubble);
  changes.observe(board,{childList:true,subtree:true});
  refresh();
 }
 function stop(focus=true){
  const s=session;if(!s)return;
  session=null;
  s.tracker.disconnect();s.changes.disconnect();
  cancelAnimationFrame(s.frame);cancelAnimationFrame(s.pending);
  s.target?.classList.remove('kana-lesson-target');
  for(const el of board.querySelectorAll('#kanaWordManage,select'))el.inert=false;
  header.hidden=true;delete header.dataset.step;delete header.dataset.mode;
  $('app').classList.remove('kana-practicing');
  s.restore();
  if(focus)$('playHelp').focus({preventScroll:true});
 }
 function place(target){
  const area=document.querySelector('#app>main').getBoundingClientRect();
  const r=target.getBoundingClientRect(),gap=15,w=bubble.offsetWidth,h=bubble.offsetHeight;
  const center=r.left+r.width/2,left=Math.max(area.left+7,Math.min(center-w/2,area.right-w-7));
  // Keep the composition or practice model visible while choosing a key.
  const panel=board.querySelector('.practice-panel:not([hidden])')||$('kanaText');
  const limit=target.closest('#kanaGrid,.kana-tabs')?Math.max(area.top,panel.getBoundingClientRect().bottom):area.top;
  const above=r.top-gap-h>=limit+4||r.bottom+gap+h>area.bottom-4;
  const top=above?r.top-gap-h:r.bottom+gap;
  bubble.classList.toggle('above-target',above);
  bubble.style.left=left+'px';
  bubble.style.top=Math.max(area.top+4,Math.min(top,area.bottom-h-4))+'px';
  bubble.style.setProperty('--tip-x',Math.max(13,Math.min(center-left-2,w-17))+'px');
 }
 function refresh(){
  const s=session;if(!s||s.pending)return;
  const item=s.lesson.steps[s.index],count=s.lesson.steps.length;
  const target=item?board.querySelector(item.selector):exit;
  if(!target){stop();return}
  const title=s.mode==='advanced'?s.lesson.detail:s.lesson.title;
  const label=title+'　'+Math.min(count,s.index+1)+' / '+count;
  if(progress.textContent!==label)progress.textContent=label;
  voice.textContent=speakEnabled?'🔊':'🔇';
  voice.setAttribute('aria-label',speakEnabled?'あんないを きく':'おとを つけて あんないを きく');
  const text=item?.text||(s.mode==='words'?'おてほんが でたね！':'できた！');
  if(bubble.textContent!==text)bubble.textContent=text;
  header.dataset.mode=s.mode;header.dataset.step=String(s.index);
  if(s.target!==target){
   s.target?.classList.remove('kana-lesson-target');s.target=target;
   target.classList.add('kana-lesson-target');
   target.focus({preventScroll:true});
  }
  if(target!==exit)target.scrollIntoView({block:'nearest',inline:'nearest'});
  place(target);
 }
 function schedule(){
  const s=session;
  if(s&&!s.frame)s.frame=requestAnimationFrame(()=>{s.frame=0;refresh()});
 }
 exit.onclick=()=>stop();
 voice.onclick=()=>{
  if(!session)return;
  if(!speakEnabled)(board.querySelector('.word-sound')||$('kanaSound')).click();
  say(session.lesson.steps[session.index]?.spoken||bubble.textContent);
 };
 // Real practice consumes clicks during capture on the grid. Check after that
 // handler, and accept only one tap until the next control is ready.
 board.addEventListener('click',e=>{
  const s=session;if(!s)return;
  const button=e.target.closest('button');
  if(!button||button.matches('#kanaSound,.word-sound'))return;
  if(button.matches('.practice-mode .practice-entry')){e.preventDefault();e.stopImmediatePropagation();stop();return}
  if(button!==s.target||s.pending){e.preventDefault();e.stopImmediatePropagation();return}
  const item=s.lesson.steps[s.index];
  s.pending=requestAnimationFrame(()=>{
   s.pending=0;
   if(session!==s)return;
   if(item.ok())s.index++;
   refresh();
  });
 },true);
 document.addEventListener('keydown',e=>{
  if(session&&e.key==='Escape'){e.preventDefault();stop()}
 });
 document.addEventListener('asobi-leave',()=>stop(false));
 window.addEventListener('resize',schedule);
 window.addEventListener('scroll',schedule,true);
})();

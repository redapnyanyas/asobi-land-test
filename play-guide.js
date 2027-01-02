'use strict';

(()=>{
 const dialog=$('playGuide'),menu=$('guideMenu');
 const resetTraceGuide=PlayPractice.bind($('guideTrace'),dialog,startTracePractice);
 function showPanel(panel){
  for(const page of [menu,$('guideTrace'),$('guideKana'),$('guidePaint')])page.hidden=page!==panel;
  dialog.scrollTop=0;
 }
 $('playHelp').onclick=()=>{
  const trace=['traceMenu','traceGallery','tracing'].includes(screen);
  if(!trace&&!['kana','coloring','colorGallery'].includes(screen))return;
  cancelHolds();
  if(trace)resetTraceGuide(screen!=='tracing');
  showPanel(trace?$('guideTrace'):screen==='kana'?$('guideKana'):menu);
  dialog.showModal();
 };
 $('guideClose').onclick=()=>dialog.close();
 $('guideRead').onclick=()=>showPanel($('guidePaint'));
 dialog.addEventListener('close',()=>showPanel(menu));
 document.addEventListener('asobi-leave',()=>{if(dialog.open)dialog.close()});
 for(const id of ['guideTry','guideFromRead'])$(id).onclick=()=>{
  dialog.close();
  startPaintPractice();
 };
})();

// The tutorial uses the same tools, pointer events and renderer as the real
// editor. Swap in fresh ink/history and keep the original references intact.
let paintLessonState;
function practiceCarDrawing(){
 const layer=document.createElement('canvas');layer.width=layer.height=PAINT_RES;
 const ctx=layer.getContext('2d');ctx.scale(PAINT_SCALE,PAINT_SCALE);
 ctx.strokeStyle='#392d30';ctx.lineWidth=10;ctx.lineJoin='round';
 const body=new Path2D('M69 394V321Q69 292 107 289L154 286L195 225Q210 204 242 204H362Q386 204 403 230L445 286L496 293Q531 298 531 325V394Q531 422 504 422H96Q69 422 69 394Z');
 ctx.stroke(body);
 for(const cx of [167,437]){
  ctx.beginPath();ctx.arc(cx,425,41,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(cx,425,17,0,Math.PI*2);ctx.lineWidth=5;ctx.stroke();ctx.lineWidth=10;
 }
 const data=ctx.getImageData(0,0,PAINT_RES,PAINT_RES).data;
 const mask=new Uint8Array(PAINT_RES*PAINT_RES);
 for(let i=0;i<mask.length;i++)mask[i]=data[4*i+3]>=100?1:0;
 px.save();px.clip(body);px.fillStyle='#f28a29';px.fillRect(290,198,20,232);px.restore();
 return [layer,mask];
}
function startPaintPractice(){
 if(paintPracticeActive||!['coloring','colorGallery'].includes(screen)||painting)return;
 cancelHolds();quietBoard();
 const from=screen;
 paintLessonState={from,step:0,frame:0,target:null,tracker:null,buttons:new WeakMap(),strokes:new WeakMap(),original:{
  paintLayer,px,outlineLayer,outlineData,paintHistory,paintFuture,
  bucketOwner,bucketBase,bucketSeen,bucketQueue,bucketSerial,
  paintTool,paintColor,brush,stampMode,stampSelected,stampSize,stampPage,englishNameMode,
  picker:$('coloring').dataset.picker
 }};
 closePaintPicker(false);
 [paintLayer,px]=newPaintInk();
 [outlineLayer,outlineData]=practiceCarDrawing();
 paintHistory=[];paintFuture=[];
 bucketOwner=bucketBase=bucketSeen=bucketQueue=null;bucketSerial=0;
 paintTool='bucket';paintColor='#f28a29';brush=24;
 stampMode='shape';stampSelected='heart';stampSize=48;stampPage=0;englishNameMode=false;
 paintPracticeActive=true;
 $('app').classList.add('paint-practicing');$('paintLesson').hidden=false;
 if(from!=='coloring')show('coloring');
 syncPracticeTools();
 paintLessonState.tracker=new ResizeObserver(schedulePaintLesson);
 paintLessonState.tracker.observe(paint);
 paintLessonState.tracker.observe(lessonBubble);
 paintLessonState.choices=new MutationObserver(schedulePaintLesson);
 paintLessonState.choices.observe($('stampChoices'),{childList:true});
 refreshPaintLesson();
}
function syncPracticeTools(){
 chooseControl('[data-tool]',document.querySelector('[data-tool="'+paintTool+'"]'));
 chooseControl('[data-brush]',document.querySelector('[data-brush="'+brush+'"]'));
 updateStampUI();palette();syncHistory();paintRender();
}
function stopPaintPractice(returnToPrevious=true){
 if(!paintPracticeActive)return;
 const session=paintLessonState;
 paintPracticeActive=false;paintLessonState=null;
 cancelHolds();quietBoard();stopPainting();
 session.target?.classList.remove('paint-lesson-target');
 session.tracker?.disconnect();session.choices?.disconnect();cancelAnimationFrame(session.frame);
 $('app').classList.remove('paint-practicing');$('paintLesson').hidden=true;$('paintLessonMarker').hidden=true;
 delete $('paintLesson').dataset.step;
 closePaintPicker(false);
 const original=session.original;
 ({paintLayer,px,outlineLayer,outlineData,paintHistory,paintFuture,
   bucketOwner,bucketBase,bucketSeen,bucketQueue,bucketSerial,
   paintTool,paintColor,brush,stampMode,stampSelected,stampSize,stampPage,englishNameMode}=original);
 syncPracticeTools();
 if(!returnToPrevious)return;
 if(session.from==='colorGallery')show('colorGallery');
 else if(original.picker)setPaintPicker(original.picker);
 $('playHelp').focus({preventScroll:true});
}
// Keep both the progress and the nearby bubble in the original live region.
// The bubble is never a button; all input still goes to the real editor.
const lessonProgress=document.createElement('span'),lessonBubble=document.createElement('span');
lessonBubble.id='paintLessonBubble';
$('paintLessonTip').append(lessonProgress,lessonBubble);
function lessonButton(selector,text,advance=true){
 return {element:document.querySelector(selector),text,advance};
}
function lessonColor(name){
 if(paintPhone.matches&&$('coloring').dataset.picker!=='paintColors'){
  return lessonButton('#paintColors','「いろ」を おしてね',false);
 }
 return lessonButton('#palette [aria-label="'+name+'"]',name+'を えらぼう');
}
const paintLessonSteps=[
 ()=>lessonColor('あお'),
 ()=>lessonButton('[data-tool="bucketColor"]','「わけてぬる」を おそう'),
 ()=>({point:[206,346],text:'ひだりだけ あおく ぬろう'}),
 ()=>lessonColor('あか'),
 ()=>lessonButton('[data-tool="bucket"]','つぎは「ぜんぶぬる」'),
 ()=>({point:[394,346],text:'みぎを タッチ。あおも せんも あかに！'}),
 ()=>lessonButton('[data-tool="stamp"]','「スタンプ」を おそう'),
 ()=>paintPhone.matches&&$('coloring').dataset.picker!=='paintStamps'
  ?lessonButton('#paintStamps','スタンプの えを ひらこう',false)
  :lessonButton('#stampChoices [aria-label="ハート"]','ハートを えらぼう'),
 ()=>lessonButton('[data-stamp-size="90"]','ひだりから 2つめを おそう'),
 ()=>({point:[300,118],text:'うえを タッチして スタンプ！'}),
 ()=>lessonButton('#paintUndo','「もどす」で スタンプを とろう')
];
function paintLessonTarget(){
 return paintLessonSteps[paintLessonState.step]?.()||{text:'できたね！「おわる」で もどろう'};
}
function positionLessonBubble(target){
 const bubble=lessonBubble,area=document.querySelector('#app>main').getBoundingClientRect();
 const anchor=target.getBoundingClientRect();
 // Keep the pointer on the target even when the text is pushed in from an edge.
 const x=anchor.left+anchor.width/2,gap=15;
 const left=Math.max(area.left+7,Math.min(x-bubble.offsetWidth/2,area.right-7-bubble.offsetWidth));
 const above=anchor.top-gap-bubble.offsetHeight>=area.top+4;
 const top=above?anchor.top-gap-bubble.offsetHeight:anchor.bottom+gap;
 bubble.classList.toggle('above-target',above);
 bubble.style.left=left+'px';
 bubble.style.top=Math.max(area.top+4,Math.min(top,area.bottom-bubble.offsetHeight-4))+'px';
 bubble.style.setProperty('--tip-x',Math.max(13,Math.min(x-left-2,bubble.offsetWidth-17))+'px');
}
function refreshPaintLesson(){
 const session=paintLessonState;if(!session)return;
 const item=paintLessonTarget(),marker=$('paintLessonMarker');
 if(session.target!==item.element){
  session.target?.classList.remove('paint-lesson-target');
  session.target=item.element;session.target?.classList.add('paint-lesson-target');
 }
 const count=paintLessonSteps.length;
 const progress='れんしゅう　'+Math.min(count,session.step+1)+' / '+count;
 if(lessonProgress.textContent!==progress)lessonProgress.textContent=progress;
 if(lessonBubble.textContent!==item.text)lessonBubble.textContent=item.text;
 $('paintLesson').dataset.step=String(session.step);
 marker.hidden=!item.point;
 if(item.point){
  const r=drawingRect(paint);
  marker.style.left=(r.left+r.size*item.point[0]/600)+'px';
  marker.style.top=(r.top+r.size*item.point[1]/600)+'px';
 }
 positionLessonBubble(item.point?marker:item.element||$('paintLessonExit'));
}
function schedulePaintLesson(){
 const session=paintLessonState;if(!session||session.frame)return;
 session.frame=requestAnimationFrame(()=>{session.frame=0;if(paintLessonState===session)refreshPaintLesson()});
}
function advancePaintLesson(){
 if(!paintPracticeActive)return;
 quietBoard();
 paintLessonState.step++;
 refreshPaintLesson();schedulePaintLesson();
}
window.addEventListener('resize',schedulePaintLesson);
window.addEventListener('scroll',schedulePaintLesson,true);
paintPhone.addEventListener('change',schedulePaintLesson);
$('paintLessonExit').onclick=()=>stopPaintPractice();
$('paintLessonSay').onclick=()=>{if(paintPracticeActive)say(paintLessonTarget().text)};
document.addEventListener('keydown',e=>{
 if(paintPracticeActive&&e.key==='Escape'&&!e.defaultPrevented){
  e.preventDefault();stopPaintPractice();
 }
});
document.addEventListener('click',e=>{
 const s=paintLessonState;if(!s)return;
 const button=e.target.closest('#coloring button');
 if(!button)return;
 const item=paintLessonTarget();
 if(button===item.element){s.buttons.set(e,item.advance);return}
 if(button.id==='paintDismiss'||button.classList.contains('paint-close')){s.buttons.set(e,false);return}
 e.preventDefault();e.stopImmediatePropagation();
},true);
document.addEventListener('click',e=>{
 const s=paintLessonState;
 if(s?.buttons.has(e)){if(s.buttons.get(e))advancePaintLesson();else refreshPaintLesson()}
});
paint.addEventListener('pointerdown',e=>{
 const s=paintLessonState;if(!s)return;
 const {point}=paintLessonTarget(),p=pointOnCanvas(e,paint);
 if(!point||!e.isPrimary||e.button!==0||Math.hypot(p.x-point[0],p.y-point[1])>55){
  e.preventDefault();e.stopImmediatePropagation();return;
 }
 s.strokes.set(e,paintHistory.length);
},true);
paint.addEventListener('pointerdown',e=>{
 const s=paintLessonState;
 if(s?.strokes.has(e)&&paintHistory.length>s.strokes.get(e))advancePaintLesson();
});

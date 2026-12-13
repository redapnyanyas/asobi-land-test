'use strict';
/* Each tour subscribes only to its own practice controls. UI anchors move
   with the target, so the pointer is never a separate touch surface. */
function startPlayGuide(steps,tip,onDone){
 let index=0,current;
 function stop(){
  current?.target.classList.remove('guide-target');
  current?.target.removeEventListener('click',next);
  current=null;
  window.speechSynthesis?.cancel();
 }
 function prompt(text){
  tip.textContent=text;
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  const voice=new SpeechSynthesisUtterance(text);
  voice.lang='ja-JP';voice.rate=.9;
  window.speechSynthesis.speak(voice);
 }
 function next(event){
  if(current?.accept&&!current.accept(event))return;
  current?.action?.();
  stop();
  current=steps[index++];
  if(!current){prompt('できたね！');onDone();return}
  current.target.classList.add('guide-target');
  current.target.addEventListener('click',next);
  prompt(current.text);
 }
 next();
 return stop;
}

(()=>{
 const dialog=$('playGuide'),menu=$('guideMenu'),practice=$('paintPractice');
 let stopTour;
 function showPanel(panel){
  stopTour?.();stopTour=null;
  for(const page of [menu,$('guideKana'),$('guidePaint'),practice])page.hidden=page!==panel;
  $('guideTitle').textContent=panel===practice?'いっしょに やろう':'あそびかた';
  dialog.scrollTop=0;
 }
 $('playHelp').onclick=()=>{
  if(!['kana','coloring','colorGallery'].includes(screen))return;
  cancelHolds();
  showPanel(screen==='kana'?$('guideKana'):menu);
  dialog.showModal();
 };
 $('guideClose').onclick=()=>dialog.close();
 $('guideRead').onclick=()=>showPanel($('guidePaint'));
 dialog.addEventListener('close',()=>showPanel(menu));
 document.addEventListener('asobi-leave',()=>{if(dialog.open)dialog.close()});
 function interrupt(){if(dialog.open&&stopTour)showPanel(menu)}
 window.addEventListener('pagehide',interrupt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 function practicePaint(){
  showPanel(practice);
  const phone=matchMedia('(orientation:portrait) and (max-width:600px)').matches;
  const open=$('practiceOpen'),colors=$('practiceColors'),red=$('practiceRed'),fill=$('practiceFill');
  const body=$('carBody'),car=$('practiceCar'),again=$('practiceAgain');
  body.setAttribute('fill','white');
  open.hidden=!phone;colors.hidden=phone;again.hidden=true;
  for(const key of [red,fill])key.classList.remove('practice-active');
  const steps=[];
  if(phone)steps.push({target:open,text:'いろを おしてね',action(){open.hidden=true;colors.hidden=false}});
  steps.push(
   {target:red,text:'あかを えらんでね',action(){red.classList.add('practice-active')}},
   {target:fill,text:'ぜんぶぬるを おしてね',action(){fill.classList.add('practice-active')}},
   {target:car,text:'くるまの まんなかを ぬろう',accept:e=>!e.detail||e.target===body,
    action(){body.setAttribute('fill','#ed4031')}}
  );
  stopTour=startPlayGuide(steps,$('practiceTip'),()=>{again.hidden=false});
 }
 for(const id of ['guideTry','guideFromRead','practiceAgain'])$(id).onclick=practicePaint;
})();

'use strict';
// Show one instruction beside a live control. Never capture its touches.
const PlayPractice=(()=>{
 function element(tag,cls,text=''){
  const el=document.createElement(tag);
  el.className=cls;el.textContent=text;return el;
 }
 function create(exit,retry){
  const hint=element('div','practice-hint'),ring=element('div','practice-ring');
  hint.setAttribute('role','status');ring.setAttribute('aria-hidden','true');
  const result=element('dialog','practice-result');
  result.setAttribute('aria-label','できたね！');
  const again=element('button','','もういちど'),done=element('button','','おしまい');
  result.append(element('strong','','★ できたね！'),again,done);
  document.body.append(hint,ring,result);
  again.onclick=retry;done.onclick=exit;
  result.oncancel=e=>{e.preventDefault();exit()};
  let target,frame;
  function position(){
   if(!target)return;
   const {x,y,r=23}=target();
   const w=hint.offsetWidth,h=hint.offsetHeight;
   ring.style.left=x+'px';ring.style.top=y+'px';
   ring.style.width=ring.style.height=2*r+'px';
   const above=y-r-h-8;
   const top=above>=48?above:y+r+8;
   hint.style.left=Math.max(5,Math.min(innerWidth-w-5,x-w/2))+'px';
   hint.style.top=Math.max(4,Math.min(innerHeight-h-5,top))+'px';
  }
  function resize(){cancelAnimationFrame(frame);frame=requestAnimationFrame(position)}
  window.addEventListener('resize',resize);
  function hide(){target=null;hint.hidden=ring.hidden=true}
  hide();
  return {
   reset(){result.close();hide()},
   point(text,locate){
    hint.textContent=text;target=locate;
    hint.hidden=ring.hidden=false;position();resize();
   },
   hide,
   finish(){hide();if(!result.open)result.showModal()},
   stop(){
    window.removeEventListener('resize',resize);cancelAnimationFrame(frame);
    result.close();hint.remove();ring.remove();result.remove();
   }
  };
 }
 function bind(panel,dialog,start){
  const read=panel.querySelector('.practice-read'),play=panel.querySelector('.practice-start');
  const text=panel.querySelector('.practice-text');
  read.onclick=()=>{text.hidden=false;read.hidden=true;dialog.scrollTop=0};
  play.onclick=()=>{dialog.close();start()};
  return (canPlay=true)=>{
   play.hidden=!canPlay;
   text.hidden=canPlay;read.hidden=!canPlay;
  };
 }
 return {create,bind};
})();

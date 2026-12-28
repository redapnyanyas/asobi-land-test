'use strict';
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

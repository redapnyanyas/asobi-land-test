// The only inputs to SandWorld are a screen-relative direction and a short stir.
// Device samples stay here and are discarded when the player leaves the board.
function SandTilt(root,tr,tip){
 'use strict';
 const toggle=root.querySelector('#tilt'),mix=root.querySelector('#mix');
 const arrows=Array.from(root.querySelectorAll('[data-dir]'));
 let board,session=null,manual=null;
 const normal=[0,1];
 function labels(){
  toggle.querySelector('span').textContent=tr('かたむき','Tilt');
  toggle.querySelector('b').textContent=session?(session.ready?'ON':'…'):'OFF';
  toggle.setAttribute('aria-pressed',!!session);
  mix.querySelector('span').textContent=tr('まぜる','Mix');
  root.setAttribute('aria-label',tr('かたむけて あそぼう','Tilt and mix'));
  for(const b of arrows){
   const i=Number(b.dataset.dir);
   b.setAttribute('aria-label',tr(['みぎ','した','ひだり','うえ'][i],['Right','Down','Left','Up'][i]));
  }
 }
 function apply(){
  const [x,y]=manual?.vector||session?.vector||normal;
  board?.gravity(x,y);
  toggle.querySelector('i').style.transform='rotate('+Math.atan2(-x,y)+'rad)';
 }
 function release(){
  if(!manual)return;
  manual.button.setAttribute('aria-pressed',false);
  manual=null;apply();
 }
 function steer(button,id){
  release();
  manual={button,id,vector:SandWorld.directions[Number(button.dataset.dir)],ticks:24};
  button.setAttribute('aria-pressed',true);apply();
 }
 for(const b of arrows){
  b.onpointerdown=e=>{
   if(e.button!==0)return;
   b.setPointerCapture(e.pointerId);steer(b,e.pointerId);
  };
  b.onpointerup=e=>{
   if(manual?.id!==e.pointerId)return;
   manual.id=null;
   if(!manual.ticks)release();
  };
  b.onpointercancel=b.onlostpointercapture=e=>{if(e.pointerId===manual?.id)release()};
  b.onclick=e=>{if(!e.detail)steer(b,null)};
 }
 function stir(){
  if(!board||board.mixing)return;
  board.mix();mix.classList.add('mixing');
 }
 mix.onclick=stir;
 function tick(){
  if(!board)return;
  if(manual&&manual.ticks>0){
   manual.ticks--;
   if(!manual.ticks&&manual.id===null)release();
  }
  if(!board.mixing&&mix.classList.contains('mixing'))mix.classList.remove('mixing');
 }
 function stop(){
  if(session){
   clearTimeout(session.timeout);
   window.removeEventListener('deviceorientation',orient);
   window.removeEventListener('devicemotion',motion);
   screen.orientation?.removeEventListener('change',rotate);
   window.removeEventListener('orientationchange',rotate);
   session=null;
  }
  release();board?.settle();mix.classList.remove('mixing');
  labels();apply();
 }
 function unavailable(){
  stop();
  tip(tr('かたむきが つかえないよ　やじるしで あそぼう','Tilt unavailable. Try the arrows!'));
 }
 function rotate(){
  if(session?.ready)orient(session);
 }
 function orient({beta,gamma}){
  if(!session||!Number.isFinite(beta)||!Number.isFinite(gamma)||Math.abs(beta)>180||Math.abs(gamma)>90)return;
  const rad=Math.PI/180;
  // Project gravity onto the glass, then rotate into the current screen axes.
  const u=Math.cos(beta*rad)*Math.sin(gamma*rad),v=Math.sin(beta*rad);
  const angle=screen.orientation?.angle??window.orientation??0;
  const a=angle*rad,dx=u*Math.cos(a)+v*Math.sin(a),dy=v*Math.cos(a)-u*Math.sin(a);
  const s=session,weight=s.angle===angle ? .24 : 1;
  s.beta=beta;s.gamma=gamma;
  s.angle=angle;s.x+=(dx-s.x)*weight;s.y+=(dy-s.y)*weight;
  // A nearly level tablet should not send the whole jar drifting sideways.
  const x=Math.abs(s.x)<.065?0:s.x,y=Math.abs(s.y)<.065?0:s.y;
  s.vector=x||y?[x,y]:normal;
  if(!s.ready){
   clearTimeout(s.timeout);s.ready=true;labels();
   tip(tr('そっと かたむけてみよう','Tilt gently!'));
  }
  if(!manual)apply();
 }
 function motion({acceleration:a}){
  if(!session?.ready||!a||board.mixing)return;
  const {x,y,z}=a;
  if(![x,y,z].every(Number.isFinite))return;
  const speed=Math.hypot(x,y,z);
  if(speed<2.6||speed>80)return;
  // Two opposing impulses distinguish a gentle shake from a single bump.
  const now=performance.now(),last=session.last;
  if(last&&now-last.time<55)return;
  if(last&&now-last.time<440&&last.x*x+last.y*y+last.z*z<-.4*speed*last.speed){
   session.last=null;stir();
  }else session.last={x,y,z,speed,time:now};
 }
 toggle.onclick=async()=>{
  if(session){stop();return}
  if(!board||!window.DeviceOrientationEvent||!window.isSecureContext){unavailable();return}
  release();
  const s=session={x:0,y:0,ready:false};
  labels();
  try{
   // iOS grants relative orientation and motion through the same user gesture.
   const api=DeviceOrientationEvent.requestPermission?DeviceOrientationEvent:window.DeviceMotionEvent;
   const result=api?.requestPermission?await api.requestPermission():'granted';
   if(session!==s)return;
   if(result!=='granted'){unavailable();return}
   s.timeout=setTimeout(()=>{if(session===s)unavailable()},2500);
   window.addEventListener('deviceorientation',orient);
   window.addEventListener('devicemotion',motion);
   screen.orientation?.addEventListener('change',rotate);
   window.addEventListener('orientationchange',rotate);
  }catch{if(session===s)unavailable()}
 };
 function attach(world){
  stop();board=world;root.hidden=!world;
 }
 return {attach,stop,tick,labels,release};
}

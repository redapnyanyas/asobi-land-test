import {mix} from './mix.js?v=3';
import {flow} from './flow.js?v=1';
const $=q=>document.querySelector(q),canvas=$('canvas'),c=canvas.getContext('2d');
const menu=$('select'),next=$('#next'),sound=$('#sound'),message=$('output');
let ac,master,enabled=true,frame,last,pointer,dirty=true,solved=false;
function unlock(){
 if(!enabled)return;
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)();
   master=ac.createGain();master.gain.value=.62;master.connect(ac.destination);
  }
  if(ac.state!=='running')ac.resume().catch(()=>{});
 }catch{}
}
// Each struck light excites a short, tuned resonator.
function ring(hz,length=.4,vol=.11,delay=0){
 if(!enabled||!master||document.hidden)return;
 const t=ac.currentTime+delay;
 for(const [mult,level] of [[1,vol],[2.01,vol*.18]]){
  const osc=ac.createOscillator(),amp=ac.createGain();
  osc.frequency.value=hz*mult;
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(level,t+.025);
  amp.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(amp).connect(master);osc.start(t);osc.stop(t+length+.02);
 }
}
function circle(x,y,r,color,stroke=0){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);
 if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function say(s){if(!solved&&message.textContent!==s)message.textContent=s}
function win(){
 if(solved)return;
 solved=true;$('main').classList.add('won');message.textContent='できた！';next.hidden=false;
 next.textContent=menu.selectedIndex+1===game.count?'さいしょから ↻':'つぎへ ▶';
 [392,493.88,587.33,783.99].forEach((v,i)=>ring(v,1.4,.095,.12*i));
}
const game=(location.search==='?flow'?flow:mix)({c,circle,ring,win,say});
$('h2').textContent=game.name;document.title=game.name+'｜あそびらんど実験場';
canvas.setAttribute('aria-label',game.name);
canvas.width=1200;canvas.height=game.height*3;
canvas.className=location.search==='?flow'?'flow':'mix';
function stages(){
 menu.replaceChildren();
 for(let i=1;i<=game.count;i++)menu.add(new Option(game.label?.(i)||i+' / '+game.count,i));
}
if(game.mode){
 $('#modes').hidden=false;
 for(const b of $('#modes').children)b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return;
  game.mode(b.id);
  for(const item of $('#modes').children)item.setAttribute('aria-pressed',String(item===b));
  stages();reset();
 };
 $('#paint').click();
}else stages();
function reset(){
 dirty=true;pointer=null;solved=false;next.hidden=true;message.textContent='';
 $('main').classList.remove('won');
 $('p').textContent=game.start(menu.selectedIndex);
}
$('#reset').onclick=reset;menu.onchange=reset;
next.onclick=()=>{menu.selectedIndex=(menu.selectedIndex+1)%game.count;reset()};
sound.onclick=()=>{
 enabled=!enabled;sound.textContent=enabled?'おと ♪':'おと ×';sound.setAttribute('aria-pressed',String(enabled));
 if(enabled)unlock();
 if(master)master.gain.setTargetAtTime(enabled?.62:0,ac.currentTime,.008);
 if(enabled)ring(660);
};
function xy(e){
 const b=canvas.getBoundingClientRect();
 return [(e.clientX-b.left)*400/b.width,(e.clientY-b.top)*game.height/b.height];
}
canvas.onpointerdown=e=>{
 if(pointer!=null||solved||e.button!==0)return;
 dirty=true;unlock();pointer=e.pointerId;canvas.setPointerCapture(pointer);game.down(...xy(e));
};
canvas.onpointermove=e=>{if(pointer===e.pointerId){dirty=true;game.move(...xy(e))}};
canvas.onpointerup=e=>{
 if(pointer!==e.pointerId)return;
 dirty=true;pointer=null;game.up(...xy(e));
};
function cancel(){dirty=true;if(pointer!=null)game.cancel();pointer=null}
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)cancel()};
function tick(t){
 const dt=Math.min(.055,(t-last)/1000);last=t;
 frame=requestAnimationFrame(tick);
 if(!dirty&&!solved&&game.animating&&!game.animating())return;
 dirty=false;
 c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,400,game.height);
 c.save();game.draw(dt,t/1000,solved);c.restore();
 if(solved){
  for(let j=0;j<34;j++){
   const a=j*2.4,r=(t*.053+j*49)%270;
   circle(200+Math.cos(a)*r,game.height*.42+Math.sin(a)*r,1.6,'#ffffff88');
  }
 }
}
function pause(){cancel();cancelAnimationFrame(frame);ac?.suspend().catch(()=>{})}
function resume(){
 cancelAnimationFrame(frame);last=performance.now();frame=requestAnimationFrame(tick);
 if(enabled&&ac)unlock();
}
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
reset();resume();

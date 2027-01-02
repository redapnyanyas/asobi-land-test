'use strict';
(()=>{
const $=id=>document.getElementById(id);
const keys=[...$('keys').children],levels=[...$('levels').children];
const stars=[...$('stars').children],timer=$('timer');
const canvas=$('track'),ctx=canvas.getContext('2d');
const colors=['#ff1742','#00acff','#ffd000','#92ff00','#cc32ff'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let musicOn=true,fx=true,level=0,state='menu',ac,source,lane,frame,score,hits,until,lastTap,last,elapsed;
// The previous scoring tables remain untouched on the device.
const key=()=>level?'asobi-gems-timed-'+LightLane.limit+'-'+level:'asobi-gems-v1-0';
function record(){
 try{const n=Number(localStorage.getItem(key()));return Number.isSafeInteger(n)&&n>=0&&n<=999999?n:0}catch{return 0}
}
function choose(){
 levels.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===level)));
 $('best').textContent='ベスト　'+record()+' てん';
 $('help').textContent=level?(level===1?'ゆっくり':'はやく')+' くるよ　'+LightLane.limit+'びょう まもろう':'とまった ひかりを ぜんぶ けそう';
 $('songChoice').textContent='♫　おんがく　'+(musicOn?'あり':'なし');
 $('fx').textContent='こうかおん　'+(fx?'あり':'なし');
}
$('soundOpen').onclick=()=>$('soundOptions').showModal();
$('soundDone').onclick=()=>$('soundOptions').close();
$('songChoice').onclick=()=>{musicOn=!musicOn;choose()};
$('fx').onclick=()=>{fx=!fx;choose()};
levels.forEach((b,i)=>b.onclick=()=>{level=i;choose()});
choose();
// The second track in OtoLogic's Mystic Edge MP3 pack is named Mystic.mp3.
function startMusic(){
 const player=new Audio(level===0?'rhythm/mystic.mp3':'rhythm/mystic-edge.mp3');
 player.loop=true;
 // Stream long tracks and mix through Web Audio for volume control on iOS.
 const node=ac.createMediaElementSource(player),gain=ac.createGain();
 gain.gain.value=.28;
 node.connect(gain).connect(ac.destination);
 source={player,node,gain};
 player.play().catch(()=>{});
}
function stopMusic(){
 if(!source)return;
 const {player,node,gain}=source;
 source=null;
 player.pause();
 player.removeAttribute('src');
 player.load();
 node.disconnect();gain.disconnect();
}
// As in blocks/sound.js, request media playback only for the game.
let previousType,cheerTimer,cheerId=0;
function stopCheer(keepPlayback=false){
 cheerId++;
 clearTimeout(cheerTimer);
 GameCues.stop();
 if(!keepPlayback)playback(false);
}
async function celebrate(){
 const id=cheerId;
 playback(true);
 // GameCues resolves once the clip is decoded and scheduled. Keep playback
 // active through the shared 140 ms lead-in and the five-second fade.
 try{await GameCues.clear()}finally{
  if(id===cheerId)cheerTimer=setTimeout(()=>playback(false),5300);
 }
}
function playback(on){
 try{
  const session=navigator.audioSession;
  if(!session)return;
  if(on){
   previousType??=session.type;
   session.type='playback';
  }else if(previousType!==undefined){
   if(session.type==='playback')session.type=previousType;
   previousType=undefined;
  }
 }catch{} // Browsers without session control still support Web Audio.
}
async function unlock(){
 playback(true);
 if(!ac||ac.state==='closed'){
  ac=new (window.AudioContext||window.webkitAudioContext)();
 }
 if(ac.state!=='running')await ac.resume();
 if(ac.state!=='running')throw Error('Audio unavailable');
}
const sounds=new Set(),flights=new Map();
const clips={
 disperse:{load:gameClip('rhythm/flash12-1.mp3'),gain:.36},
 flight:{load:gameClip('rhythm/flash04-1.mp3'),gain:.32},
 match:{load:gameClip('rhythm/syakiin04-2.mp3'),gain:.48},
 miss:{load:gameClip('rhythm/impact17-1.mp3'),gain:.34}
};
function prepareEffects(){
 for(const clip of Object.values(clips)){
  if(!clip.buffer)clip.load(ac).then(buffer=>{clip.buffer=buffer}).catch(()=>{});
 }
}
function playClip(key,shot,volume=1){
 const clip=clips[key];
 if(!fx||!clip?.buffer||!ac||ac.state==='closed')return;
 const node=ac.createBufferSource(),gain=ac.createGain();
 node.buffer=clip.buffer;
 gain.gain.value=clip.gain*volume;
 if(key==='disperse'){
  gain.gain.setValueAtTime(clip.gain,ac.currentTime+.35);
  gain.gain.linearRampToValueAtTime(0,ac.currentTime+.9);
 }
 node.connect(gain).connect(ac.destination);
 sounds.add(node);
 if(shot)flights.set(shot,{node,gain});
 node.onended=()=>{
  sounds.delete(node);if(shot)flights.delete(shot);
  node.disconnect();gain.disconnect();
 };
 node.start();
}
function impact(shot,key){
 const flight=flights.get(shot);
 if(flight){
  const {node,gain}=flight,t=ac.currentTime;
  gain.gain.setValueAtTime(gain.gain.value,t);
  gain.gain.linearRampToValueAtTime(0,t+.035);
  node.stop(t+.04);flights.delete(shot);
 }
 if(key)playClip(key,null,shot.white ? .55 : 1);
}
function clear(keepPlayback=false){
 cancelAnimationFrame(frame);stopCheer(keepPlayback);
 for(const o of sounds)o.stop();
 sounds.clear();flights.clear();
 stopMusic()
 document.querySelectorAll('.spark').forEach(s=>s.remove());
 keys.forEach(k=>k.classList.remove('lit'));
 $('judge').textContent='';
}
function audio(){
 if(!musicOn&&!fx)return;
 unlock().catch(()=>playback(false));
 if(fx&&ac)prepareEffects();
 if(musicOn&&ac&&ac.state!=='closed')startMusic();
}
let lesson=null;
function practice(){
 if(lesson)menu();
 const saved=level;
 level=0;
 lesson={saved,coach:PlayPractice.create(menu,practice)};
 play();
}
$('gameGuide').addEventListener('practice',practice);
function promptGem(){
 const key=keys[lane.lights[0].k];
 lesson.coach.point(key.getAttribute('aria-label')+'を おそう！',()=>{
  const b=key.getBoundingClientRect();
  return {x:b.left+b.width/2,y:b.top+b.height/2,r:b.width/2+4};
 });
}
let introDuration=0;
function play(){
 clear();
 introDuration=reduce.matches ? .85 : 2.25;
 lane=LightLane.create(level,straightEnd,impact,shot=>playClip('flight',shot));score=hits=until=elapsed=0;lastTap=-1;
 if(lesson){
  // A short stationary lane with distinct groups. Use the usual collision and sweep.
  introDuration=0;
  lane.lights.splice(0,lane.lights.length,...[0,1,2].flatMap((k,group)=>
   [1,2,3].map(n=>({k,group:group+1,d:group*3+n}))));
 }
 $('score').textContent='000000';$('name').textContent=levels[level].textContent;
 timer.max=LightLane.limit;$('journey').hidden=!level;
 $('menu').hidden=$('panel').hidden=true;
 state='playing';audio();last=performance.now();tick(last);
 if(lesson){$('name').textContent='れんしゅう';promptGem()}
}
function menu(){
 if(lesson){level=lesson.saved;lesson.coach.stop();lesson=null}
 clear();state='menu';$('journey').hidden=true;$('menu').hidden=false;$('panel').hidden=true;choose();
}
function panel(title,stats,paused){
 $('title').textContent=title;$('stats').textContent=stats;$('resume').hidden=!paused;
 $('panel').hidden=false;(paused?$('resume'):$('retry')).focus();
}
function pause(){
 if(state!=='playing')return;
 state='paused';cancelAnimationFrame(frame);source?.player.pause();ac?.suspend().catch(()=>{});playback(false);
 panel('ひとやすみ',levels[level].textContent,true);
}
function finish(){
 if(lesson){state='result';clear();lesson.coach.finish();return}
 state='result';clear(lane.won&&fx);
 const old=record();
 if(score>old)try{localStorage.setItem(key(),String(score))}catch{}
 const title=!level?'ぜんぶ けせたね！':lane.won?LightLane.limit+'びょう まもれたね！':'おしまい！';
 panel(title,(score>old?'ベストこうしん！\n':'')+score+' てん　★　'+hits+' こ',false);
 if(lane.won&&fx)celebrate();
}
$('start').onclick=play;
$('retry').onclick=()=>lesson?practice():play();
$('pause').onclick=pause;$('back').onclick=$('select').onclick=menu;
$('resume').onclick=()=>{
 if(state!=='paused'||document.hidden)return;
 if(musicOn||fx)unlock().catch(()=>playback(false));
 source?.player.play().catch(()=>{});
 $('panel').hidden=true;state='playing';last=performance.now();tick(last);
};
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return;
 if(state==='result')stopCheer();
 else pause();
});
window.addEventListener('pagehide',menu);
function burst(el){
 if(reduce.matches)return;
 for(let i=0;i<9;i++){
  const s=document.createElement('span');s.className='spark';s.textContent='•';el.append(s);
  const a=i*2.4,r=el.clientWidth*(.72+.24*(i%2));
  s.animate([{transform:'translate(-50%,-50%) scale(.3)'},{transform:'translate(calc(-50% + '+r*Math.cos(a)+'px),calc(-50% + '+r*Math.sin(a)+'px)) scale(1.2)',opacity:0}],{duration:510,easing:'ease-out'}).onfinish=()=>s.remove();
 }
}
function hit(i){
 if(state!=='playing'||elapsed-lastTap<.08||!lane.lights.length)return;
 introDuration=0; // An early tap finishes the entrance and still fires.
 if(lesson&&lane.shots.length)return;
 const shot=lane.fire(i);
 if(!shot)return;
 lastTap=elapsed;
 keys[i].animate([{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:240});
}
keys.forEach((b,i)=>{
 b.onpointerdown=e=>{if(e.button===0)hit(i)};
 b.onclick=e=>{if(!e.detail&&!e.pointerType)hit(i)};
});
function tick(now){
 const dt=Math.max(0,(now-last)/1000);
 // Count only playable time, including a frame spanning the end of entry.
 const active=Math.max(0,dt-Math.max(0,introDuration-elapsed));
 elapsed+=dt;last=now;
 const fading=lane.fade!==null;
 for(const {k,count,points} of lane.advance(level?active:Math.min(active,.15))){
  const previous=score;
  score=Math.max(0,Math.min(999999,score+points));hits+=count;
  $('score').textContent=String(score).padStart(6,'0');
  if(points<0){
   $('judge').textContent=previous?'−'+(previous-score):'セーフ！';
   until=elapsed+.7;
   continue;
  }
  $('judge').textContent=(count>1?count+'れんさ！ ':'')+'+'+points;
  until=elapsed+.6;

  burst(keys[k]);
  if(lesson){
   if(lane.lights.length)promptGem();
   else lesson.coach.hide();
  }
 }
 if(!fading&&lane.fade!==null&&lane.lights.length)playClip('disperse');
 if(level){
  const seconds='あと '+Math.ceil(lane.remaining-1e-9)+' びょう';
  if($('name').textContent!==seconds)$('name').textContent=seconds;
  const progress=LightLane.limit-lane.remaining;
  timer.value=progress;
  stars.forEach((star,i)=>star.classList.toggle('earned',progress+1e-9>=(i+1)*LightLane.limit/stars.length));
 }
 if(elapsed>until)$('judge').textContent='';
 draw();
 if(lane.done){finish();return}
 frame=requestAnimationFrame(tick);
}
// Sample by arc length so speed and spacing are constant around every bend.
const path=new Path2D(),points=[];
let distance=0;
function add(x,y){
 const prev=points.at(-1);
 if(prev){distance+=Math.hypot(x-prev.x,y-prev.y);path.lineTo(x,y)}
 else path.moveTo(x,y);
 points.push({x,y,distance});
}
add(180,448);add(180,352);
const straightDistance=distance;
for(let i=1;i<=80;i++){
 const u=i/80,v=1-u;
 add(180+3*v*u*u*37+u**3*76,352*v**3+3*v*v*u*319+3*v*u*u*317+u**3*294);
}
for(let i=1;i<=800;i++){
 const a=.5+13*i/800,radius=158-138*i/800;
 add(180+Math.sin(a)*radius,155+Math.cos(a)*radius);
}
const straightEnd=LightLane.length*straightDistance/distance;
function point(d){
 const at=Math.min(1,Math.max(0,d/LightLane.length))*distance;
 let lo=0,hi=points.length-1;
 while(hi-lo>1){
  const mid=(lo+hi)>>1;
  if(points[mid].distance<at)lo=mid;else hi=mid;
 }
 const a=points[lo],b=points[hi],u=(at-a.distance)/(b.distance-a.distance);
 return [a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u];
}
function circle(x,y,r,fill){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
function halo(x,y,r,color){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color+'ee');g.addColorStop(.38,color+'88');g.addColorStop(1,color+'00');
 circle(x,y,r,g);
}
// Layer uneven wisps around a diffuse white core. Cache one texture per colour.
const blooms=colors.map(color=>{
 const sprite=document.createElement('canvas');
 sprite.width=sprite.height=192;
 const g=sprite.getContext('2d');
 g.translate(96,96);g.scale(3,3);
 function glow(w,h,tint,alpha){
  g.save();g.scale(w,h);
  const light=g.createRadialGradient(0,0,0,0,0,1);
  for(const [offset,a] of [[0,1],[.2,.87],[.4,.48],[.63,.17],[1,0]]){
   light.addColorStop(offset,tint+Math.round(255*a*alpha).toString(16).padStart(2,'0'));
  }
  g.fillStyle=light;g.fillRect(-1,-1,2,2);g.restore();
 }
 glow(32,31,color,.72);
 for(let i=0;i<9;i++){
  g.save();g.rotate(i*2.4);g.translate(7+i%4*2,0);
  glow(15+i%3*2,6+i%4,color,.24);
  g.restore();
 }
 glow(17,17,color,.96);
 glow(11,12,color,1);
 glow(9,8,'#ffffff',.55);
 glow(5,5,'#ffffff',.95);
 return sprite;
});
const phases=new WeakMap();
function drawShot(n){
 const [x,y]=point(n.d);
 if(!phases.has(n))phases.set(n,Math.random()*Math.PI*2);
 const angle=phases.get(n),t=reduce.matches?0:elapsed;
 const pulse=(1+Math.sin(t*2.8+angle))*.5;
 const size=69+7*pulse;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle+.55*t);
 ctx.drawImage(blooms[n.k],-size/2,-size/2,size,size);
 ctx.restore();
 for(let j=0;j<4;j++){
  const a=angle+j*2.4+t*.52,shine=(1+Math.sin(t*3+j*2+angle))*.5;
  const r=10+j*3+shine*3;
  circle(x+r*Math.cos(a),y+r*Math.sin(a),.35+shine**3*1.05,'#fffef5cf');
 }

}
function markTarget(n){
 const [x,y]=point(n.d),[u,v]=point(n.d+.01>LightLane.length?n.d-.1:n.d+.01);
 const a=Math.atan2(y-v,x-u)+Math.PI/2;
 for(const side of [-1,1]){
  const dx=x+side*18*Math.cos(a),dy=y+side*18*Math.sin(a);
  circle(dx,dy,4,'#321453bc');
  halo(dx,dy,10,'#ffb632');circle(dx,dy,2.5,'#fffde4');
 }
}
// Trace the tube by distance, including around bends. Separate runs can
// share a colour, but only the run touched by the shot dissolves.
// A diffuse outer glow, saturated silicone sleeve and even luminous core.
const neon=colors.map(c=>[
 [53,c+'09'],[44,c+'10'],[37,c+'19'],[31,c+'23'],[26,c+'37'],
 [21,c+'56'],[17,c+'99'],[14,c],[11,'#ffffff26'],[8,'#ffffff53'],
 [6,'#ffffff66'],[4,'#ffffff99']
]);
// The group keeps its own phase while moving. Only the light changes,
// so the gaps between hits and the physical ends of a run stay fixed.
function ribbon(start,end,k,group,reveal=1){
 const line=new Path2D();
 line.moveTo(...point(start));
 for(let d=start+.08;d<end;d+=.08)line.lineTo(...point(d));
 line.lineTo(...point(end));
 const phase=group*2.39996;
 const quiet=reduce.matches;
 const t=elapsed*(quiet ? .52 : 1);
 const wave=.5+.34*Math.sin(t*1.74+phase)+.16*Math.sin(t*2.32+phase*.47);
 const breath=quiet ? .46+.14*wave : wave;
 ctx.save();
 for(const [w,tint] of neon[k]){
  const outer=w>14;
  ctx.globalAlpha=reveal*(outer ? .58+.42*breath : 1);
  ctx.lineWidth=(.24+.76*reveal)*(outer?14+(w-14)*(.78+.62*breath):w);
  ctx.strokeStyle=tint;ctx.stroke(line);
 }
 // A broad reflection drifts along the actual curve, with a soft spill
 // outside the tube. Never move a separate point that looks like a shot.
 if(!quiet){
  const u=.5+.46*Math.sin(t*1.35+phase+.24*Math.sin(t+phase));
  const [x,y]=point(start+(end-start)*u);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=reveal*(.12+.44*breath);
  halo(x,y,28+20*breath,colors[k]);
  const glow=ctx.createRadialGradient(x,y,0,x,y,24+14*breath);
  glow.addColorStop(0,'#fffde8d9');
  glow.addColorStop(.5,'#ffffff50');
  glow.addColorStop(1,'#ffffff00');
  ctx.strokeStyle=glow;ctx.lineWidth=10*reveal;ctx.stroke(line);
 }
 ctx.restore();
}
// Reveal the initial layout without moving any hit targets or spending
// play time. In timed rounds a partially emitted run continues to grow
// right up to the source, even between arrivals of its logical cells.
function drawRuns(progress){
 const lights=lane.lights,limit=LightLane.length;
 const entering=progress<1;
 const front=entering?(limit-lights[0].d)*(1-progress):0;
 const offset=reduce.matches?0:front;
 const clip=entering&&reduce.matches?Math.max(0,lights[0].d+front-progress*1.4):0;
 if(entering){
  const [x,y]=point(limit);
  ctx.save();
  ctx.globalAlpha=Math.min(1,5*(1-progress));
  halo(x,y,40,'#97caff');halo(x,y,16,'#fff7da');
  ctx.restore();
 }
 for(let i=0;i<lights.length;){
  const n=lights[i];
  let j=i+1;
  while(j<lights.length&&lights[j].group===n.group)j++;
  const growing=j===lights.length&&lane.growing;
  const cap=j===i+1&&!growing ? .12 : 0;
  const start=Math.max(clip,n.d+offset-cap);
  const end=growing?limit:Math.min(limit,lights[j-1].d+offset+cap);
  if(end>start){
   // Feather each new tip. The last fixed light must reach full opacity.
   const settle=!level?Math.max(0,1-front/1.6):0;
   const visible=entering&&reduce.matches
    ? Math.min(limit-n.d+cap,limit-clip,lights[j-1].d+cap-clip+.3)
    : limit-start;
   const t=Math.min(1,Math.max(settle,visible/1.2));
   ribbon(start,end,n.k,n.group,t*t*(3-2*t)*Math.max(0,1-3*lane.fade));
  }
  i=j;
 }
}
// The same soft rim follows the erasing edge and opens up at the end.
function glowWave(x,y,radius,tint){
 const wave=ctx.createRadialGradient(x,y,0,x,y,radius);
 for(const [offset,color] of [[0,'#fff8dfbb'],[.26,tint+'b0'],[.52,tint+'54'],
  [.65,tint+'95'],[.71,'#ffecc6a6'],[.75,tint+'ad'],[1,tint+'00']]){
  wave.addColorStop(offset,color);
 }
 circle(x,y,radius,wave);
}
function drawBloom({shot,end,count,age,duration,start}){
 const [x,y]=point(Math.min(shot.d,end)),tint=colors[shot.k];
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 // Grow one faint halo smoothly along the whole run, not per segment.
 if(age<.12){
  const travel=count===1?1:Math.min(1,Math.max(0,(shot.d-start)/(count-1)));
  ctx.globalAlpha=.3*(1-age/.12);
  const size=reduce.matches?42:32+22*Math.sin(travel*Math.PI/2);
  if(!reduce.matches)glowWave(x,y,size,tint);
  halo(x,y,size,tint);
 }
 if(age<=0){ctx.restore();return}
 const p=age/duration,peak=.78*Math.min(1,p/.12),fade=1-Math.max(0,(p-.23)/.77);
 const reach=96;
 ctx.globalAlpha=peak*fade;
 if(reduce.matches){
  halo(x,y,reach*.65,tint);halo(x,y,23,'#fff3d8');
  ctx.restore();return;
 }
 const spread=1-(1-p)**3;
 const radius=22+reach*spread;
 glowWave(x,y,radius,tint);
 ctx.globalAlpha=peak*fade*fade;
 halo(x,y,radius*.77,tint);
 halo(x,y,16+28*spread,'#fff9ed');
 for(let i=0;i<20;i++){
  const a=start+i*2.39996,dx=Math.cos(a),dy=Math.sin(a);
  const r=(.55+.58*Math.sin(i*17+start)**2)*reach*spread;
  const size=1+i%3;
  const tail=r*(.32+.68*spread);
  ctx.globalAlpha=peak*fade*.85;
  ctx.beginPath();ctx.moveTo(x+tail*dx,y+tail*dy);ctx.lineTo(x+r*dx,y+r*dy);
  ctx.lineWidth=size*fade;ctx.strokeStyle=i%3?tint:'#ffedb2';ctx.stroke();
  ctx.globalAlpha=peak*fade;
  halo(x+r*dx,y+r*dy,6+size,tint);
  circle(x+r*dx,y+r*dy,size*.9*fade,'#fff9da');
 }
 ctx.restore();
}
// One moving edge per ribbon, with a soft wake that follows the bends.
function drawSweep({shot,end,age,group}){
 if(age>=.32)return;
 const tip=Math.min(shot.d,end),k=shot.k;
 if(tip<end)ribbon(tip,end,k,group);
 const fade=Math.max(0,1-age/.32);
 ctx.save();
 ctx.globalAlpha=fade;
 const trail=Math.min(1.45,tip);
 if(trail>0&&fade>0){
  const wake=new Path2D();
  wake.moveTo(...point(tip-trail));
  for(let i=1;i<=16;i++)wake.lineTo(...point(tip-trail*(1-i/16)));
  const g=ctx.createLinearGradient(...point(tip-trail),...point(tip));
  g.addColorStop(0,colors[k]+'00');g.addColorStop(.65,colors[k]+'99');g.addColorStop(1,'#fffef0');
  ctx.strokeStyle=g;ctx.lineWidth=9*fade;ctx.stroke(wake);
 }
 const [x,y]=point(tip);
 halo(x,y,33,colors[k]);halo(x,y,15,'#ffffee');
 ctx.restore();

}
// Scatter the incoming colour back towards the launcher. Keep the
// target clear of fragments so the next try is immediately readable.
function drawMiss({d,k,age}){
 const [x,y]=point(d),[u,v]=point(d-.15);
 const back=Math.atan2(v-y,u-x),p=age/.4;
 const spread=reduce.matches ? .32 : 1-(1-p)**3;
 const tint=colors[k];
 ctx.save();
 ctx.globalAlpha=1-p;
 halo(x+8*Math.cos(back),y+8*Math.sin(back),24*(1-p),tint);
 for(let i=0;i<12;i++){
  const angle=back+(i/11-.5)*Math.PI*1.12;
  const r=7+spread*(26+(i*13)%23);
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const px=x+dx*r,py=y+dy*r;
  halo(px,py,8+i%4,tint);
  ctx.beginPath();ctx.moveTo(px,py);
  ctx.lineTo(px-dx*8*(1-p),py-dy*8*(1-p));
  ctx.lineWidth=(4+i%3)*(1-p);ctx.strokeStyle=tint;ctx.stroke();
  circle(px,py,1.3*(1-p),'#fffdf4');
 }
 ctx.restore();
}
function drawDust(t){
 if(t<=0||t>=1)return;
 ctx.save();
 ctx.globalAlpha=Math.sin(Math.PI*Math.sqrt(t))*(1-t);
 for(const n of lane.lights){
  const [x,y]=point(n.d);
  for(let i=0;i<3;i++){
   const angle=n.d*2.4+i*2.094;
   const r=reduce.matches?3:Math.sqrt(t)*(12+6*i);
   const px=x+r*Math.cos(angle),py=y+r*Math.sin(angle);
   halo(px,py,9*(1-t),colors[n.k]);
   circle(px,py,2*(1-t),'#fff');
  }
 }
 ctx.restore();
}
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(3,devicePixelRatio);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
  canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
 }
 const scale=Math.min(w/360,h/472)*r;
 ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.setTransform(scale,0,0,scale,canvas.width/2-180*scale,canvas.height/2-236*scale);
 ctx.lineCap=ctx.lineJoin='round';
 for(const [width,color] of [[29,'#7973ea36'],[24,'#bcbcff73'],[22,'#211d57'],[17,'#0c0d38']]){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(path);
 }
 // The next colour and both guide lights stay readable over the glow.
 for(const effect of lane.effects)drawBloom(effect);
 const entering=elapsed<introDuration;
 const progress=entering ? (1-Math.cos(Math.PI*elapsed/introDuration))/2 : 1;
 if(lane.fade===null||lane.fade<1/3)drawRuns(progress);
 if(lane.fade!==null)drawDust(lane.fade);
 for(const s of lane.shots){
  for(let j=15;j>=0;j--){
   if(j*.085>s.d)continue;
   ctx.globalAlpha=.64*(1-j/16);
   halo(...point(s.d-j*.085),15-j*.65,colors[s.k]);
  }
  ctx.globalAlpha=1;drawShot(s);halo(...point(s.d),8,'#ffffff');
 }
 if(lane.rescue){
  const {d,age}=lane.rescue;
  const [x,y]=point(d);
  ctx.save();
  if(!reduce.matches){
   for(let j=1;j<=12&&j*.12<d;j++){
    ctx.globalAlpha=1-j/13;
    halo(...point(d-j*.12),12-j*.6,'#ffffff');
   }
   ctx.globalAlpha=1;
   if(age>.09){
    const t=Math.min(1,(age-.09)/.09);
    ctx.strokeStyle='rgba(255,255,255,'+(1-t)+')';
    ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,8+18*t,0,2*Math.PI);ctx.stroke();
   }
  }
  ctx.globalAlpha=Math.min(1,Math.max(0,(.18-age)/.09));
  halo(x,y,21,'#bfeaff');halo(x,y,13,'#ffffff');circle(x,y,6,'#ffffff');
  ctx.restore();
 }
 for(const effect of lane.effects)drawSweep(effect);
 for(const miss of lane.misses)drawMiss(miss);
 // Scoring removes a whole run at impact. Follow the visible edge until
 // the shot reaches the end, ignoring the afterglow of earlier runs.
 const sweeping=lane.effects.find(e=>e.shot.d<e.end);
 const target=sweeping?.shot??lane.lights[0];
 if(target&&!entering&&lane.fade===null)markTarget(target);
 keys.forEach((b,i)=>b.classList.toggle('lit',!entering&&!level&&lane.lights[0]?.k===i));
}
new ResizeObserver(()=>{if(lane&&state==='paused')draw()}).observe(canvas);
})();

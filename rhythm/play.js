'use strict';
(()=>{
const $=id=>document.getElementById(id);
const keys=[...$('keys').children],songs=[...$('songs').children],levels=[...$('levels').children];
const canvas=$('track'),ctx=canvas.getContext('2d');
const colors=['#ff1742','#00acff','#ffd000','#92ff00','#cc32ff'];
// Public-domain melodies in scale degrees, a dash sustains for one pulse.
// Pierpont, Songs of Service (1918), no.139, refrain.
// Mozart, K.265, theme, Breitkopf & Härtel Alte Mozart-Ausgabe (1878).
const tunes=[
 {tempo:136,line:'333-333-35123---4444433332325---333-333-35123---44444333355421--',chords:'1111415511114151'},
 {tempo:104,line:'1155665-4433221-5544332-5544332-1155665-4433221-',chords:'114141511515151511414151'}
];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let song=0,level=0,state='menu',ac,source,lane,startAt,endAt,frame,score,combo,maxCombo,hits,until,beat,lastTap;
// The previous scoring tables remain untouched on the device.
const key=()=>'asobi-lights-2-'+song+'-'+level;
function record(){
 try{const n=Number(localStorage.getItem(key()));return Number.isSafeInteger(n)&&n>=0&&n<=999999?n:0}catch{return 0}
}
function choose(){
 $('help').textContent=level===4?'ひかりを ひとつずつ\nおなじ いろで うとう':'おなじ いろは いっかいで いいよ\nいろが かわったら おそう';
 [songs,levels].forEach((list,i)=>list.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===(i?level:song)))));
 $('best').textContent='ベスト　'+record()+' てん';
}
songs.forEach((b,i)=>b.onclick=()=>{song=i;choose()});
levels.forEach((b,i)=>b.onclick=()=>{level=i;choose()});
choose();
// Synthesize a short music-box recording once per play. One audio clock
// governs playback, lamp positions and timing, including after suspension.
function music(tune){
 const rate=24000,buf=ac.createBuffer(1,Math.ceil((tune.line.length*beat+1)*rate),rate),out=buf.getChannelData(0);
 const hz=d=>392*2**([0,2,4,5,7,9,11][d-1]/12);
 function tone(at,f,gain,len){
  const offset=Math.round(at*rate),w=2*Math.PI*f/rate;
  for(let j=0;j<len*rate&&offset+j<out.length;j++){
   const t=j/rate;
   out[offset+j]+=gain*Math.min(1,t*160)*Math.exp(-4*t/len)*(1-t/len)*
    (Math.sin(w*j)+.32*Math.sin(2*w*j)+.16*Math.sin(3.01*w*j)*Math.exp(-9*t));
  }
 }
 [...tune.line].forEach((d,i)=>{
  if(d!=='-')tone(i*beat,hz(d),.32,beat*(tune.line[i+1]==='-'?3.3:1.9));
  if(i%2===0){
   const root=hz(tune.chords[Math.floor(i/(song?2:4))])/4;
   tone(i*beat,root,.14,beat*2.5);
   tone((i+1)*beat,root*3,.077,beat*1.5);
   tone((i+1)*beat,root*2.5,.06,beat*1.5);
  }
 });
 return buf;
}
// As in blocks/sound.js, request media playback only for the game.
let previousType;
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
  ac.onstatechange=()=>{
   if(state==='playing'&&ac.state!=='running')pause();
  };
 }
 if(ac.state!=='running')await ac.resume();
 if(ac.state!=='running')throw Error('Audio unavailable');
}
const sounds=new Set();
function sound(t,from,to,duration,volume){
 const o=ac.createOscillator(),g=ac.createGain();
 o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration*.82);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.005);
 g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g).connect(ac.destination);
 sounds.add(o);
 o.onended=()=>{sounds.delete(o);o.disconnect();g.disconnect()};
 o.start(t);o.stop(t+duration);
}
function click(t=ac.currentTime){sound(t,1250,460,.13,.11)}
function clear(){
 cancelAnimationFrame(frame);GameCues.stop();
 for(const o of sounds)o.stop();
 sounds.clear();
 if(source){source.stop();source.disconnect();source=null}
 document.querySelectorAll('.spark').forEach(s=>s.remove());
 keys.forEach(k=>k.classList.remove('lit'));
 $('combo').textContent=$('judge').textContent='';
}
async function play(){
 if(state==='loading')return;
 clear();state='loading';
 try{
  await unlock();
  if(state!=='loading')return;
  if(document.hidden){menu();return}
  const tune=tunes[song];beat=60/tune.tempo;
  lane=LightLane.song(tune.line.length,beat,level);
  source=ac.createBufferSource();source.buffer=music(tune);source.connect(ac.destination);
  endAt=Math.max(source.buffer.duration,lane.end+.25);
  // Start with the next colours already in view.
  startAt=ac.currentTime+.025+lane.step*4;
  for(let i=4;i>0;i--)click(startAt-i*lane.step);
  source.start(startAt);
 }catch{
  menu();$('best').textContent='おとが でないよ　もういちど おしてね';return;
 }
 score=combo=maxCombo=hits=until=0;lastTap=-Infinity;
 $('score').textContent='000000';$('name').textContent=songs[song].textContent;
 $('song').className=songs[song].className;
 $('menu').hidden=$('panel').hidden=true;state='playing';tick();
}
function menu(){
 clear();playback(false);state='menu';$('menu').hidden=false;$('panel').hidden=true;choose();
}
function panel(title,stats,paused){
 $('title').textContent=title;$('stats').textContent=stats;$('resume').hidden=!paused;
 $('panel').hidden=false;(paused?$('resume'):$('retry')).focus();
}
function pause(){
 if(state!=='playing')return;
 state='paused';cancelAnimationFrame(frame);ac.suspend().catch(()=>{});playback(false);
 panel('ひとやすみ',songs[song].textContent,true);
}
function finish(){
 state='result';clear();
 const old=record();
 if(score>old)try{localStorage.setItem(key(),String(score))}catch{}
 panel(hits===lane.count?'フルコンボ！':'おしまい！',
  (score>old?'ベストこうしん！\n':'')+score+' てん\n'+hits+' / '+lane.count+' こ　★　'+maxCombo+' コンボ',false);
 if(hits)GameCues.clear();
}
$('start').onclick=$('retry').onclick=play;
$('pause').onclick=pause;$('back').onclick=$('select').onclick=menu;
$('resume').onclick=async()=>{
 if(state!=='paused')return;
 try{await unlock()}catch{
  playback(false);$('stats').textContent='おとが でないよ　もういちど おしてね';return;
 }
 if(state!=='paused'||document.hidden)return;
 $('panel').hidden=true;state='playing';tick();
};
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return;
 if(state==='loading')menu();
 else pause();
 playback(false);
});
window.addEventListener('pagehide',menu);
function burst(el){
 if(reduce.matches)return;
 for(let i=0;i<9;i++){
  const s=document.createElement('span');s.className='spark';s.textContent='✦';el.append(s);
  const a=i*2.4,r=el.clientWidth*(.72+.24*(i%2));
  s.animate([{transform:'translate(-50%,-50%) scale(.3)'},{transform:'translate(calc(-50% + '+r*Math.cos(a)+'px),calc(-50% + '+r*Math.sin(a)+'px)) scale(1.2)',opacity:0}],{duration:510,easing:'ease-out'}).onfinish=()=>s.remove();
 }
}
function hit(i){
 if(state!=='playing')return;
 const t=ac.currentTime-startAt;
 if(t-lastTap<.095)return;
 lastTap=t;
 updateLights(t);
 lane.fire(i,t);click();
}
function updateLights(t){
 for(const {points,k,at,count,perfect} of lane.advance(t)){
  if(!points){
   combo=0;
   $('combo').textContent=$('judge').textContent='';
   continue;
  }
  award(k,points,at,count,perfect);
 }
}
function award(i,pts,t,count,perfect){
 score+=pts;hits+=count;combo+=count;maxCombo=Math.max(combo,maxCombo);
 $('score').textContent=String(score).padStart(6,'0');
 $('combo').textContent=combo>1?combo+'\nコンボ':'';
 if(ac.currentTime-startAt-t>.25)return;
 const label=perfect?'ぴったり！\n':count>1?count+'れんさ！\n':'';
 $('judge').textContent=label+'+'+pts;
 $('judge').classList.toggle('perfect',perfect);
 until=t+.48;
 if(count>1)sound(ac.currentTime,650,1650,.11+(count-1)*LightLane.sweepStep,.055);
 if(perfect)burst(keys[i]);
 keys[i].animate([{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:320});
}
keys.forEach((b,i)=>{
 b.onpointerdown=e=>{if(e.button===0)hit(i)};
 b.onclick=e=>{if(!e.detail&&!e.pointerType)hit(i)};
});
function drawLights(t,w,h,r){
 const {goal,launcher}=LightLane;
 const step=h/(launcher+2),x=w/2,y=i=>(i+1)*step;
 const size=Math.min(step*.79,w*.33),width=size*1.36;
 function rect(cy,b,d,fill,stroke){
  ctx.beginPath();ctx.roundRect(x-b/2,cy-d/2,b,d,Math.min(d*.26,size*.38));
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(1,size*.055);ctx.stroke()}
 }
 const shell=ctx.createLinearGradient(x-size*1.45,0,x+size*1.45,0);
 shell.addColorStop(0,'#7879e480');shell.addColorStop(.14,'#212370bb');
 shell.addColorStop(.5,'#100d47df');shell.addColorStop(.86,'#212370bb');shell.addColorStop(1,'#7879e480');
 rect(h/2,size*2.9,h-step*.49,shell,'#c0bbff69');
 const glass=ctx.createLinearGradient(0,0,w,0);
 glass.addColorStop(0,'#5765ab');glass.addColorStop(.5,'#252661');glass.addColorStop(1,'#5765ab');
 for(let i=0;i<=launcher;i++){
  rect(y(i),width,size,glass,'#adafff50');
  rect(y(i)-size*.31,width*.76,size*.09,'#ccd6ff35');
 }
 function lamp(index,k,alpha=1,shot=false){
  const cy=y(index),color=colors[k];
  ctx.save();ctx.globalAlpha=alpha;
  ctx.shadowColor=color;ctx.shadowBlur=r*size*.82;
  rect(cy,width,size,color,color);
  const light=ctx.createLinearGradient(0,cy-size/2,0,cy+size/2);
  light.addColorStop(0,'#ffffffd9');light.addColorStop(.2,color);
  light.addColorStop(.8,color);light.addColorStop(1,'#ffffff80');
  ctx.shadowBlur=r*size*.4;
  rect(cy,width,size,light,'#ffffffbb');
  if(shot)rect(cy,width*.69,size*.38,'white');
  else rect(cy-size*.28,width*.75,size*.11,'#ffffffae');
  ctx.restore();
 }
 const lights=lane.visible(t),next=lights[0];
 for(const n of lights)lamp(n.y,n.k);
 // Mark the first lamp that needs a tap, after clearing the previous colour.
 if(next){
  const cy=y(next.y);
  for(const side of [-1,1]){
   ctx.beginPath();ctx.arc(x+side*size*1.01,cy,size*.09,0,2*Math.PI);
   ctx.fillStyle='#fffbe9';ctx.fill();
  }
 }
 for(const s of lane.shots){
  const i=lane.shotRow(s,t);
  if(i<launcher)lamp(i+1,s.k,.29);
  lamp(i,s.k,1,true);
 }
 // A quiet fade for a crash. Only successful interceptions make sparks.
 for(const e of lane.effects){
  // Scoring is immediate. Keep the upper lamps lit until the sweep
  // reaches them, without obscuring the next colour or a new shot.
  const age=t-e.at-(e.delay||0);
  if(e.kind!=='fade'&&age<.055&&
     !lights.some(n=>n.y===e.y)&&!lane.shots.some(s=>lane.shotRow(s,t)===e.y)){
   lamp(e.y,e.k,age<0?1:1-age/.055);
  }
  if(age<0)continue;
  if(e.kind==='fade'){
   if(age<.19&&!lights.some(n=>n.y===e.y))lamp(e.y,e.k,.46*(1-age/.19));
   continue;
  }
  const perfect=e.kind==='perfect',p=age/(perfect?.48:.25);
  if(p>=1)continue;
  ctx.save();ctx.globalAlpha=1-p;ctx.shadowColor=perfect?'#ffb710':colors[e.k];
  ctx.shadowBlur=size*r*.42;ctx.strokeStyle=perfect?'#ffea7c':'#fff';
  ctx.lineWidth=size*.12;ctx.beginPath();
  ctx.arc(x,y(e.y),size*(.55+(reduce.matches?0:p*(perfect?1.65:.55))),0,2*Math.PI);ctx.stroke();
  if(!reduce.matches){
   const count=perfect?14:5;
   ctx.fillStyle=perfect?'#fff7b5':'#fff';
   for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count,d=size*(.55+p*(perfect?2.4:1)*(1+i%2*.32));
    ctx.beginPath();ctx.arc(x+Math.cos(angle)*d,y(e.y)+Math.sin(angle)*d,size*(perfect?.095:.06),0,2*Math.PI);ctx.fill();
   }
  }
  ctx.restore();
 }
 ctx.save();ctx.shadowColor='#ffc062';ctx.shadowBlur=size*r*.45;
 rect(y(goal),width*1.65,step*1.08,null,'#fff6a7');
 rect(y(launcher)+size*.55,width*1.28,size*.14,'#fff8e8');
 ctx.restore();
 keys.forEach((b,i)=>b.classList.toggle('lit',level<3&&next?.k===i&&next.y>=goal-1));
}
function draw(t){
 const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(2,devicePixelRatio);
 if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
  canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
 }
 ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);
 drawLights(t,w,h,r);
}
function tick(){
 const t=ac.currentTime-startAt;
 updateLights(t);
 if(t>=endAt){finish();return}
 if(t>until)$('judge').textContent='';
 $('time').value=Math.max(0,t/endAt);draw(t);
 frame=requestAnimationFrame(tick);
}
})();
